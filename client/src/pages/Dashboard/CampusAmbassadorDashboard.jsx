import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  UserGroupIcon,
  HandRaisedIcon,
  CalendarIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline'

const CampusAmbassadorDashboard = () => {
  const { api, user } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    referralCount: 0,
    referralRegistrations: 0,
    upcomingEvents: 0,
    earnings: 0
  })
  const [referrals, setReferrals] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [statsRes, referralsRes] = await Promise.all([
        api.get('/users/referral-stats'),
        api.get('/users/my-referrals?limit=5')
      ])

      setStats({
        referralCount: statsRes.data.data.referralCount || 0,
        referralRegistrations: statsRes.data.data.referralRegistrations || 0,
        upcomingEvents: statsRes.data.data.upcomingEvents || 0,
        earnings: statsRes.data.data.earnings || 0
      })

      setReferrals(referralsRes.data.data.referrals || [])
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Total Referrals',
      value: stats.referralCount,
      icon: UserGroupIcon,
      color: 'bg-blue-500',
      description: 'People you referred'
    },
    {
      title: 'Registrations',
      value: stats.referralRegistrations,
      icon: HandRaisedIcon,
      color: 'bg-green-500',
      description: 'From your referrals'
    },
    {
      title: 'Earnings',
      value: `₹${stats.earnings}`,
      icon: CurrencyDollarIcon,
      color: 'bg-purple-500',
      description: 'From referrals'
    },
    {
      title: 'Upcoming Events',
      value: stats.upcomingEvents,
      icon: CalendarIcon,
      color: 'bg-yellow-500',
      description: 'Promote these events'
    }
  ]

  const copyReferralCode = () => {
    navigator.clipboard.writeText(user.referralCode)
    // Show toast notification
    alert('Referral code copied to clipboard!')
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
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Campus Ambassador Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Track your referrals and earn rewards
        </p>
      </div>

      {/* Referral Code Card */}
      <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg p-6 text-white">
        <h3 className="text-lg font-medium mb-2">Your Referral Code</h3>
        <div className="flex items-center space-x-4">
          <div className="bg-white bg-opacity-20 rounded-lg px-4 py-2 font-mono text-lg">
            {user.referralCode}
          </div>
          <button
            onClick={copyReferralCode}
            className="bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Copy Code
          </button>
        </div>
        <p className="text-sm mt-2 text-white text-opacity-90">
          Share this code with friends to earn rewards when they register!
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

      {/* Recent Referrals */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Recent Referrals
            </h3>
            <button 
              onClick={() => navigate('/events')}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              View All
            </button>
          </div>
          
          {referrals.length === 0 ? (
            <div className="text-center py-8">
              <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No referrals yet</h3>
              <p className="mt-1 text-sm text-gray-500">
                Start sharing your referral code to earn rewards!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {referrals.map((referral) => (
                <div key={referral._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <UserGroupIcon className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">
                        {referral.name}
                      </h4>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-xs text-gray-500">
                          {referral.email}
                        </span>
                        <span className="text-xs text-gray-500">
                          Joined: {new Date(referral.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      referral.hasRegistered ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {referral.hasRegistered ? 'Registered' : 'Joined'}
                    </span>
                    {referral.hasRegistered && (
                      <span className="text-xs text-green-600 font-medium">
                        +₹50
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Promotion Tips */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Promotion Tips
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Social Media</h4>
              <p className="text-sm text-blue-700">
                Share your referral code on WhatsApp, Instagram, and other social platforms
              </p>
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <h4 className="text-sm font-medium text-green-900 mb-2">Campus Events</h4>
              <p className="text-sm text-green-700">
                Promote TechFest during college events and gatherings
              </p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <h4 className="text-sm font-medium text-purple-900 mb-2">Word of Mouth</h4>
              <p className="text-sm text-purple-700">
                Tell your friends and classmates about the exciting events
              </p>
            </div>
            <div className="p-4 bg-yellow-50 rounded-lg">
              <h4 className="text-sm font-medium text-yellow-900 mb-2">Create Content</h4>
              <p className="text-sm text-yellow-700">
                Make posts or videos about TechFest and include your referral code
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Rewards Info */}
      <div className="bg-gradient-to-r from-green-500 to-blue-500 rounded-lg p-6 text-white">
        <h3 className="text-lg font-medium mb-2">Rewards Program</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Per successful registration:</span>
            <span className="font-medium">₹50</span>
          </div>
          <div className="flex justify-between">
            <span>10+ referrals:</span>
            <span className="font-medium">₹100 bonus</span>
          </div>
          <div className="flex justify-between">
            <span>25+ referrals:</span>
            <span className="font-medium">₹300 bonus</span>
          </div>
          <div className="flex justify-between">
            <span>50+ referrals:</span>
            <span className="font-medium">₹750 bonus</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CampusAmbassadorDashboard
