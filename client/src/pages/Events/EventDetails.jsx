import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  CalendarIcon,
  MapPinIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowLeftIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline'

const EventDetails = () => {
  const { api, user } = useAuth()
  const { id } = useParams()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [registering, setRegistering] = useState(false)

  useEffect(() => {
    fetchEventDetails()
  }, [id])

  const fetchEventDetails = async () => {
    try {
      setLoading(true)
      const response = await api.get(`/events/${id}`)
      setEvent(response.data.data.event)
    } catch (error) {
      console.error('Failed to fetch event details:', error)
      navigate('/events')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async () => {
    try {
      setRegistering(true)
      const response = await api.post('/registrations', {
        event: id,
        type: 'individual'
      })
      
      if (response.data.success) {
        // Refresh event details to update participant count
        fetchEventDetails()
      }
    } catch (error) {
      console.error('Registration failed:', error)
    } finally {
      setRegistering(false)
    }
  }

  const canEditEvent = () => {
    if (!user || !event) return false
    return (
      user.role === 'super_admin' ||
      user.role === 'admin' ||
      (user.role === 'club_coordinator' && event.clubCoordinator?._id === user._id) ||
      (user.role === 'faculty_coordinator' && event.facultyCoordinator?._id === user._id)
    )
  }

  const canDeleteEvent = () => {
    if (!user || !event) return false
    return (
      user.role === 'super_admin' ||
      user.role === 'admin' ||
      (user.role === 'club_coordinator' && event.clubCoordinator?._id === user._id)
    )
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'published':
        return 'bg-green-100 text-green-800'
      case 'draft':
        return 'bg-gray-100 text-gray-800'
      case 'ongoing':
        return 'bg-blue-100 text-blue-800'
      case 'completed':
        return 'bg-purple-100 text-purple-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getCategoryColor = (category) => {
    switch (category) {
      case 'technical':
        return 'bg-blue-100 text-blue-800'
      case 'cultural':
        return 'bg-purple-100 text-purple-800'
      case 'sports':
        return 'bg-green-100 text-green-800'
      case 'workshop':
        return 'bg-yellow-100 text-yellow-800'
      case 'seminar':
        return 'bg-indigo-100 text-indigo-800'
      case 'competition':
        return 'bg-red-100 text-red-800'
      case 'exhibition':
        return 'bg-pink-100 text-pink-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const isRegistrationOpen = () => {
    if (!event) return false
    return (
      event.status === 'published' &&
      new Date() < new Date(event.registrationDeadline) &&
      event.currentParticipants < event.maxParticipants
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner"></div>
      </div>
    )
  }

  if (!event) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900">Event not found</h3>
        <p className="mt-1 text-sm text-gray-500">
          The event you're looking for doesn't exist.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/events')}
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-1" />
          Back to Events
        </button>

        {canEditEvent() && (
          <div className="flex space-x-2">
            <button
              onClick={() => navigate(`/events/${id}/edit`)}
              className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              <PencilIcon className="h-4 w-4 mr-1" />
              Edit
            </button>
            
            {canDeleteEvent() && (
              <button
                className="inline-flex items-center px-3 py-2 border border-red-300 text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50"
              >
                <TrashIcon className="h-4 w-4 mr-1" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>

      {/* Event Header */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {/* Event Poster */}
        {event.poster ? (
          <div className="h-64 bg-gray-200">
            <img
              src={event.poster}
              alt={event.name}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="h-64 bg-gray-200 flex items-center justify-center">
            <CalendarIcon className="h-16 w-16 text-gray-400" />
          </div>
        )}

        <div className="p-6">
          {/* Title and Status */}
          <div className="flex items-start justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">{event.name}</h1>
            <div className="flex space-x-2">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(event.status)}`}>
                {event.status}
              </span>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getCategoryColor(event.category)}`}>
                {event.category}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">About</h2>
            <p className="text-gray-600 whitespace-pre-wrap">{event.description}</p>
          </div>

          {/* Event Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="space-y-4">
              <div className="flex items-center">
                <CalendarIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Start Date</p>
                  <p className="text-sm text-gray-600">
                    {new Date(event.startDate).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center">
                <ClockIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">End Date</p>
                  <p className="text-sm text-gray-600">
                    {new Date(event.endDate).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center">
                <ClockIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Registration Deadline</p>
                  <p className="text-sm text-gray-600">
                    {new Date(event.registrationDeadline).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center">
                <MapPinIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Venue</p>
                  <p className="text-sm text-gray-600">{event.venue}</p>
                </div>
              </div>

              <div className="flex items-center">
                <UserGroupIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Participants</p>
                  <p className="text-sm text-gray-600">
                    {event.currentParticipants || 0} / {event.maxParticipants}
                  </p>
                </div>
              </div>

              {event.registrationFee > 0 && (
                <div className="flex items-center">
                  <CurrencyDollarIcon className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Registration Fee</p>
                    <p className="text-sm text-gray-600">₹{event.registrationFee}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Registration Section */}
          <div className="border-t border-gray-200 pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Registration</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {isRegistrationOpen() 
                    ? `Registration is open until ${new Date(event.registrationDeadline).toLocaleDateString()}`
                    : event.currentParticipants >= event.maxParticipants
                    ? 'Event is full'
                    : 'Registration is closed'
                  }
                </p>
              </div>

              {user && isRegistrationOpen() && (
                <button
                  onClick={handleRegister}
                  disabled={registering}
                  className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
                >
                  {registering ? (
                    <>
                      <div className="spinner mr-2"></div>
                      Registering...
                    </>
                  ) : (
                    'Register Now'
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Additional Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Organizers */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Organizers</h3>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                <span className="text-gray-600 font-medium">
                  {event.organizer?.name?.charAt(0) || 'O'}
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{event.organizer?.name}</p>
                <p className="text-sm text-gray-600">{event.organizer?.email}</p>
              </div>
            </div>

            {event.facultyCoordinator && (
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-medium">
                    {event.facultyCoordinator.name?.charAt(0) || 'F'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{event.facultyCoordinator.name}</p>
                  <p className="text-sm text-gray-600">Faculty Coordinator</p>
                </div>
              </div>
            )}

            {event.clubCoordinator && (
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-green-600 font-medium">
                    {event.clubCoordinator.name?.charAt(0) || 'C'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{event.clubCoordinator.name}</p>
                  <p className="text-sm text-gray-600">Club Coordinator</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rules and Requirements */}
        {event.rules && event.rules.length > 0 && (
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Rules & Requirements</h3>
            <ul className="space-y-2">
              {event.rules.map((rule, index) => (
                <li key={index} className="flex items-start">
                  <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-600">{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export default EventDetails
