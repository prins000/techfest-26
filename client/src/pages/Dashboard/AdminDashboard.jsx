import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  CalendarIcon,
  ClipboardDocumentListIcon,
  CheckIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  ClockIcon
} from '@heroicons/react/24/outline'

const AdminDashboard = () => {
  const { api } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalRegistrations: 0,
    activeTasks: 0,
    totalRevenue: 0,
    pendingApprovals: 0,
    upcomingEvents: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      const [eventsRes, registrationsRes, tasksRes, revenueRes] = await Promise.all([
        api.get('/events/stats'),
        api.get('/registrations/stats'),
        api.get('/tasks/stats'),
        api.get('/reports/revenue')
      ])

      setStats({
        totalEvents: eventsRes.data.data.totalEvents || 0,
        totalRegistrations: registrationsRes.data.data.totalRegistrations || 0,
        activeTasks: tasksRes.data.data.activeTasks || 0,
        totalRevenue: revenueRes.data.data.totalRevenue || 0,
        pendingApprovals: registrationsRes.data.data.pendingApprovals || 0,
        upcomingEvents: eventsRes.data.data.upcomingEvents || 0
      })
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Total Events',
      value: stats.totalEvents,
      icon: CalendarIcon,
      color: 'bg-blue-500',
      description: 'Events created by you'
    },
    {
      title: 'Total Registrations',
      value: stats.totalRegistrations,
      icon: ClipboardDocumentListIcon,
      color: 'bg-green-500',
      description: 'Across all events'
    },
    {
      title: 'Active Tasks',
      value: stats.activeTasks,
      icon: CheckIcon,
      color: 'bg-yellow-500',
      description: 'Tasks in progress'
    },
    {
      title: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString()}`,
      icon: CurrencyDollarIcon,
      color: 'bg-purple-500',
      description: 'From registrations'
    },
    {
      title: 'Pending Approvals',
      value: stats.pendingApprovals,
      icon: ClockIcon,
      color: 'bg-orange-500',
      description: 'Awaiting your approval'
    },
    {
      title: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: UserGroupIcon,
      color: 'bg-indigo-500',
      description: 'Events in next 7 days'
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
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage events, registrations, and monitor overall system performance
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button 
              onClick={() => navigate('/events/create')}
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <CalendarIcon className="h-4 w-4 mr-2" />
              Create Event
            </button>
            <button 
              onClick={() => navigate('/registrations')}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <ClipboardDocumentListIcon className="h-4 w-4 mr-2" />
              View Registrations
            </button>
            <button 
              onClick={() => navigate('/tasks')}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <CheckIcon className="h-4 w-4 mr-2" />
              Manage Tasks
            </button>
            <button 
              onClick={() => navigate('/reports')}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <CurrencyDollarIcon className="h-4 w-4 mr-2" />
              View Reports
            </button>
          </div>
        </div>
      </div>

      {/* Recent Events */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Recent Events
            </h3>
            <button className="text-sm text-primary-600 hover:text-primary-800 font-medium">
              View All
            </button>
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <CalendarIcon className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">
                      Tech Workshop {item}
                    </h4>
                    <p className="text-xs text-gray-500">
                      {item === 1 ? 'Tomorrow' : item === 2 ? 'In 3 days' : 'Next week'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Published
                  </span>
                  <span className="text-sm text-gray-500">
                    {25 * item} registrations
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending Approvals */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Pending Approvals
            </h3>
            <button className="text-sm text-primary-600 hover:text-primary-800 font-medium">
              Review All
            </button>
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <ClockIcon className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">
                      Team Registration #{item}
                    </h4>
                    <p className="text-xs text-gray-500">
                      For Coding Competition
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-white bg-green-600 hover:bg-green-700">
                    Approve
                  </button>
                  <button className="inline-flex items-center px-3 py-1 border border-gray-300 text-xs font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">
                    Review
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
