import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  ArrowLeftIcon,
  CalendarIcon,
  UserIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ChatBubbleLeftRightIcon,
  PaperClipIcon,
  PencilIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

const TaskDetails = () => {
  const { api, user } = useAuth()
  const { id } = useParams()
  const navigate = useNavigate()
  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [statusLoading, setStatusLoading] = useState(false)
  const [comment, setComment] = useState('')
  const [commenting, setCommenting] = useState(false)

  // Helper function to format date safely
  const formatDate = (dateString) => {
    if (!dateString) return 'Just now'
    
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return 'Just now'
      
      return date.toLocaleString()
    } catch (error) {
      return 'Just now'
    }
  }

  useEffect(() => {
    fetchTask()
  }, [id])

  const fetchTask = async () => {
    try {
      setLoading(true)
      const response = await api.get(`/tasks/${id}`)
      setTask(response.data.data.task)
    } catch (error) {
      console.error('Failed to fetch task:', error)
      navigate('/tasks')
    } finally {
      setLoading(false)
    }
  }

  const updateTaskStatus = async (newStatus) => {
    try {
      setStatusLoading(true)
      await api.put(`/tasks/${id}`, { status: newStatus })
      setTask(prev => ({ ...prev, status: newStatus }))
      toast.success(`Task marked as ${newStatus.replace('_', ' ')}`)
    } catch (error) {
      console.error('Failed to update task status:', error)
      toast.error('Failed to update task status')
    } finally {
      setStatusLoading(false)
    }
  }

  const addComment = async (e) => {
    e.preventDefault()
    if (!comment.trim()) return

    try {
      setCommenting(true)
      const response = await api.post(`/tasks/${id}/comments`, { comment })
      setTask(prev => ({
        ...prev,
        comments: [...prev.comments, response.data.data.comment]
      }))
      setComment('')
      toast.success('Comment added successfully')
    } catch (error) {
      console.error('Failed to add comment:', error)
      toast.error('Failed to add comment')
    } finally {
      setCommenting(false)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'todo':
        return 'bg-gray-100 text-gray-800'
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800'
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800'
      case 'high':
        return 'bg-orange-100 text-orange-800'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800'
      case 'low':
        return 'bg-blue-100 text-blue-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const isOverdue = (dueDate, status) => {
    return new Date() > new Date(dueDate) && status !== 'completed'
  }

  const canEditTask = () => {
    if (!user || !task) return false
    return (
      user.role === 'super_admin' ||
      user.role === 'admin' ||
      task.assignedBy._id === user._id
    )
  }

  const canUpdateStatus = () => {
    if (!user || !task) return false
    return task.assignedTo._id === user._id
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner"></div>
      </div>
    )
  }

  if (!task) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">Task not found</h3>
        <p className="mt-1 text-sm text-gray-500">
          The task you're looking for doesn't exist.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/tasks')}
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-1" />
          Back to Tasks
        </button>

        {canEditTask() && (
          <button
            onClick={() => navigate(`/tasks/${id}/edit`)}
            className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            <PencilIcon className="h-4 w-4 mr-1" />
            Edit Task
          </button>
        )}
      </div>

      {/* Task Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{task.title}</h1>
            
            {/* Status and Priority */}
            <div className="flex items-center space-x-3 mb-4">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(task.status)}`}>
                {task.status.replace('_', ' ')}
              </span>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getPriorityColor(task.priority)}`}>
                {task.priority}
              </span>
              {isOverdue(task.dueDate, task.status) && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                  Overdue
                </span>
              )}
            </div>

            {/* Task Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-gray-600">
              <div className="flex items-center">
                <CalendarIcon className="h-4 w-4 mr-2 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-900">Due Date</p>
                  <p>{new Date(task.dueDate).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="flex items-center">
                <UserIcon className="h-4 w-4 mr-2 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-900">Assigned To</p>
                  <p>{task.assignedTo?.name || 'Unassigned'}</p>
                </div>
              </div>

              <div className="flex items-center">
                <ClockIcon className="h-4 w-4 mr-2 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-900">Estimated Hours</p>
                  <p>{task.estimatedHours}h</p>
                </div>
              </div>

              {task.event?.name && (
                <div className="flex items-center">
                  <CalendarIcon className="h-4 w-4 mr-2 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-900">Event</p>
                    <p>{task.event.name}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Status Actions */}
          {canUpdateStatus() && (
            <div className="flex flex-col space-y-2 ml-4">
              {task.status === 'todo' && (
                <button
                  onClick={() => updateTaskStatus('in_progress')}
                  disabled={statusLoading}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {statusLoading ? (
                    <>
                      <div className="spinner mr-2"></div>
                      Starting...
                    </>
                  ) : (
                    'Start Task'
                  )}
                </button>
              )}
              
              {task.status === 'in_progress' && (
                <button
                  onClick={() => updateTaskStatus('completed')}
                  disabled={statusLoading}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                >
                  {statusLoading ? (
                    <>
                      <div className="spinner mr-2"></div>
                      Completing...
                    </>
                  ) : (
                    'Mark Complete'
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Description */}
        <div className="mt-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
          <p className="text-gray-600 whitespace-pre-wrap">{task.description}</p>
        </div>

        {/* Progress */}
        {task.subtasks && task.subtasks.length > 0 ? (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Progress</h2>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                style={{ 
                  width: `${Math.round((task.subtasks.filter(subtask => subtask.status === 'completed').length / task.subtasks.length) * 100)}%` 
                }}
              ></div>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              {Math.round((task.subtasks.filter(subtask => subtask.status === 'completed').length / task.subtasks.length) * 100)}% Complete
              {' '}({task.subtasks.filter(subtask => subtask.status === 'completed').length}/{task.subtasks.length} tasks)
            </p>
          </div>
        ) : (
          /* Fallback for tasks without subtasks */
          task.status === 'in_progress' && (
            <div className="mt-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3">Progress</h2>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: '50%' }}
                ></div>
              </div>
              <p className="text-sm text-gray-600 mt-2">50% Complete</p>
            </div>
          )
        )}

        {/* Attachments */}
        {task.attachments && task.attachments.length > 0 && (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Attachments</h2>
            <div className="space-y-2">
              {task.attachments.map((attachment, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <PaperClipIcon className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-900">{attachment.filename}</span>
                  </div>
                  <a
                    href={attachment.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:text-primary-800 text-sm"
                  >
                    Download
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Comments Section */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Comments</h2>
          <span className="text-xs text-gray-500">
            {task.assignedTo._id === user._id || task.assignedBy._id === user._id || user.role === 'admin' || user.role === 'super_admin'
              ? 'You can comment on this task'
              : 'Only task assignee and assigner can comment'}
          </span>
        </div>
        
        {/* Add Comment */}
        {(task.assignedTo._id === user._id || task.assignedBy._id === user._id || user.role === 'admin' || user.role === 'super_admin') && (
          <form onSubmit={addComment} className="mb-6">
            <div className="flex space-x-3">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
              />
              <button
                type="submit"
                disabled={commenting || !comment.trim()}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
              >
                {commenting ? (
                  <>
                    <div className="spinner mr-2"></div>
                    Posting...
                  </>
                ) : (
                  'Post'
                )}
              </button>
            </div>
          </form>
        )}

        {/* Comments List */}
        {task.comments && task.comments.length > 0 ? (
          <div className="space-y-4">
            {task.comments.map((comment, index) => (
              <div key={index} className="flex space-x-3">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                  <span className="text-gray-600 text-sm font-medium">
                    {comment.author?.name?.charAt(0) || 'U'}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-sm font-medium text-gray-900">
                      {comment.author?.name || 'Unknown'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatDate(comment.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{comment.comment}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <ChatBubbleLeftRightIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No comments yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              Be the first to comment on this task.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default TaskDetails
