import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout/Layout'
import Login from './pages/Auth/Login'
import Register from './pages/Auth/Register'
import ForgotPassword from './pages/Auth/ForgotPassword'
import ResetPassword from './pages/Auth/ResetPassword'
import Events from './pages/Events/Events'
import EventDetails from './pages/Events/EventDetails'
import CreateEvent from './pages/Events/CreateEvent'
import EditEvent from './pages/Events/EditEvent'
import Registrations from './pages/Registrations/Registrations'
import Tasks from './pages/Tasks/Tasks'
import TaskDetails from './pages/Tasks/TaskDetails'
import CreateTask from './pages/Tasks/CreateTask'
import Profile from './pages/Profile/Profile'
import Reports from './pages/Reports/Reports'
import Notifications from './pages/Notifications/Notifications'
import Users from './pages/Users/Users'
import CreateUser from './pages/Users/CreateUser'
import NotFound from './pages/NotFound/NotFound'

// Role-based components
import SuperAdminDashboard from './pages/Dashboard/SuperAdminDashboard'
import AdminDashboard from './pages/Dashboard/AdminDashboard'
import FacultyCoordinatorDashboard from './pages/Dashboard/FacultyCoordinatorDashboard'
import ClubCoordinatorDashboard from './pages/Dashboard/ClubCoordinatorDashboard'
import TeamLeadDashboard from './pages/Dashboard/TeamLeadDashboard'
import VolunteerDashboard from './pages/Dashboard/VolunteerDashboard'
import CampusAmbassadorDashboard from './pages/Dashboard/CampusAmbassadorDashboard'

function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // Protected Route Component
  const ProtectedRoute = ({ children, requiredRole = null }) => {
    if (!user) {
      return <Navigate to="/login" replace />
    }

    if (requiredRole && user.role !== requiredRole) {
      return <Navigate to="/dashboard" replace />
    }

    return children
  }

  // Role-based Dashboard Component
  const DashboardComponent = () => {
    switch (user?.role) {
      case 'super_admin':
        return <SuperAdminDashboard />
      case 'admin':
        return <AdminDashboard />
      case 'faculty_coordinator':
        return <FacultyCoordinatorDashboard />
      case 'club_coordinator':
        return <ClubCoordinatorDashboard />
      case 'team_lead':
        return <TeamLeadDashboard />
      case 'volunteer':
        return <VolunteerDashboard />
      case 'campus_ambassador':
        return <CampusAmbassadorDashboard />
      default:
        return <Navigate to="/login" replace />
    }
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={!user ? <Login /> : <Navigate to="/dashboard" replace />} />
      <Route path="/register" element={!user ? <Register /> : <Navigate to="/dashboard" replace />} />
      <Route path="/forgot-password" element={!user ? <ForgotPassword /> : <Navigate to="/dashboard" replace />} />
      <Route path="/reset-password" element={!user ? <ResetPassword /> : <Navigate to="/dashboard" replace />} />

      {/* Protected Routes */}
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardComponent />} />
        
        {/* Event Routes */}
        <Route path="events" element={<Events />} />
        <Route path="events/:id" element={<EventDetails />} />
        <Route 
          path="events/create" 
          element={
            <ProtectedRoute requiredRole={['admin', 'club_coordinator', 'super_admin']}>
              <CreateEvent />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="events/:id/edit" 
          element={
            <ProtectedRoute requiredRole={['admin', 'club_coordinator', 'super_admin']}>
              <EditEvent />
            </ProtectedRoute>
          } 
        />

        {/* Registration Routes */}
        <Route path="registrations" element={<Registrations />} />
        
        {/* Task Routes */}
        <Route path="tasks" element={<Tasks />} />
        <Route path="tasks/:id" element={<TaskDetails />} />
        <Route 
          path="tasks/create" 
          element={
            <ProtectedRoute requiredRole={['super_admin', 'admin', 'club_coordinator', 'team_lead']}>
              <CreateTask />
            </ProtectedRoute>
          } 
        />

        {/* Profile */}
        <Route path="profile" element={<Profile />} />

        {/* Reports - Admin and Super Admin only */}
        <Route 
          path="reports" 
          element={
            <ProtectedRoute requiredRole={['admin', 'super_admin', 'faculty_coordinator', 'club_coordinator']}>
              <Reports />
            </ProtectedRoute>
          } 
        />

        {/* Notifications */}
        <Route path="notifications" element={<Notifications />} />

        {/* User Management - Super Admin only */}
        <Route 
          path="users" 
          element={
            <ProtectedRoute requiredRole="super_admin">
              <Users />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="users/create" 
          element={
            <ProtectedRoute requiredRole="super_admin">
              <CreateUser />
            </ProtectedRoute>
          } 
        />
      </Route>

      {/* 404 Route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
