const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
      next();
    } catch (error) {
      console.error('Auth middleware error:', error);
      return res.status(401).json({
        success: false,
        message: 'Not authorized, token failed'
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no token'
    });
  }
};

// Role-based access control
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    next();
  };
};

// Permission-based access control
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (!req.user.permissions[permission]) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to perform this action'
      });
    }

    next();
  };
};

// Check if user can access specific event
const canAccessEvent = async (req, res, next) => {
  try {
    const Event = require('../models/Event');
    const event = await Event.findById(req.params.id || req.body.event);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Super admin can access all events
    if (req.user.role === 'super_admin') {
      return next();
    }

    // Admin can access all events
    if (req.user.role === 'admin') {
      return next();
    }

    // Check if user is assigned to this event
    const isAssigned = event.organizer.toString() === req.user._id.toString() ||
                      (event.facultyCoordinator && event.facultyCoordinator.toString() === req.user._id.toString()) ||
                      (event.clubCoordinator && event.clubCoordinator.toString() === req.user._id.toString()) ||
                      event.teamLeads.some(lead => lead.toString() === req.user._id.toString()) ||
                      event.volunteers.some(volunteer => volunteer.toString() === req.user._id.toString());

    if (!isAssigned) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this event'
      });
    }

    next();
  } catch (error) {
    console.error('Event access check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Check if user can access specific task
const canAccessTask = async (req, res, next) => {
  try {
    const Task = require('../models/Task');
    const task = await Task.findById(req.params.id || req.body.task);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Super admin can access all tasks
    if (req.user.role === 'super_admin') {
      return next();
    }

    // Admin can access all tasks
    if (req.user.role === 'admin') {
      return next();
    }

    // Check if user is assigned to this task or assigned it
    const isAssigned = task.assignedTo.toString() === req.user._id.toString() ||
                      task.assignedBy.toString() === req.user._id.toString();

    if (!isAssigned) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this task'
      });
    }

    next();
  } catch (error) {
    console.error('Task access check error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = {
  protect,
  authorize,
  requirePermission,
  canAccessEvent,
  canAccessTask
};
