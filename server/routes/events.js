const express = require('express');
const { body, validationResult } = require('express-validator');
const multer = require('multer');
const path = require('path');
const Event = require('../models/Event');
const User = require('../models/User');
const { protect, authorize, requirePermission, canAccessEvent } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/events/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5000000
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image and PDF files are allowed'));
    }
  }
});

// @route   GET /api/events
// @desc    Get all events with filtering and pagination
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = { status: 'published' };
    
    if (req.query.category) {
      filter.category = req.query.category;
    }
    
    if (req.query.type) {
      filter.type = req.query.type;
    }
    
    if (req.query.search) {
      filter.$text = { $search: req.query.search };
    }

    // Date filters
    if (req.query.startDate) {
      filter.startDate = { $gte: new Date(req.query.startDate) };
    }
    
    if (req.query.endDate) {
      filter.endDate = { $lte: new Date(req.query.endDate) };
    }

    const events = await Event.find(filter)
      .populate('organizer', 'name email')
      .populate('facultyCoordinator', 'name email')
      .populate('clubCoordinator', 'name email')
      .sort({ startDate: 1 })
      .skip(skip)
      .limit(limit);

    const total = await Event.countDocuments(filter);

    res.json({
      success: true,
      data: {
        events,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve events. Please try again later.'
    });
  }
});

// @route   GET /api/events/:id
// @desc    Get event by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('organizer', 'name email phone')
      .populate('facultyCoordinator', 'name email phone')
      .populate('clubCoordinator', 'name email phone')
      .populate('teamLeads', 'name email phone')
      .populate('volunteers', 'name email phone');

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found. Please check the event ID and try again.'
      });
    }

    res.json({
      success: true,
      data: { event }
    });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve event details. Please try again later.'
    });
  }
});

// @route   POST /api/events
// @desc    Create new event
// @access  Private (Admin, Club Coordinator, Super Admin)
router.post('/', protect, requirePermission('canCreateEvents'), [
  body('name').trim().notEmpty().withMessage('Event name is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('category').isIn(['technical', 'cultural', 'sports', 'workshop', 'seminar', 'competition', 'exhibition']).withMessage('Invalid category'),
  body('type').isIn(['individual', 'team']).withMessage('Invalid type'),
  body('maxParticipants').isInt({ min: 1 }).withMessage('Max participants must be at least 1'),
  body('startDate').isISO8601().withMessage('Invalid start date'),
  body('endDate').isISO8601().withMessage('Invalid end date'),
  body('venue').trim().notEmpty().withMessage('Venue is required'),
  body('registrationDeadline').isISO8601().withMessage('Invalid registration deadline')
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

    const eventData = {
      ...req.body,
      organizer: req.user._id
    };

    // Validate dates
    if (new Date(eventData.endDate) <= new Date(eventData.startDate)) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after the start date. Please adjust the dates.'
      });
    }

    if (new Date(eventData.registrationDeadline) >= new Date(eventData.startDate)) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline must be before the event start date. Please adjust the deadline.'
      });
    }

    const event = new Event(eventData);
    await event.save();

    // Update user's assigned events
    await User.findByIdAndUpdate(req.user._id, {
      $push: { assignedEvents: event._id }
    });

    const populatedEvent = await Event.findById(event._id)
      .populate('organizer', 'name email')
      .populate('facultyCoordinator', 'name email')
      .populate('clubCoordinator', 'name email');

    res.status(201).json({
      success: true,
      message: `Event "${event.name}" has been created successfully.`,
      data: { event: populatedEvent }
    });
  } catch (error) {
    console.error('Create event error:', error);
    
    // Handle specific errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).json({
        success: false,
        message: `An event with this ${field} already exists. Please use a different ${field}.`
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
      message: 'Failed to create event. Please try again later.'
    });
  }
});

