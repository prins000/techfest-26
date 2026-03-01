import { NavLink, useLocation } from 'react-router-dom'
import {
  HomeIcon,
  CalendarIcon,
  UserGroupIcon,
  ClipboardDocumentListIcon,
  BellIcon,
  ChartBarIcon,
  UserIcon,
  CogIcon,
  ArrowRightOnRectangleIcon,
  UsersIcon,
  TicketIcon,
  CheckIcon,
  AcademicCapIcon,
  BriefcaseIcon,
  HandRaisedIcon
} from '@heroicons/react/24/outline'
import { useAuth } from '../../contexts/AuthContext'

const navigation = {
  super_admin: [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'Events', href: '/events', icon: CalendarIcon },
    { name: 'Registrations', href: '/registrations', icon: TicketIcon },
    { name: 'Tasks', href: '/tasks', icon: CheckIcon },
    { name: 'Users', href: '/users', icon: UsersIcon },
    { name: 'Reports', href: '/reports', icon: ChartBarIcon },
    { name: 'Notifications', href: '/notifications', icon: BellIcon },
  ],
  admin: [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'Events', href: '/events', icon: CalendarIcon },
    { name: 'Registrations', href: '/registrations', icon: TicketIcon },
    { name: 'Tasks', href: '/tasks', icon: CheckIcon },
    { name: 'Reports', href: '/reports', icon: ChartBarIcon },
    { name: 'Notifications', href: '/notifications', icon: BellIcon },
  ],
  faculty_coordinator: [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'My Events', href: '/events', icon: CalendarIcon },
    { name: 'Registrations', href: '/registrations', icon: TicketIcon },
    { name: 'Reports', href: '/reports', icon: ChartBarIcon },
    { name: 'Notifications', href: '/notifications', icon: BellIcon },
  ],
  club_coordinator: [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'Events', href: '/events', icon: CalendarIcon },
    { name: 'Registrations', href: '/registrations', icon: TicketIcon },
    { name: 'Tasks', href: '/tasks', icon: CheckIcon },
    { name: 'Reports', href: '/reports', icon: ChartBarIcon },
    { name: 'Notifications', href: '/notifications', icon: BellIcon },
  ],
  team_lead: [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'My Tasks', href: '/tasks', icon: CheckIcon },
    { name: 'Team Members', href: '/users', icon: UserGroupIcon },
    { name: 'Notifications', href: '/notifications', icon: BellIcon },
  ],
  volunteer: [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'My Tasks', href: '/tasks', icon: CheckIcon },
    { name: 'Notifications', href: '/notifications', icon: BellIcon },
  ],
  campus_ambassador: [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'Referrals', href: '/dashboard', icon: HandRaisedIcon },
    { name: 'Events', href: '/events', icon: CalendarIcon },
    { name: 'Notifications', href: '/notifications', icon: BellIcon },
  ]
}

const roleIcons = {
  super_admin: AcademicCapIcon,
  admin: BriefcaseIcon,
  faculty_coordinator: AcademicCapIcon,
  club_coordinator: BriefcaseIcon,
  team_lead: UserGroupIcon,
  volunteer: UserIcon,
  campus_ambassador: HandRaisedIcon
}

const roleColors = {
  super_admin: 'bg-purple-100 text-purple-800',
  admin: 'bg-blue-100 text-blue-800',
  faculty_coordinator: 'bg-green-100 text-green-800',
  club_coordinator: 'bg-yellow-100 text-yellow-800',
  team_lead: 'bg-indigo-100 text-indigo-800',
  volunteer: 'bg-gray-100 text-gray-800',
  campus_ambassador: 'bg-pink-100 text-pink-800'
}

const Sidebar = ({ user, onClose }) => {
  const location = useLocation()
  const { logout } = useAuth()

  const currentNavigation = navigation[user.role] || []

  const handleLogout = () => {
    logout()
    onClose?.()
  }

  const RoleIcon = roleIcons[user.role]

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Logo */}
      <div className="flex items-center justify-center h-16 px-4 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">TF</span>
          </div>
          <span className="text-xl font-bold text-gray-900">TechFest</span>
        </div>
      </div>

      {/* User Info */}
      <div className="px-4 py-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
            <UserIcon className="w-6 h-6 text-gray-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user.name}
            </p>
            <div className="flex items-center mt-1">
              <RoleIcon className="w-3 h-3 mr-1" />
              <span className={`text-xs px-2 py-1 rounded-full ${roleColors[user.role]}`}>
                {user.role.replace('_', ' ').toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-1">
        {currentNavigation.map((item) => {
          const isActive = location.pathname === item.href || 
                          (item.href !== '/dashboard' && location.pathname.startsWith(item.href))
          
          return (
            <NavLink
              key={item.name}
              to={item.href}
              onClick={onClose}
              className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700 border-r-2 border-primary-700'
                  : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <item.icon
                className={`mr-3 h-5 w-5 flex-shrink-0 ${
                  isActive ? 'text-primary-700' : 'text-gray-400 group-hover:text-gray-500'
                }`}
              />
              {item.name}
            </NavLink>
          )
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="px-4 py-4 border-t border-gray-200 space-y-1">
        <NavLink
          to="/profile"
          onClick={onClose}
          className="group flex items-center px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-50 hover:text-gray-900 transition-colors"
        >
          <CogIcon className="mr-3 h-5 w-5 text-gray-400 group-hover:text-gray-500" />
          Profile Settings
        </NavLink>
        
        <button
          onClick={handleLogout}
          className="w-full group flex items-center px-3 py-2 text-sm font-medium text-red-600 rounded-md hover:bg-red-50 hover:text-red-700 transition-colors"
        >
          <ArrowRightOnRectangleIcon className="mr-3 h-5 w-5 text-red-400 group-hover:text-red-500" />
          Logout
        </button>
      </div>
    </div>
  )
}

export default Sidebar
