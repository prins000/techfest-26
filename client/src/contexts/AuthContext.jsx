import { createContext, useContext, useReducer, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'

// Create axios instance
const api = axios.create({
  baseURL: '/api',
})

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle token expiration
      const errorMessage = error.response.data?.message || 'Your session has expired'
      
      // Only show toast if it's not a login attempt (to avoid duplicate messages)
      if (!window.location.pathname.includes('/login')) {
        toast.error(errorMessage)
      }
      
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      
      // Redirect to login
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    } else if (error.response?.status === 403) {
      // Handle forbidden access
      toast.error('Access denied. You do not have permission to access this resource.')
    } else if (error.response?.status === 429) {
      // Handle rate limiting
      toast.error('Too many requests. Please try again later.')
    } else if (error.code === 'NETWORK_ERROR' || !error.response) {
      // Handle network errors
      toast.error('Network error. Please check your internet connection.')
    }
    
    return Promise.reject(error)
  }
)

const AuthContext = createContext()

// Initial state
const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  loading: true,
  error: null
}

// Action types
const AUTH_START = 'AUTH_START'
const AUTH_SUCCESS = 'AUTH_SUCCESS'
const AUTH_FAILURE = 'AUTH_FAILURE'
const LOGOUT = 'LOGOUT'
const CLEAR_ERROR = 'CLEAR_ERROR'
const UPDATE_USER = 'UPDATE_USER'

// Reducer
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_START:
      return {
        ...state,
        loading: true,
        error: null
      }
    case AUTH_SUCCESS:
      return {
        ...state,
        loading: false,
        user: action.payload.user,
        token: action.payload.token,
        error: null
      }
    case AUTH_FAILURE:
      return {
        ...state,
        loading: false,
        error: action.payload,
        user: null,
        token: null
      }
    case LOGOUT:
      return {
        ...state,
        user: null,
        token: null,
        loading: false,
        error: null
      }
    case CLEAR_ERROR:
      return {
        ...state,
        error: null
      }
    case UPDATE_USER:
      return {
        ...state,
        user: { ...state.user, ...action.payload }
      }
    default:
      return state
  }
}

