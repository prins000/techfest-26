import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  CheckIcon,
  ClockIcon,
  CalendarIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline'

const VolunteerDashboard = () => {
  const { api } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    assignedTasks: 0,
    completedTasks: 0,
    todoTasks: 0,
    inProgressTasks: 0,
    pendingTasks: 0,
    upcomingEvents: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      console.log('Fetching dashboard data...');
      const statsRes = await api.get('/tasks/my-stats')

      console.log('Stats response:', statsRes.data);

      setStats({
        assignedTasks: statsRes.data.data.assignedTasks || 0,
        completedTasks: statsRes.data.data.completedTasks || 0,
        todoTasks: statsRes.data.data.todoTasks || 0,
        inProgressTasks: statsRes.data.data.inProgressTasks || 0,
        pendingTasks: statsRes.data.data.pendingTasks || 0,
        upcomingEvents: statsRes.data.data.upcomingEvents || 0
      })
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Total Tasks',
      value: stats.assignedTasks,
      icon: CheckIcon,
      color: 'bg-blue-500',
      description: 'All tasks assigned to you'
    },
    {
      title: 'To Do',
      value: stats.todoTasks || 0,
      icon: ClockIcon,
      color: 'bg-gray-500',
      description: 'Tasks waiting to start'
    },
    {
      title: 'In Progress',
      value: stats.inProgressTasks || 0,
      icon: ClockIcon,
      color: 'bg-yellow-500',
      description: 'Tasks currently working on'
    },
    {
      title: 'Completed',
      value: stats.completedTasks,
      icon: CheckIcon,
      color: 'bg-green-500',
      description: 'Tasks you have completed'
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
        <h1 className="text-2xl font-bold text-gray-900">Volunteer Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          View your assigned tasks and track your progress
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

      {/* Recent Notifications */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Recent Notifications
            </h3>
            <button 
              onClick={() => navigate('/notifications')}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              See All Notifications
            </button>
          </div>
          <div className="space-y-4">
            <div className="flex items-start space-x-3 p-4 bg-yellow-50 rounded-lg">
              <div className="flex-shrink-0">
                <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-medium text-yellow-900">
                  New Task Assigned
                </h4>
                <p className="text-sm text-yellow-700 mt-1">
                  You have been assigned a new task: "Setup Registration Desk"
                </p>
                <p className="text-xs text-yellow-600 mt-2">
                  2 hours ago
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3 p-4 bg-green-50 rounded-lg">
              <div className="flex-shrink-0">
                <CheckCircleIcon className="h-5 w-5 text-green-600" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-medium text-green-900">
                  Task Completed
                </h4>
                <p className="text-sm text-green-700 mt-1">
                  Great job! You completed the "Clean Up Venue" task.
                </p>
                <p className="text-xs text-green-600 mt-2">
                  Yesterday
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Important Announcements */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Important Announcements
          </h3>
          <div className="space-y-4">
            <div className="flex items-start space-x-3 p-4 bg-blue-50 rounded-lg">
              <div className="flex-shrink-0">
                <ExclamationTriangleIcon className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-medium text-blue-900">
                  Volunteer Meeting Tomorrow
                </h4>
                <p className="text-sm text-blue-700 mt-1">
                  Please attend the mandatory volunteer meeting tomorrow at 10 AM in the main auditorium.
                </p>
                <p className="text-xs text-blue-600 mt-2">
                  Posted 2 hours ago
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3 p-4 bg-green-50 rounded-lg">
              <div className="flex-shrink-0">
                <CheckCircleIcon className="h-5 w-5 text-green-600" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-medium text-green-900">
                  Training Session Completed
                </h4>
                <p className="text-sm text-green-700 mt-1">
                  Thank you for attending the event management training session. Your certificate will be available soon.
                </p>
                <p className="text-xs text-green-600 mt-2">
                  Posted yesterday
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Tips */}
      <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg p-6 text-white">
        <h3 className="text-lg font-medium mb-2">Quick Tips for Volunteers</h3>
        <ul className="space-y-2 text-sm">
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Check your tasks regularly and update progress on time</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Communicate with your team lead for any clarifications</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Report any issues or concerns immediately</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Attend all mandatory meetings and training sessions</span>
          </li>
        </ul>
      </div>
    </div>
  )
}

export default VolunteerDashboard
