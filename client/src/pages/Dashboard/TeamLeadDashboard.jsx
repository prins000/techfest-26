import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  CheckIcon,
  UserGroupIcon,
  CalendarIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline'

const TeamLeadDashboard = () => {
  const { api } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    teamMembers: 0,
    activeTasks: 0,
    completedTasks: 0,
    upcomingEvents: 0
  })
  const [teamTasks, setTeamTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, tasksRes] = await Promise.all([
        api.get('/tasks/team-stats'),
        api.get('/tasks/team-tasks?limit=5')
      ])

      setStats({
        teamMembers: statsRes.data.data.teamMembers || 0,
        activeTasks: statsRes.data.data.activeTasks || 0,
        completedTasks: statsRes.data.data.completedTasks || 0,
        upcomingEvents: statsRes.data.data.upcomingEvents || 0
      })

      setTeamTasks(tasksRes.data.data.tasks || [])
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Team Members',
      value: stats.teamMembers,
      icon: UserGroupIcon,
      color: 'bg-blue-500',
      description: 'Members in your team'
    },
    {
      title: 'Active Tasks',
      value: stats.activeTasks,
      icon: CheckIcon,
      color: 'bg-yellow-500',
      description: 'Tasks in progress'
    },
    {
      title: 'Completed',
      value: stats.completedTasks,
      icon: ChartBarIcon,
      color: 'bg-green-500',
      description: 'Tasks completed'
    },
    {
      title: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: CalendarIcon,
      color: 'bg-purple-500',
      description: 'Events assigned to team'
    }
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Team Lead Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage your team and track task progress
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className={`flex-shrink-0 ${stat.color} rounded-md p-3`}>
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {stat.title}
                    </dt>
                    <dd className="text-lg font-semibold text-gray-900">
                      {stat.value}
                    </dd>
                    <dt className="text-xs text-gray-400 mt-1">
                      {stat.description}
                    </dt>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Team Tasks */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Team Tasks
            </h3>
            <button 
              onClick={() => navigate('/tasks')}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              View All Tasks
            </button>
          </div>
          
          {teamTasks.length === 0 ? (
            <div className="text-center py-8">
              <CheckIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No tasks assigned</h3>
              <p className="mt-1 text-sm text-gray-500">
                Your team doesn't have any tasks assigned yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {teamTasks.map((task) => (
                <div key={task._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <CheckSquareIcon className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">
                        {task.title}
                      </h4>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-xs text-gray-500">
                          Assigned to: {task.assignedTo?.name || 'Unassigned'}
                        </span>
                        <span className="text-xs text-gray-500">
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      task.status === 'completed' ? 'bg-green-100 text-green-800' :
                      task.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Team Performance */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Team Performance
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">85%</div>
              <div className="text-sm text-gray-500 mt-1">Task Completion Rate</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">4.2</div>
              <div className="text-sm text-gray-500 mt-1">Average Rating</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">2.5</div>
              <div className="text-sm text-gray-500 mt-1">Days Average Completion</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TeamLeadDashboard
