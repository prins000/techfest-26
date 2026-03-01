import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import {
  ChartBarIcon,
  DocumentArrowDownIcon,
  CalendarIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  FunnelIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'

const Reports = () => {
  const { api } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [overviewData, setOverviewData] = useState(null)
  const [eventData, setEventData] = useState(null)
  const [registrationData, setRegistrationData] = useState(null)
  const [taskData, setTaskData] = useState(null)
  const [revenueData, setRevenueData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    period: 'monthly'
  })

  useEffect(() => {
    fetchOverviewData()
  }, [])

  useEffect(() => {
    switch (activeTab) {
      case 'events':
        fetchEventData()
        break
      case 'registrations':
        fetchRegistrationData()
        break
      case 'tasks':
        fetchTaskData()
        break
      case 'revenue':
        fetchRevenueData()
        break
    }
  }, [activeTab, filters])

  const fetchOverviewData = async () => {
    try {
      const response = await api.get('/reports/overview')
      setOverviewData(response.data.data)
    } catch (error) {
      console.error('Failed to fetch overview data:', error)
      toast.error('Failed to fetch overview data')
    } finally {
      setLoading(false)
    }
  }

  const fetchEventData = async () => {
    try {
      const params = new URLSearchParams(
        Object.fromEntries(Object.entries(filters).filter(([_, value]) => value))
      )
      const response = await api.get(`/reports/events?${params}`)
      setEventData(response.data.data)
    } catch (error) {
      console.error('Failed to fetch event data:', error)
      toast.error('Failed to fetch event data')
    }
  }

  const fetchRegistrationData = async () => {
    try {
      const params = new URLSearchParams(
        Object.fromEntries(Object.entries(filters).filter(([_, value]) => value))
      )
      const response = await api.get(`/reports/registrations?${params}`)
      setRegistrationData(response.data.data)
    } catch (error) {
      console.error('Failed to fetch registration data:', error)
      toast.error('Failed to fetch registration data')
    }
  }

  const fetchTaskData = async () => {
    try {
      const params = new URLSearchParams(
        Object.fromEntries(Object.entries(filters).filter(([_, value]) => value))
      )
      const response = await api.get(`/reports/tasks?${params}`)
      setTaskData(response.data.data)
    } catch (error) {
      console.error('Failed to fetch task data:', error)
      toast.error('Failed to fetch task data')
    }
  }

  const fetchRevenueData = async () => {
    try {
      const params = new URLSearchParams(
        Object.fromEntries(Object.entries(filters).filter(([_, value]) => value))
      )
      const response = await api.get(`/reports/revenue?${params}`)
      setRevenueData(response.data.data)
    } catch (error) {
      console.error('Failed to fetch revenue data:', error)
      toast.error('Failed to fetch revenue data')
    }
  }

  const handleExport = async (type) => {
    try {
      const response = await api.get(`/reports/export/${type}`, {
        responseType: 'blob'
      })
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${type}-report.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      
      toast.success(`${type} report downloaded successfully`)
    } catch (error) {
      console.error('Failed to export report:', error)
      toast.error('Failed to export report')
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      period: 'monthly'
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
        <p className="mt-1 text-sm text-gray-600">
          Comprehensive insights and analytics for Tech Fest management
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
            />
          </div>

          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
            />
          </div>

          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Period (for revenue reports)
            </label>
            <select
              value={filters.period}
              onChange={(e) => handleFilterChange('period', e.target.value)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div className="flex items-end space-x-2">
            {(filters.startDate || filters.endDate) && (
              <button
                onClick={clearFilters}
                className="text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white shadow rounded-lg">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
            {['overview', 'events', 'registrations', 'tasks', 'revenue'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm capitalize ${
                  activeTab === tab
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && overviewData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Users Stats */}
                <div className="bg-blue-50 rounded-lg p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-blue-500 rounded-md p-3">
                      <UserGroupIcon className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-blue-600 truncate">Total Users</dt>
                        <dd className="text-lg font-semibold text-blue-900">
                          {overviewData.users?.total || 0}
                        </dd>
                        <dt className="text-xs text-blue-500 mt-1">Active: {overviewData.users?.active || 0}</dt>
                      </dl>
                    </div>
                  </div>
                </div>

                {/* Events Stats */}
                <div className="bg-green-50 rounded-lg p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-green-500 rounded-md p-3">
                      <CalendarIcon className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-green-600 truncate">Total Events</dt>
                        <dd className="text-lg font-semibold text-green-900">
                          {overviewData.events?.total || 0}
                        </dd>
                        <dt className="text-xs text-green-500 mt-1">Published: {overviewData.events?.published || 0}</dt>
                      </dl>
                    </div>
                  </div>
                </div>

                {/* Registrations Stats */}
                <div className="bg-purple-50 rounded-lg p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-purple-500 rounded-md p-3">
                      <ChartBarIcon className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-purple-600 truncate">Total Registrations</dt>
                        <dd className="text-lg font-semibold text-purple-900">
                          {overviewData.registrations?.total || 0}
                        </dd>
                        <dt className="text-xs text-purple-500 mt-1">Approved: {overviewData.registrations?.approved || 0}</dt>
                      </dl>
                    </div>
                  </div>
                </div>

                {/* Revenue Stats */}
                <div className="bg-yellow-50 rounded-lg p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 bg-yellow-500 rounded-md p-3">
                      <CurrencyDollarIcon className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-yellow-600 truncate">Total Revenue</dt>
                        <dd className="text-lg font-semibold text-yellow-900">
                          ₹{overviewData.registrations?.totalRevenue || 0}
                        </dd>
                        <dt className="text-xs text-yellow-500 mt-1">From registrations</dt>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tasks Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-indigo-50 rounded-lg p-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-indigo-900">
                      {overviewData.tasks?.total || 0}
                    </div>
                    <div className="text-sm text-indigo-600 mt-1">Total Tasks</div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {overviewData.tasks?.completed || 0}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">Completed</div>
                  </div>
                </div>

                <div className="bg-yellow-50 rounded-lg p-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-900">
                      {overviewData.tasks?.inProgress || 0}
                    </div>
                    <div className="text-sm text-yellow-600 mt-1">In Progress</div>
                  </div>
                </div>

                <div className="bg-red-50 rounded-lg p-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-900">
                      {overviewData.tasks?.overdue || 0}
                    </div>
                    <div className="text-sm text-red-600 mt-1">Overdue</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Events Tab */}
          {activeTab === 'events' && eventData && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold text-gray-900">Event Analytics</h2>
                <button
                  onClick={() => handleExport('events')}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
                  Export Events
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-md font-medium text-gray-900 mb-4">Event Statistics</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Total Events</span>
                      <span className="text-sm font-medium text-gray-900">{eventData.stats?.totalEvents || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Published Events</span>
                      <span className="text-sm font-medium text-gray-900">{eventData.stats?.publishedEvents || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Total Participants</span>
                      <span className="text-sm font-medium text-gray-900">{eventData.stats?.totalParticipants || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Average Participants</span>
                      <span className="text-sm font-medium text-gray-900">{Math.round(eventData.stats?.averageParticipants || 0)}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-md font-medium text-gray-900 mb-4">Events by Category</h3>
                  <div className="space-y-2">
                    {eventData.categoryStats?.map((cat, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                        <span className="text-sm text-gray-700 capitalize">{cat._id}</span>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-gray-900">{cat.count} events</span>
                          <span className="text-sm text-gray-500">{cat.participants} participants</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Other tabs would follow similar pattern */}
          {activeTab !== 'overview' && (
            <div className="text-center py-12">
              <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Coming Soon</h3>
              <p className="mt-1 text-sm text-gray-500">
                Detailed {activeTab} analytics are being developed.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Reports