// @route   PUT /api/events/:id
// @desc    Update event
// @access  Private (with event access)
router.put('/:id', protect, canAccessEvent, [
  body('name').optional().trim().notEmpty().withMessage('Event name cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('category').optional().isIn(['technical', 'cultural', 'sports', 'workshop', 'seminar', 'competition', 'exhibition']).withMessage('Invalid category'),
  body('type').optional().isIn(['individual', 'team']).withMessage('Invalid type'),
  body('maxParticipants').optional().isInt({ min: 1 }).withMessage('Max participants must be at least 1')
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

    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if event can be edited
    if (event.status === 'completed' || event.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit completed or cancelled events'
      });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('organizer', 'name email')
      .populate('facultyCoordinator', 'name email')
      .populate('clubCoordinator', 'name email');

    res.json({
      success: true,
      message: 'Event updated successfully',
      data: { event: updatedEvent }
    });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/events/:id
// @desc    Delete event
// @access  Private (Admin, Super Admin, or event organizer with delete permission)
router.delete('/:id', protect, canAccessEvent, requirePermission('canDeleteEvents'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if event can be deleted
    if (event.status === 'ongoing' || event.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete ongoing or completed events'
      });
    }

    await Event.findByIdAndDelete(req.params.id);

    // Remove event from users' assigned events
    await User.updateMany(
      { assignedEvents: req.params.id },
      { $pull: { assignedEvents: req.params.id } }
    );

    res.json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/events/:id/upload-poster
// @desc    Upload event poster
// @access  Private (with event access)
router.post('/:id/upload-poster', protect, canAccessEvent, upload.single('poster'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { poster: `/uploads/events/${req.file.filename}` },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Poster uploaded successfully',
      data: { poster: event.poster }
    });
  } catch (error) {
    console.error('Upload poster error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/events/stats
// @desc    Get event statistics
// @access  Private
router.get('/stats', protect, async (req, res) => {
  try {
    const stats = await Event.aggregate([
      {
        $group: {
          _id: null,
          totalEvents: { $sum: 1 },
          publishedEvents: {
            $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] }
          },
          upcomingEvents: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$status', 'published'] }, { $gt: ['$startDate', new Date()] }] },
                1,
                0
              ]
            }
          },
          totalParticipants: { $sum: '$currentParticipants' }
        }
      }
    ]);

    const categoryStats = await Event.aggregate([
      { $match: { status: 'published' } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          participants: { $sum: '$currentParticipants' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totalEvents: stats[0]?.totalEvents || 0,
        publishedEvents: stats[0]?.publishedEvents || 0,
        upcomingEvents: stats[0]?.upcomingEvents || 0,
        totalParticipants: stats[0]?.totalParticipants || 0,
        categoryStats
      }
    });
  } catch (error) {
    console.error('Get event stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/events/my-events
// @desc    Get events assigned to current user
// @access  Private
router.get('/my-events', protect, async (req, res) => {
  try {
    const events = await Event.find({
      $or: [
        { organizer: req.user._id },
        { facultyCoordinator: req.user._id },
        { clubCoordinator: req.user._id },
        { teamLeads: req.user._id },
        { volunteers: req.user._id }
      ]
    })
      .populate('organizer', 'name email')
      .populate('facultyCoordinator', 'name email')
      .populate('clubCoordinator', 'name email')
      .sort({ startDate: 1 });

    res.json({
      success: true,
      data: { events }
    });
  } catch (error) {
    console.error('Get my events error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/events/categories
// @desc    Get all event categories
// @access  Private
router.get('/categories', protect, async (req, res) => {
  try {
    // Get unique categories from existing events
    const categories = await Event.distinct('category');
    
    // Default categories if no events exist
    const defaultCategories = [
      'technical',
      'cultural', 
      'sports',
      'workshop',
      'seminar',
      'competition',
      'exhibition'
    ];

    const allCategories = [...new Set([...categories, ...defaultCategories])];
    
    // Format for frontend
    const formattedCategories = allCategories.map(cat => ({
      value: cat,
      label: cat.charAt(0).toUpperCase() + cat.slice(1)
    }));

    res.json({
      success: true,
      data: {
        categories: formattedCategories
      }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/events/club-stats
// @desc    Get club coordinator's statistics
// @access  Private (Club Coordinator only)
router.get('/club-stats', protect, async (req, res) => {
  try {
    // Check if user is club coordinator
    if (req.user.role !== 'club_coordinator') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const [
      clubEvents,
      totalRegistrations,
      activeVolunteers,
      pendingApprovals
    ] = await Promise.all([
      Event.countDocuments({ clubCoordinator: req.user._id }),
      Registration.countDocuments(),
      User.distinct('assignedTo', { 'assignedBy': req.user._id }),
      Registration.countDocuments({ 
        status: 'pending',
        'event.clubCoordinator': req.user._id 
      })
    ]);

    res.json({
      success: true,
      data: {
        clubEvents,
        totalRegistrations,
        activeVolunteers,
        pendingApprovals
      }
    });
  } catch (error) {
    console.error('Get club stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/events/club-events
// @desc    Get club coordinator's events
// @access  Private (Club Coordinator only)
router.get('/club-events', protect, async (req, res) => {
  try {
    // Check if user is club coordinator
    if (req.user.role !== 'club_coordinator') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { clubCoordinator: req.user._id };
    
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const events = await Event.find(filter)
      .populate('clubCoordinator', 'name email')
      .sort({ startDate: 1 })
      .skip(skip)
      .limit(limit);

    const total = await Event.countDocuments(filter);

    res.json({
      success: true,
      data: {
        events,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get club events error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/events/faculty-stats
// @desc    Get faculty coordinator's statistics
// @access  Private (Faculty Coordinator only)
router.get('/faculty-stats', protect, async (req, res) => {
  try {
    // Check if user is faculty coordinator
    if (req.user.role !== 'faculty_coordinator') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const [
      assignedEvents,
      totalRegistrations,
      pendingApprovals,
      completedEvents
    ] = await Promise.all([
      Event.countDocuments({ facultyCoordinator: req.user._id }),
      Registration.countDocuments({ 'event.facultyCoordinator': req.user._id }),
      Registration.countDocuments({ 
        status: 'pending',
        'event.facultyCoordinator': req.user._id 
      }),
      Event.countDocuments({ 
        facultyCoordinator: req.user._id,
        status: 'completed' 
      })
    ]);

    res.json({
      success: true,
      data: {
        assignedEvents,
        totalRegistrations,
        pendingApprovals,
        completedEvents
      }
    });
  } catch (error) {
    console.error('Get faculty stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/events/assigned-events
// @desc    Get faculty coordinator's assigned events
// @access  Private (Faculty Coordinator only)
router.get('/assigned-events', protect, async (req, res) => {
  try {
    // Check if user is faculty coordinator
    if (req.user.role !== 'faculty_coordinator') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { facultyCoordinator: req.user._id };
    
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const events = await Event.find(filter)
      .populate('facultyCoordinator', 'name email')
      .sort({ startDate: 1 })
      .skip(skip)
      .limit(limit);

    const total = await Event.countDocuments(filter);

    res.json({
      success: true,
      data: {
        events,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get assigned events error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
