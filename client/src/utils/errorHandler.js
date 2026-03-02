import { Toaster } from "react-hot-toast"
import toast from Toaster

// Global error handler utility
export const handleApiError = (error, defaultMessage = 'An error occurred') => {
  let errorMessage = defaultMessage
  
  if (error.response) {
    // Server responded with error
    const { status, data } = error.response
    
    switch (status) {
      case 400:
        if (data.errors && data.errors.length > 0) {
          // Validation errors
          errorMessage = data.errors.map(err => err.msg || err.message).join(', ')
        } else if (data.message) {
          errorMessage = data.message
        } else {
          errorMessage = 'Invalid request data'
        }
        break
        
      case 401:
        if (data.message === 'Account is deactivated') {
          errorMessage = 'Your account has been deactivated. Please contact administrator.'
        } else if (data.message === 'Invalid credentials') {
          errorMessage = 'Incorrect email or password. Please try again.'
        } else if (data.message === 'Token expired') {
          errorMessage = 'Your session has expired. Please login again.'
        } else {
          errorMessage = data.message || 'Authentication failed'
        }
        break
        
      case 403:
        errorMessage = 'Access denied. You do not have permission to perform this action.'
        break
        
      case 404:
        errorMessage = 'The requested resource was not found.'
        break
        
      case 409:
        errorMessage = data.message || 'Resource already exists.'
        break
        
      case 422:
        errorMessage = data.message || 'Invalid data provided.'
        break
        
      case 429:
        errorMessage = 'Too many requests. Please try again later.'
        break
        
      case 500:
        errorMessage = 'Server error. Please try again later.'
        break
        
      case 503:
        errorMessage = 'Service unavailable. Please try again later.'
        break
        
      default:
        errorMessage = data.message || `Request failed with status ${status}`
    }
  } else if (error.request) {
    // Network error
    errorMessage = 'Network error. Please check your internet connection.'
  } else {
    // Other error
    errorMessage = error.message || defaultMessage
  }
  
  return errorMessage
}

// Show error toast with proper message
export const showErrorToast = (error, defaultMessage = 'An error occurred') => {
  const errorMessage = handleApiError(error, defaultMessage)
  toast.error(errorMessage)
  return errorMessage
}

// Show success toast
export const showSuccessToast = (message) => {
  toast.success(message)
}

// Show loading toast
export const showLoadingToast = (message) => {
  return toast.loading(message)
}

// Dismiss toast
export const dismissToast = (toastId) => {
  toast.dismiss(toastId)
}

// Handle form validation errors
export const handleFormErrors = (errors) => {
  if (Array.isArray(errors)) {
    return errors.map(err => err.msg || err.message).join(', ')
  } else if (typeof errors === 'object') {
    return Object.values(errors).join(', ')
  }
  return errors
}

// Common error messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your internet connection.',
  SERVER_ERROR: 'Server error. Please try again later.',
  UNAUTHORIZED: 'You are not authorized to perform this action.',
  FORBIDDEN: 'Access denied. You do not have permission to access this resource.',
  NOT_FOUND: 'The requested resource was not found.',
  VALIDATION_ERROR: 'Please check your input and try again.',
  LOGIN_FAILED: 'Incorrect email or password. Please try again.',
  ACCOUNT_DEACTIVATED: 'Your account has been deactivated. Please contact administrator.',
  SESSION_EXPIRED: 'Your session has expired. Please login again.',
  EMAIL_EXISTS: 'An account with this email already exists.',
  INVALID_CREDENTIALS: 'Invalid credentials provided.',
  GENERIC_ERROR: 'An unexpected error occurred. Please try again.'
}

// Get user-friendly error message based on error type
export const getUserFriendlyError = (errorType, customMessage = null) => {
  return customMessage || ERROR_MESSAGES[errorType] || ERROR_MESSAGES.GENERIC_ERROR
}
