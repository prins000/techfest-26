const express = require('express');
const { body, validationResult } = require('express-validator');
const Registration = require('../models/Registration');
const Event = require('../models/Event');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize, requirePermission } = require('../middleware/auth');
// const emailService = require('../services/emailService');

const router = express.Router();

// @route   GET /api/registrations
// @desc    Get all registrations (with filtering)
// @access  Private (Admin, Super Admin, Faculty Coordinator, Club Coordinator)
router.get('/', protect, authorize('admin', 'super_admin', 'faculty_coordinator', 'club_coordinator'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    
    if (req.query.event) {
      filter.event = req.query.event;
    }
    
    if (req.query.status) {
      filter.status = req.query.status;
    }
    
    if (req.query.type) {
      filter.type = req.query.type;
    }

    // Faculty coordinators can only see registrations for their events
    if (req.user.role === 'faculty_coordinator') {
      const facultyEvents = await Event.find({ facultyCoordinator: req.user._id }).select('_id');
      filter.event = { $in: facultyEvents.map(e => e._id) };
    }

    // Club coordinators can only see registrations for their events
    if (req.user.role === 'club_coordinator') {
      const clubEvents = await Event.find({ clubCoordinator: req.user._id }).select('_id');
      filter.event = { $in: clubEvents.map(e => e._id) };
    }

    const registrations = await Registration.find(filter)
      .populate('event', 'name startDate endDate category')
      .populate('teamLeader', 'name email department')
      .populate('teamMembers.user', 'name email')
      .populate('approvedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Registration.countDocuments(filter);

    res.json({
      success: true,
      data: {
        registrations,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get registrations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve registrations. Please try again later.'
    });
  }
});

// @route   GET /api/registrations/:id
// @desc    Get registration by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id)
      .populate('event', 'name startDate endDate venue category maxParticipants')
      .populate('teamLeader', 'name email phone department year')
      .populate('teamMembers.user', 'name email phone department year')
      .populate('approvedBy', 'name email')
      .populate('notes.author', 'name email');

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found. Please check the registration ID and try again.'
      });
    }

    // Check access permissions
    const event = await Event.findById(registration.event._id);
    const hasAccess = 
      req.user.role === 'super_admin' ||
      req.user.role === 'admin' ||
      (req.user.role === 'faculty_coordinator' && event.facultyCoordinator.toString() === req.user._id.toString()) ||
      (req.user.role === 'club_coordinator' && event.clubCoordinator.toString() === req.user._id.toString()) ||
      registration.teamLeader._id.toString() === req.user._id.toString() ||
      registration.teamMembers.some(member => member.user._id.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this registration'
      });
    }

    res.json({
      success: true,
      data: { registration }
    });
  } catch (error) {
    console.error('Get registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/registrations
// @desc    Create new registration
// @access  Private
router.post('/', protect, [
  body('event').isMongoId().withMessage('Valid event ID is required'),
  body('type').isIn(['individual', 'team']).withMessage('Invalid registration type'),
  body('teamName').if(body('type').equals('team')).notEmpty().withMessage('Team name is required for team registration'),
  body('teamMembers').isArray().withMessage('Team members must be an array'),
  body('teamMembers.*.name').notEmpty().withMessage('Team member name is required'),
  body('teamMembers.*.email').isEmail().withMessage('Valid email is required'),
  body('teamMembers.*.phone').notEmpty().withMessage('Phone number is required'),
  body('teamMembers.*.collegeId').notEmpty().withMessage('College ID is required'),
  body('teamMembers.*.department').notEmpty().withMessage('Department is required'),
  body('teamMembers.*.year').isIn(['1st', '2nd', '3rd', '4th', 'Faculty']).withMessage('Invalid year')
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

    const { event, type, teamName, teamMembers, referralCode } = req.body;

    // Check if event exists and is accepting registrations
    const eventDoc = await Event.findById(event);
    if (!eventDoc) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    if (eventDoc.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Event is not accepting registrations'
      });
    }

    if (new Date() > eventDoc.registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    if (eventDoc.currentParticipants >= eventDoc.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'Event is full'
      });
    }

    // Check if user is already registered
    const existingRegistration = await Registration.findOne({
      event,
      $or: [
        { teamLeader: req.user._id },
        { 'teamMembers.user': req.user._id }
      ]
    });

    if (existingRegistration) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this event'
      });
    }

    // Validate team size for team registrations
    if (type === 'team') {
      if (teamMembers.length < eventDoc.minTeamSize || teamMembers.length > eventDoc.maxTeamSize) {
        return res.status(400).json({
          success: false,
          message: `Team size must be between ${eventDoc.minTeamSize} and ${eventDoc.maxTeamSize} members`
        });
      }
    }

    // Process referral code
    let referredBy = null;
    if (referralCode) {
      const referrer = await User.findOne({ referralCode, role: 'campus_ambassador' });
      if (referrer) {
        referredBy = referrer._id;
      }
    }

    // Create registration
    const registrationData = {
      event,
      type,
      teamName: type === 'team' ? teamName : undefined,
      teamLeader: req.user._id,
      teamMembers: type === 'team' ? teamMembers : [{
        user: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        collegeId: req.user.collegeId,
        department: req.user.department,
        year: req.user.year
      }],
      paymentAmount: eventDoc.registrationFee,
      paymentMethod: eventDoc.registrationFee > 0 ? 'online' : 'free',
      referralCode,
      status: eventDoc.approvalRequired ? 'pending' : 'approved'
    };

    const registration = new Registration(registrationData);
    await registration.save();

    // Update event participant count
    await Event.findByIdAndUpdate(event, {
      $inc: { currentParticipants: type === 'team' ? teamMembers.length : 1 }
    });

    // Create notification for event organizers
    if (eventDoc.approvalRequired) {
      await Notification.create({
        recipient: eventDoc.organizer,
        title: 'New Registration Pending Approval',
        message: `New registration for ${eventDoc.name} is pending approval`,
        type: 'info',
        category: 'registration',
        relatedEntity: 'Registration',
        relatedEntityId: registration._id
      });
    }

    const populatedRegistration = await Registration.findById(registration._id)
      .populate('event', 'name startDate endDate')
      .populate('teamLeader', 'name email');

    res.status(201).json({
      success: true,
      message: 'Registration submitted successfully',
      data: { registration: populatedRegistration }
    });
  } catch (error) {
    console.error('Create registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/registrations/:id/approve
// @desc    Approve registration
// @access  Private (Admin, Faculty Coordinator, Club Coordinator)
router.put('/:id/approve', protect, requirePermission('canApproveRegistrations'), async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id).populate('event');
    
    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found'
      });
    }

    if (registration.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Registration is not pending approval'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.role === 'super_admin' ||
      req.user.role === 'admin' ||
      (req.user.role === 'faculty_coordinator' && registration.event.facultyCoordinator.toString() === req.user._id.toString()) ||
      (req.user.role === 'club_coordinator' && registration.event.clubCoordinator.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to approve this registration'
      });
    }

    registration.status = 'approved';
    registration.approvalDate = new Date();
    registration.approvedBy = req.user._id;
    await registration.save();

    // Create notification for team leader
    await Notification.create({
      recipient: registration.teamLeader,
      title: 'Registration Approved',
      message: `Your registration for ${registration.event.name} has been approved`,
      type: 'success',
      category: 'registration',
      relatedEntity: 'Registration',
      relatedEntityId: registration._id
    });

    // Send email notification to team leader
    // const teamLeader = await User.findById(registration.teamLeader);
    // if (teamLeader && teamLeader.email) {
    //   await emailService.sendRegistrationApprovedEmail(
    //     teamLeader.email,
    //     teamLeader.name,
    //     registration.event.name
    //   );
    // }

    res.json({
      success: true,
      message: 'Registration approved successfully',
      data: { registration }
    });
  } catch (error) {
    console.error('Approve registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/registrations/:id/reject
// @desc    Reject registration
// @access  Private (Admin, Faculty Coordinator, Club Coordinator)
router.put('/:id/reject', protect, requirePermission('canApproveRegistrations'), [
  body('rejectionReason').trim().notEmpty().withMessage('Rejection reason is required')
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

    const registration = await Registration.findById(req.params.id).populate('event');
    
    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found'
      });
    }

    if (registration.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Registration is not pending approval'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.role === 'super_admin' ||
      req.user.role === 'admin' ||
      (req.user.role === 'faculty_coordinator' && registration.event.facultyCoordinator.toString() === req.user._id.toString()) ||
      (req.user.role === 'club_coordinator' && registration.event.clubCoordinator.toString() === req.user._id.toString());

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reject this registration'
      });
    }

    registration.status = 'rejected';
    registration.rejectionReason = req.body.rejectionReason;
    await registration.save();

    // Update event participant count
    const teamSize = registration.type === 'team' ? registration.teamMembers.length : 1;
    await Event.findByIdAndUpdate(registration.event._id, {
      $inc: { currentParticipants: -teamSize }
    });

    // Create notification for team leader
    await Notification.create({
      recipient: registration.teamLeader,
      title: 'Registration Rejected',
      message: `Your registration for ${registration.event.name} has been rejected. Reason: ${req.body.rejectionReason}`,
      type: 'error',
      category: 'registration',
      relatedEntity: 'Registration',
      relatedEntityId: registration._id
    });

    // Send email notification to team leader
    // const teamLeader = await User.findById(registration.teamLeader);
    // if (teamLeader && teamLeader.email) {
    //   await emailService.sendRegistrationRejectedEmail(
    //     teamLeader.email,
    //     teamLeader.name,
    //     registration.event.name,
    //     req.body.rejectionReason
    //   );
    // }

    res.json({
      success: true,
      message: 'Registration rejected successfully',
      data: { registration }
    });
  } catch (error) {
    console.error('Reject registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/registrations/my-registrations
// @desc    Get current user's registrations
// @access  Private
router.get('/my-registrations', protect, async (req, res) => {
  try {
    const registrations = await Registration.find({
      $or: [
        { teamLeader: req.user._id },
        { 'teamMembers.user': req.user._id }
      ]
    })
      .populate('event', 'name startDate endDate venue category status')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { registrations }
    });
  } catch (error) {
    console.error('Get my registrations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/registrations/stats
// @desc    Get registration statistics
// @access  Private
router.get('/stats', protect, async (req, res) => {
  try {
    const stats = await Registration.aggregate([
      {
        $group: {
          _id: null,
          totalRegistrations: { $sum: 1 },
          pendingApprovals: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          approvedRegistrations: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
          },
          rejectedRegistrations: {
            $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
          },
          totalRevenue: { $sum: '$paymentAmount' }
        }
      }
    ]);

    const eventStats = await Registration.aggregate([
      {
        $lookup: {
          from: 'events',
          localField: 'event',
          foreignField: '_id',
          as: 'eventInfo'
        }
      },
      { $unwind: '$eventInfo' },
      {
        $group: {
          _id: '$eventInfo.category',
          count: { $sum: 1 },
          revenue: { $sum: '$paymentAmount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totalRegistrations: stats[0]?.totalRegistrations || 0,
        pendingApprovals: stats[0]?.pendingApprovals || 0,
        approvedRegistrations: stats[0]?.approvedRegistrations || 0,
        rejectedRegistrations: stats[0]?.rejectedRegistrations || 0,
        totalRevenue: stats[0]?.totalRevenue || 0,
        eventStats
      }
    });
  } catch (error) {
    console.error('Get registration stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