// Auth Provider
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState)

  // Check if user is logged in on app start
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token')
      const user = localStorage.getItem('user')

      if (token && user) {
        try {
          const response = await api.get('/auth/me')
          dispatch({
            type: AUTH_SUCCESS,
            payload: {
              user: response.data.data.user,
              token
            }
          })
        } catch (error) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          dispatch({ type: LOGOUT })
        }
      } else {
        dispatch({ type: LOGOUT })
      }
    }

    initAuth()
  }, [])

  // Login function
  const login = async (credentials) => {
    try {
      dispatch({ type: AUTH_START })
      const response = await api.post('/auth/login', credentials)
      
      const { token, user } = response.data.data
      
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      
      dispatch({
        type: AUTH_SUCCESS,
        payload: { token, user }
      })
      
      toast.success(`Welcome back, ${user.name}!`)
      return { success: true }
    } catch (error) {
      let errorMessage = 'Login failed'
      
      if (error.response) {
        // Server responded with error
        const { status, data } = error.response
        
        if (status === 400) {
          if (data.errors && data.errors.length > 0) {
            // Validation errors
            errorMessage = data.errors.map(err => err.msg).join(', ')
          } else {
            errorMessage = data.message || 'Invalid input data'
          }
        } else if (status === 401) {
          if (data.message === 'Account is deactivated') {
            errorMessage = 'Your account has been deactivated. Please contact administrator.'
          } else if (data.message === 'Invalid credentials') {
            errorMessage = 'Incorrect email or password. Please try again.'
          } else {
            errorMessage = data.message || 'Authentication failed'
          }
        } else if (status === 403) {
          errorMessage = 'Access denied. You do not have permission to access this resource.'
        } else if (status === 429) {
          errorMessage = 'Too many login attempts. Please try again later.'
        } else if (status >= 500) {
          errorMessage = 'Server error. Please try again later.'
        } else {
          errorMessage = data.message || 'Login failed'
        }
      } else if (error.request) {
        // Network error
        errorMessage = 'Network error. Please check your internet connection.'
      } else {
        // Other error
        errorMessage = 'An unexpected error occurred. Please try again.'
      }
      
      dispatch({
        type: AUTH_FAILURE,
        payload: errorMessage
      })
      toast.error(errorMessage)
      return { success: false, error: errorMessage }
    }
  }

  // Register function
  const register = async (userData) => {
    try {
      dispatch({ type: AUTH_START })
      const response = await api.post('/auth/register', userData)
      
      const { token, user } = response.data.data
      
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      
      dispatch({
        type: AUTH_SUCCESS,
        payload: { token, user }
      })
      
      toast.success(`Welcome to Tech Fest, ${user.name}!`)
      return { success: true }
    } catch (error) {
      let errorMessage = 'Registration failed'
      
      if (error.response) {
        const { status, data } = error.response
        
        if (status === 400) {
          if (data.errors && data.errors.length > 0) {
            // Validation errors
            errorMessage = data.errors.map(err => err.msg).join(', ')
          } else if (data.message === 'User already exists') {
            errorMessage = 'An account with this email already exists. Please try logging in.'
          } else {
            errorMessage = data.message || 'Invalid input data'
          }
        } else if (status === 409) {
          errorMessage = 'An account with this email already exists. Please try logging in.'
        } else if (status === 422) {
          errorMessage = data.message || 'Invalid registration data'
        } else if (status >= 500) {
          errorMessage = 'Server error during registration. Please try again later.'
        } else {
          errorMessage = data.message || 'Registration failed'
        }
      } else if (error.request) {
        errorMessage = 'Network error. Please check your internet connection.'
      } else {
        errorMessage = 'An unexpected error occurred. Please try again.'
      }
      
      dispatch({
        type: AUTH_FAILURE,
        payload: errorMessage
      })
      toast.error(errorMessage)
      return { success: false, error: errorMessage }
    }
  }

  // Logout function
  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    dispatch({ type: LOGOUT })
    toast.success('Logged out successfully')
  }

  // Update user profile
  const updateProfile = async (profileData) => {
    try {
      const response = await api.put('/auth/profile', profileData)
      const updatedUser = response.data.data.user
      
      localStorage.setItem('user', JSON.stringify(updatedUser))
      dispatch({
        type: UPDATE_USER,
        payload: updatedUser
      })
      
      toast.success('Profile updated successfully!')
      return { success: true }
    } catch (error) {
      let errorMessage = 'Profile update failed'
      
      if (error.response) {
        const { status, data } = error.response
        
        if (status === 400) {
          if (data.errors && data.errors.length > 0) {
            errorMessage = data.errors.map(err => err.msg).join(', ')
          } else {
            errorMessage = data.message || 'Invalid profile data'
          }
        } else if (status === 401) {
          errorMessage = 'You are not authorized to update this profile'
        } else if (status === 403) {
          errorMessage = 'Access denied. You cannot update this profile.'
        } else if (status === 404) {
          errorMessage = 'User not found'
        } else if (status >= 500) {
          errorMessage = 'Server error. Please try again later.'
        } else {
          errorMessage = data.message || 'Profile update failed'
        }
      } else if (error.request) {
        errorMessage = 'Network error. Please check your internet connection.'
      } else {
        errorMessage = 'An unexpected error occurred. Please try again.'
      }
      
      toast.error(errorMessage)
      return { success: false, error: errorMessage }
    }
  }

  // Change password
  const changePassword = async (passwordData) => {
    try {
      await api.post('/auth/change-password', passwordData)
      toast.success('Password changed successfully!')
      return { success: true }
    } catch (error) {
      let errorMessage = 'Password change failed'
      
      if (error.response) {
        const { status, data } = error.response
        
        if (status === 400) {
          if (data.errors && data.errors.length > 0) {
            errorMessage = data.errors.map(err => err.msg).join(', ')
          } else if (data.message === 'Current password is incorrect') {
            errorMessage = 'Current password is incorrect. Please try again.'
          } else {
            errorMessage = data.message || 'Invalid password data'
          }
        } else if (status === 401) {
          errorMessage = 'You are not authorized to change this password'
        } else if (status >= 500) {
          errorMessage = 'Server error. Please try again later.'
        } else {
          errorMessage = data.message || 'Password change failed'
        }
      } else if (error.request) {
        errorMessage = 'Network error. Please check your internet connection.'
      } else {
        errorMessage = 'An unexpected error occurred. Please try again.'
      }
      
      toast.error(errorMessage)
      return { success: false, error: errorMessage }
    }
  }

  // Clear error
  const clearError = () => {
    dispatch({ type: CLEAR_ERROR })
  }

  const value = {
    ...state,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    clearError,
    api
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthContext
