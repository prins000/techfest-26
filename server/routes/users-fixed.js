const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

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
    
    if (req.query.search) {
      filter.$text = { $search: req.query.search };
    }
    
    if (req.query.role) {
      filter.role = req.query.role;
    }
    
    if (req.query.department) {
      filter.department = req.query.department;
    }
    
    if (req.query.year) {
      filter.year = req.query.year;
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
      message: 'Server error'
    });
  }
});

// @route   GET /api/users/:id
// @desc    Get user by ID
// @access  Private (Super Admin or own user)
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user has access to view this user
    if (req.user.role !== 'super_admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this user'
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
      message: 'Server error'
    });
  }
});

// @route   POST /api/users
// @desc    Create new user
// @access  Private (Super Admin only)
router.post('/', protect, authorize('super_admin'), [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone').notEmpty().withMessage('Phone is required'),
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
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { name, email, password, phone, department, year, collegeId, role, referralCode } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [{ email }, { collegeId }] 
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email or college ID'
      });
    }

    const user = new User({
      name,
      email,
      password,
      phone,
      department,
      year,
      collegeId,
      role,
      referralCode
    });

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

    // Check if user has access to update this user
    if (req.user.role !== 'super_admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this user'
      });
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
// @desc    Delete user
// @access  Private (Super Admin only)
router.delete('/:id', protect, authorize('super_admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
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

// @route   GET /api/users/referral-stats
// @desc    Get campus ambassador's referral statistics
// @access  Private (Campus Ambassador only)
router.get('/referral-stats', protect, async (req, res) => {
  try {
    // Check if user is campus ambassador
    if (req.user.role !== 'campus_ambassador') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const [
      referralCount,
      referralRegistrations,
      earnings
    ] = await Promise.all([
      User.findById(req.user._id).select('referralCount'),
      Registration.countDocuments({ referredBy: req.user._id }),
      Registration.aggregate([
        { $match: { referredBy: req.user._id } },
        { $group: { _id: null, total: { $sum: '$paymentAmount' } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        referralCount: referralCount?.referralCount || 0,
        referralRegistrations,
        earnings: earnings[0]?.total || 0,
        upcomingEvents: 0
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
// @desc    Get campus ambassador's referrals
// @access  Private (Campus Ambassador only)
router.get('/my-referrals', protect, async (req, res) => {
  try {
    // Check if user is campus ambassador
    if (req.user.role !== 'campus_ambassador') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const referrals = await User.find({ referredBy: req.user._id })
      .select('name email department year createdAt referralCode')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments({ referredBy: req.user._id });

    res.json({
      success: true,
      data: {
        referrals,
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
