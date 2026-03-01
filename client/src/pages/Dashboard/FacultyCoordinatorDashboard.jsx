import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  CalendarIcon,
  ClipboardDocumentListIcon,
  CheckCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline'

const FacultyCoordinatorDashboard = () => {
  const { api } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    assignedEvents: 0,
    totalRegistrations: 0,
    pendingApprovals: 0,
    completedEvents: 0
  })
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, eventsRes] = await Promise.all([
        api.get('/events/faculty-stats'),
        api.get('/events/assigned-events?limit=5')
      ])

      setStats({
        assignedEvents: statsRes.data.data.assignedEvents || 0,
        totalRegistrations: statsRes.data.data.totalRegistrations || 0,
        pendingApprovals: statsRes.data.data.pendingApprovals || 0,
        completedEvents: statsRes.data.data.completedEvents || 0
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
      title: 'Assigned Events',
      value: stats.assignedEvents,
      icon: CalendarIcon,
      color: 'bg-blue-500',
      description: 'Events you are coordinating'
    },
    {
      title: 'Total Registrations',
      value: stats.totalRegistrations,
      icon: ClipboardDocumentListIcon,
      color: 'bg-green-500',
      description: 'Across your events'
    },
    {
      title: 'Pending Approvals',
      value: stats.pendingApprovals,
      icon: ClockIcon,
      color: 'bg-yellow-500',
      description: 'Awaiting your approval'
    },
    {
      title: 'Completed Events',
      value: stats.completedEvents,
      icon: CheckCircleIcon,
      color: 'bg-purple-500',
      description: 'Successfully completed'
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
        <h1 className="text-2xl font-bold text-gray-900">Faculty Coordinator Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Monitor assigned events and approve registrations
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

      {/* Assigned Events */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Assigned Events
            </h3>
            <button 
              onClick={() => navigate('/events')}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              View All Events
            </button>
          </div>
          
          {events.length === 0 ? (
            <div className="text-center py-8">
              <CalendarIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No events assigned</h3>
              <p className="mt-1 text-sm text-gray-500">
                You haven't been assigned to any events yet.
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
                      event.status === 'completed' ? 'bg-green-100 text-green-800' :
                      event.status === 'ongoing' ? 'bg-yellow-100 text-yellow-800' :
                      event.status === 'published' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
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
                      For {item === 1 ? 'Hackathon' : item === 2 ? 'Coding Competition' : 'Tech Quiz'}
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

      {/* Important Information */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-blue-900 mb-2">
          Faculty Coordinator Responsibilities
        </h3>
        <ul className="space-y-2 text-sm text-blue-800">
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Review and approve event registrations in a timely manner</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Monitor event progress and provide guidance to organizers</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Ensure events comply with college policies and regulations</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">•</span>
            <span>Coordinate with other departments for event logistics</span>
          </li>
        </ul>
      </div>
    </div>
  )
}

export default FacultyCoordinatorDashboard
