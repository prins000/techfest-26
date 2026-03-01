const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');
// const emailService = require('../services/emailService');

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (Super Admin only)
// @access  Private (Super Admin)
router.get('/', protect, authorize('super_admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    
    if (req.query.role) {
      filter.role = req.query.role;
    }
    
    if (req.query.department) {
      filter.department = req.query.department;
    }
    
    if (req.query.year) {
      filter.year = req.query.year;
    }
    
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { collegeId: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve users. Please try again later.'
    });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private (Super Admin or own user)
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('assignedEvents', 'name startDate endDate status')
      .populate('assignedTasks', 'title status dueDate');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found. Please check the user ID and try again.'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.role === 'super_admin' ||
      req.user._id.toString() === req.params.id;

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to view this user profile.'
      });
    }

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve user information. Please try again later.'
    });
  }
});

// @route   POST /api/users
// @desc    Create new user (Super Admin only)
// @access  Private (Super Admin)
router.post('/', protect, authorize('super_admin'), [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').notEmpty().withMessage('Phone number is required'),
  body('department').notEmpty().withMessage('Department is required'),
  body('year').isIn(['1st', '2nd', '3rd', '4th', 'Faculty']).withMessage('Invalid year'),
  body('collegeId').notEmpty().withMessage('College ID is required'),
  body('role').isIn(['super_admin', 'admin', 'faculty_coordinator', 'club_coordinator', 'team_lead', 'volunteer', 'campus_ambassador']).withMessage('Invalid role')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Please check your input and fix the validation errors.',
        errors: errors.array()
      });
    }

    const { email, collegeId } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { collegeId }] });
    if (existingUser) {
      const field = existingUser.email === email ? 'email' : 'college ID';
      return res.status(400).json({
        success: false,
        message: `A user with this ${field} already exists. Please use a different ${field}.`
      });
    }

    const user = new User(req.body);
    await user.save();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    // Create welcome notification
    await Notification.create({
      recipient: user._id,
      title: 'Welcome to TechFest Management System',
      message: `Welcome ${user.name}! Your account has been created successfully.`,
      type: 'success',
      category: 'system'
    });

    // Send welcome email
    // await emailService.sendWelcomeEmail(user.email, user.name);

    res.status(201).json({
      success: true,
      message: `User "${user.name}" has been created successfully.`,
      data: { user: userResponse }
    });
  } catch (error) {
    console.error('Create user error:', error);
    
    // Handle specific errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).json({
        success: false,
        message: `This ${field} is already in use. Please use a different ${field}.`
      });
    }
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed. Please check your input.',
        errors: errors.map(msg => ({ msg }))
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to create user. Please try again later.'
    });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user
