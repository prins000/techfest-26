import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  CalendarIcon,
  ClipboardDocumentListIcon,
  CheckIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline'

const ClubCoordinatorDashboard = () => {
  const { api } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    clubEvents: 0,
    totalRegistrations: 0,
    activeVolunteers: 0,
    pendingApprovals: 0
  })
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, eventsRes] = await Promise.all([
        api.get('/events/club-stats'),
        api.get('/events/club-events?limit=5')
      ])

      setStats({
        clubEvents: statsRes.data.data.clubEvents || 0,
        totalRegistrations: statsRes.data.data.totalRegistrations || 0,
        activeVolunteers: statsRes.data.data.activeVolunteers || 0,
        pendingApprovals: statsRes.data.data.pendingApprovals || 0
      })

      setEvents(eventsRes.data.data.events || [])
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Club Events',
      value: stats.clubEvents,
      icon: CalendarIcon,
      color: 'bg-blue-500',
      description: 'Events organized by your club'
    },
    {
      title: 'Total Registrations',
      value: stats.totalRegistrations,
      icon: ClipboardDocumentListIcon,
      color: 'bg-green-500',
      description: 'Across all club events'
    },
    {
      title: 'Active Volunteers',
      value: stats.activeVolunteers,
      icon: UserGroupIcon,
      color: 'bg-purple-500',
      description: 'Volunteers in your club'
    },
    {
      title: 'Pending Approvals',
      value: stats.pendingApprovals,
      icon: CheckIcon,
      color: 'bg-yellow-500',
      description: 'Awaiting your approval'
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
        <h1 className="text-2xl font-bold text-gray-900">Club Coordinator Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage club events and volunteers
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

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <button 
              onClick={() => navigate('/events/create')}
              className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <CalendarIcon className="h-4 w-4 mr-2" />
              Create Event
            </button>
            <button 
              onClick={() => navigate('/users')}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <UserGroupIcon className="h-4 w-4 mr-2" />
              Manage Volunteers
            </button>
            <button 
              onClick={() => navigate('/registrations')}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <ClipboardDocumentListIcon className="h-4 w-4 mr-2" />
              View Registrations
            </button>
          </div>
        </div>
      </div>

      {/* Club Events */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Club Events
            </h3>
            <button className="text-sm text-primary-600 hover:text-primary-800 font-medium">
              View All Events
            </button>
          </div>
          
          {events.length === 0 ? (
            <div className="text-center py-8">
              <CalendarIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No events created</h3>
              <p className="mt-1 text-sm text-gray-500">
                Start by creating your first club event.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {events.map((event) => (
                <div key={event._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <CalendarIcon className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">
                        {event.name}
                      </h4>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-xs text-gray-500">
                          {new Date(event.startDate).toLocaleDateString()}
                        </span>
                        <span className="text-xs text-gray-500">
                          {event.venue}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      event.status === 'published' ? 'bg-green-100 text-green-800' :
                      event.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {event.status}
                    </span>
                    <span className="text-sm text-gray-500">
                      {event.currentParticipants || 0} registrations
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Volunteer Management */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Volunteer Management
            </h3>
            <button className="text-sm text-primary-600 hover:text-primary-800 font-medium">
              Manage All Volunteers
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-900">{stats.activeVolunteers}</div>
              <div className="text-sm text-green-700 mt-1">Active Volunteers</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-900">12</div>
              <div className="text-sm text-blue-700 mt-1">Tasks Assigned This Week</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-900">89%</div>
              <div className="text-sm text-purple-700 mt-1">Task Completion Rate</div>
            </div>
          </div>
        </div>
      </div>

      {/* Club Performance */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg p-6 text-white">
        <h3 className="text-lg font-medium mb-4">Club Performance This Month</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <div className="text-2xl font-bold">5</div>
            <div className="text-sm text-white text-opacity-90">Events Organized</div>
          </div>
          <div>
            <div className="text-2xl font-bold">127</div>
            <div className="text-sm text-white text-opacity-90">Total Participants</div>
          </div>
          <div>
            <div className="text-2xl font-bold">4.8</div>
            <div className="text-sm text-white text-opacity-90">Average Rating</div>
          </div>
          <div>
            <div className="text-2xl font-bold">₹15,000</div>
            <div className="text-sm text-white text-opacity-90">Revenue Generated</div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ClubCoordinatorDashboard
