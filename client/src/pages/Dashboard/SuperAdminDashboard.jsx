import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  UsersIcon,
  CalendarIcon,
  ClipboardDocumentListIcon,
  CheckIcon,
  CurrencyDollarIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline'

const SuperAdminDashboard = () => {
  const { api } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEvents: 0,
    totalRegistrations: 0,
    totalTasks: 0,
    totalRevenue: 0,
    pendingApprovals: 0,
    recentActivity: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      const [usersRes, eventsRes, registrationsRes, tasksRes, revenueRes, activityRes] = await Promise.all([
        api.get('/users/stats'),
        api.get('/events/stats'),
        api.get('/registrations/stats'),
        api.get('/tasks/stats'),
        api.get('/reports/revenue'),
        api.get('/reports/recent-activity?limit=5')
      ])

      setStats({
        totalUsers: usersRes.data.data.totalUsers || 0,
        totalEvents: eventsRes.data.data.totalEvents || 0,
        totalRegistrations: registrationsRes.data.data.totalRegistrations || 0,
        totalTasks: tasksRes.data.data.totalTasks || 0,
        totalRevenue: revenueRes.data.data.totalRevenue || 0,
        pendingApprovals: registrationsRes.data.data.pendingApprovals || 0,
        recentActivity: activityRes.data.data.activity || []
      })
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: UsersIcon,
      color: 'bg-blue-500'
    },
    {
      title: 'Total Events',
      value: stats.totalEvents,
      icon: CalendarIcon,
      color: 'bg-green-500'
    },
    {
      title: 'Total Registrations',
      value: stats.totalRegistrations,
      icon: ClipboardDocumentListIcon,
      color: 'bg-purple-500'
    },
    {
      title: 'Active Tasks',
      value: stats.totalTasks,
      icon: CheckIcon,
      color: 'bg-yellow-500'
    },
    {
      title: 'Total Revenue',
      value: `₹${stats.totalRevenue.toLocaleString()}`,
      icon: CurrencyDollarIcon,
      color: 'bg-indigo-500'
    },
    {
      title: 'Pending Approvals',
      value: stats.pendingApprovals,
      icon: ChartBarIcon,
      color: 'bg-red-500'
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
        <h1 className="text-2xl font-bold text-gray-900">Super Admin Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Complete overview of the Tech Fest Management System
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
                    <dd className="flex items-baseline">
                      <div className="text-2xl font-semibold text-gray-900">
                        {stat.value}
                      </div>
                      <div
                        className={`ml-2 flex items-baseline text-sm font-semibold ${
                          stat.changeType === 'increase'
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {stat.change}
                      </div>
                    </dd>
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <button 
              onClick={() => navigate('/users')}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <UsersIcon className="h-4 w-4 mr-2" />
              Manage Users
            </button>
            <button 
              onClick={() => navigate('/events/create')}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <CalendarIcon className="h-4 w-4 mr-2" />
              Create Event
            </button>
            <button 
              onClick={() => navigate('/reports')}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <ChartBarIcon className="h-4 w-4 mr-2" />
              View Reports
            </button>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Recent Activity
          </h3>
          <div className="flow-root">
            <ul className="-mb-8">
              {stats.recentActivity.length > 0 ? (
                stats.recentActivity.map((activity, index) => (
                  <li key={index}>
                    <div className="relative pb-8">
                      <div className="relative flex space-x-3">
                        <div className="flex-shrink-0">
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                            activity.type === 'user' ? 'bg-blue-500' :
                            activity.type === 'event' ? 'bg-green-500' :
                            activity.type === 'registration' ? 'bg-purple-500' :
                            activity.type === 'task' ? 'bg-yellow-500' :
                            'bg-gray-500'
                          }`}>
                            {activity.type === 'user' && <UsersIcon className="h-4 w-4 text-white" />}
                            {activity.type === 'event' && <CalendarIcon className="h-4 w-4 text-white" />}
                            {activity.type === 'registration' && <ClipboardDocumentListIcon className="h-4 w-4 text-white" />}
                            {activity.type === 'task' && <CheckIcon className="h-4 w-4 text-white" />}
                          </div>
                        </div>
                        <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                          <div>
                            <p className="text-sm text-gray-900">
                              {activity.description}
                            </p>
                          </div>
                          <div className="text-right text-sm whitespace-nowrap text-gray-500">
                            {new Date(activity.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))
              ) : (
                <li>
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-500">No recent activity</p>
                  </div>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SuperAdminDashboard
