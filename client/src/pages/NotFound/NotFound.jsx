import { useNavigate } from 'react-router-dom'
import {
  ExclamationTriangleIcon,
  HomeIcon
} from '@heroicons/react/24/outline'

const NotFound = () => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          {/* Icon */}
          <div className="mx-auto h-12 w-12 text-gray-400">
            <ExclamationTriangleIcon />
          </div>
          
          {/* Message */}
          <h1 className="mt-4 text-3xl font-bold text-gray-900">404</h1>
          <h2 className="mt-2 text-xl font-semibold text-gray-900">Page not found</h2>
          <p className="mt-2 text-sm text-gray-600">
            Sorry, we couldn't find the page you're looking for.
          </p>
          
          {/* Action Button */}
          <div className="mt-6">
            <button
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              <HomeIcon className="h-4 w-4 mr-2" />
              Go back home
            </button>
          </div>
          
          {/* Help Links */}
          <div className="mt-8">
            <p className="text-sm text-gray-600 mb-4">
              Maybe you were looking for:
            </p>
            <div className="space-y-2">
              <a
                href="/dashboard"
                className="text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                Dashboard
              </a>
              <br />
              <a
                href="/events"
                className="text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                Events
              </a>
              <br />
              <a
                href="/tasks"
                className="text-sm text-primary-600 hover:text-primary-800 font-medium"
              >
                Tasks
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default NotFound