// @access  Private (Super Admin or own user)
router.put('/:id', protect, [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('phone').optional().notEmpty().withMessage('Phone cannot be empty'),
  body('department').optional().notEmpty().withMessage('Department cannot be empty'),
  body('year').optional().isIn(['1st', '2nd', '3rd', '4th', 'Faculty']).withMessage('Invalid year')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.role === 'super_admin' ||
      req.user._id.toString() === req.params.id;

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this user'
      });
    }

    // Non-super admins cannot change role
    if (req.user.role !== 'super_admin' && req.body.role) {
      delete req.body.role;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'User updated successfully',
      data: { user: updatedUser }
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/users/:id
// @desc    Delete user (Super Admin only)
// @access  Private (Super Admin)
router.delete('/:id', protect, authorize('super_admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Cannot delete self
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/users/:id/deactivate
// @desc    Deactivate user (Super Admin only)
// @access  Private (Super Admin)
router.put('/:id/deactivate', protect, authorize('super_admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Cannot deactivate self
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate your own account'
      });
    }

    user.isActive = false;
    await user.save();

    // Create notification
    await Notification.create({
      recipient: user._id,
      title: 'Account Deactivated',
      message: 'Your account has been deactivated by the administrator.',
      type: 'warning',
      category: 'system'
    });

    res.json({
      success: true,
      message: 'User deactivated successfully'
    });
  } catch (error) {
    console.error('Deactivate user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/users/:id/activate
// @desc    Activate user (Super Admin only)
// @access  Private (Super Admin)
router.put('/:id/activate', protect, authorize('super_admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.isActive = true;
    await user.save();

    // Create notification
    await Notification.create({
      recipient: user._id,
      title: 'Account Activated',
      message: 'Your account has been activated by the administrator.',
      type: 'success',
      category: 'system'
    });

    res.json({
      success: true,
      message: 'User activated successfully'
    });
  } catch (error) {
    console.error('Activate user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/users/stats
// @desc    Get user statistics
// @access  Private (Admin and Super Admin)
router.get('/stats', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          activeUsers: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          },
          inactiveUsers: {
            $sum: { $cond: [{ $eq: ['$isActive', false] }, 1, 0] }
          }
        }
      }
    ]);

    const roleStats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    const departmentStats = await User.aggregate([
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 }
        }
      }
    ]);

    const yearStats = await User.aggregate([
      {
        $group: {
          _id: '$year',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totalUsers: stats[0]?.totalUsers || 0,
        activeUsers: stats[0]?.activeUsers || 0,
        inactiveUsers: stats[0]?.inactiveUsers || 0,
        roleStats,
        departmentStats,
        yearStats
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/users/referral-stats
// @desc    Get referral statistics (Campus Ambassador only)
// @access  Private (Campus Ambassador)
router.get('/referral-stats', protect, authorize('campus_ambassador'), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    // Get users referred by this campus ambassador
    const referredUsers = await User.find({ referredBy: req.user._id })
      .select('name email createdAt');

    // Count how many have registered for events
    const Registration = require('../models/Registration');
    const referredUserIds = referredUsers.map(u => u._id);
    
    const registrationStats = await Registration.aggregate([
      {
        $match: {
          $or: [
            { teamLeader: { $in: referredUserIds } },
            { 'teamMembers.user': { $in: referredUserIds } }
          ]
        }
      },
      {
        $group: {
          _id: null,
          totalRegistrations: { $sum: 1 },
          uniqueUsers: { $addToSet: '$teamLeader' }
        }
      }
    ]);

    const earnings = (referredUsers.length * 50) + (registrationStats[0]?.totalRegistrations * 50);

    res.json({
      success: true,
      data: {
        referralCount: user.referralCount,
        referredUsers: referredUsers.length,
        referralRegistrations: registrationStats[0]?.totalRegistrations || 0,
        earnings
      }
    });
  } catch (error) {
    console.error('Get referral stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/users/my-referrals
// @desc    Get users referred by current user (Campus Ambassador only)
// @access  Private (Campus Ambassador)
router.get('/my-referrals', protect, authorize('campus_ambassador'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const referredUsers = await User.find({ referredBy: req.user._id })
      .select('name email createdAt department year')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments({ referredBy: req.user._id });

    // Check if each referred user has registered for events
    const Registration = require('../models/Registration');
    const referredUserIds = referredUsers.map(u => u._id);
    
    const registrationCounts = await Registration.aggregate([
      {
        $match: {
          $or: [
            { teamLeader: { $in: referredUserIds } },
            { 'teamMembers.user': { $in: referredUserIds } }
          ]
        }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $in: ['$teamLeader', referredUserIds] },
              '$teamLeader',
              { $arrayElemAt: ['$teamMembers.user', 0] }
            ]
          },
          count: { $sum: 1 }
        }
      }
    ]);

    // Add registration info to each referred user
    const usersWithRegistrations = referredUsers.map(user => {
      const regCount = registrationCounts.find(r => r._id.toString() === user._id.toString());
      return {
        ...user.toObject(),
        hasRegistered: (regCount?.count || 0) > 0,
        registrationCount: regCount?.count || 0
      };
    });

    res.json({
      success: true,
      data: {
        referrals: usersWithRegistrations,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get my referrals error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
