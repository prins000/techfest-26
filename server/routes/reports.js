const express = require('express');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Task = require('../models/Task');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/reports/overview
// @desc    Get system overview statistics
// @access  Private (Admin and Super Admin)
router.get('/overview', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    // Get counts for all major entities
    const [
      userStats,
      eventStats,
      registrationStats,
      taskStats
    ] = await Promise.all([
      User.aggregate([
        {
          $group: {
            _id: null,
            totalUsers: { $sum: 1 },
            activeUsers: { $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] } }
          }
        }
      ]),
      Event.aggregate([
        {
          $group: {
            _id: null,
            totalEvents: { $sum: 1 },
            publishedEvents: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
            completedEvents: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            totalParticipants: { $sum: '$currentParticipants' }
          }
        }
      ]),
      Registration.aggregate([
        {
          $group: {
            _id: null,
            totalRegistrations: { $sum: 1 },
            approvedRegistrations: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            pendingRegistrations: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            totalRevenue: { $sum: '$paymentAmount' }
          }
        }
      ]),
      Task.aggregate([
        {
          $group: {
            _id: null,
            totalTasks: { $sum: 1 },
            completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } }
          }
        }
      ])
    ]);

    res.json({
      success: true,
      data: {
        users: {
          total: userStats[0]?.totalUsers || 0,
          active: userStats[0]?.activeUsers || 0
        },
        events: {
          total: eventStats[0]?.totalEvents || 0,
          published: eventStats[0]?.publishedEvents || 0,
          completed: eventStats[0]?.completedEvents || 0,
          totalParticipants: eventStats[0]?.totalParticipants || 0
        },
        registrations: {
          total: registrationStats[0]?.totalRegistrations || 0,
          approved: registrationStats[0]?.approvedRegistrations || 0,
          pending: registrationStats[0]?.pendingRegistrations || 0,
          totalRevenue: registrationStats[0]?.totalRevenue || 0
        },
        tasks: {
          total: taskStats[0]?.totalTasks || 0,
          completed: taskStats[0]?.completedTasks || 0,
          inProgress: taskStats[0]?.inProgressTasks || 0
        }
      }
    });
  } catch (error) {
    console.error('Get overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/events
// @desc    Get detailed event reports
// @access  Private (Admin and Super Admin)
router.get('/events', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { startDate, endDate, category, status } = req.query;
    
    // Build filter
    const filter = {};
    if (startDate && endDate) {
      filter.startDate = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    if (category) {
      filter.category = category;
    }
    if (status) {
      filter.status = status;
    }

    const events = await Event.find(filter)
      .populate('organizer', 'name email')
      .sort({ startDate: -1 });

    // Calculate statistics
    const stats = await Event.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalEvents: { $sum: 1 },
          totalParticipants: { $sum: '$currentParticipants' },
          averageParticipants: { $avg: '$currentParticipants' },
          totalRevenue: { $sum: '$registrationFee' }
        }
      }
    ]);

    const categoryStats = await Event.aggregate([
      { $match: filter },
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
        events,
        stats: stats[0] || {
          totalEvents: 0,
          totalParticipants: 0,
          averageParticipants: 0,
          totalRevenue: 0
        },
        categoryStats
      }
    });
  } catch (error) {
    console.error('Get event reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/registrations
// @desc    Get registration reports
// @access  Private (Admin and Super Admin)
router.get('/registrations', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { startDate, endDate, status, eventType } = req.query;
    
    // Build filter
    let matchStage = {};
    if (startDate && endDate) {
      matchStage.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    if (status) {
      matchStage.status = status;
    }

    let pipeline = [
      { $match: matchStage }
    ];

    // Add event filter if specified
    if (eventType) {
      pipeline.push({
        $lookup: {
          from: 'events',
          localField: 'event',
          foreignField: '_id',
          as: 'eventInfo'
        }
      });
      pipeline.push({ $unwind: '$eventInfo' });
      pipeline.push({ $match: { 'eventInfo.category': eventType } });
    }

    // Calculate statistics
    pipeline.push(
      {
        $group: {
          _id: null,
          totalRegistrations: { $sum: 1 },
          approvedRegistrations: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
          rejectedRegistrations: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
          pendingRegistrations: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          totalRevenue: { $sum: '$paymentAmount' },
          averageRevenue: { $avg: '$paymentAmount' }
        }
      }
    );

    const stats = await Registration.aggregate(pipeline);

    // Get daily registration trends
    const dailyTrends = await Registration.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          revenue: { $sum: '$paymentAmount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        stats: stats[0] || {
          totalRegistrations: 0,
          approvedRegistrations: 0,
          rejectedRegistrations: 0,
          pendingRegistrations: 0,
          totalRevenue: 0,
          averageRevenue: 0
        },
        dailyTrends
      }
    });
  } catch (error) {
    console.error('Get registration reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/tasks
// @desc    Get task performance reports
// @access  Private (Admin and Super Admin)
router.get('/tasks', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { startDate, endDate, status, assignee } = req.query;
    
    // Build filter
    const filter = {};
    if (startDate && endDate) {
      filter.startDate = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    if (status) {
      filter.status = status;
    }
    if (assignee) {
      filter.assignedTo = assignee;
    }

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('event', 'name')
      .sort({ createdAt: -1 });

    // Calculate statistics
    const stats = await Task.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalTasks: { $sum: 1 },
          completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          overdueTasks: {
            $sum: {
              $cond: [
                { $and: [{ $lt: ['$dueDate', new Date()] }, { $ne: ['$status', 'completed'] }] },
                1,
                0
              ]
            }
          },
          averageCompletionTime: {
            $avg: {
              $cond: [
                { $eq: ['$status', 'completed'] },
                { $divide: [{ $subtract: ['$completedAt', '$startDate'] }, 1000 * 60 * 60 * 24] },
                null
              ]
            }
          }
        }
      }
    ]);

    const priorityStats = await Task.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }
      }
    ]);

    const assigneeStats = await Task.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$assignedTo',
          totalTasks: { $sum: 1 },
          completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo'
        }
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          name: '$userInfo.name',
          email: '$userInfo.email',
          totalTasks: 1,
          completedTasks: 1,
          completionRate: {
            $multiply: [
              { $divide: ['$completedTasks', '$totalTasks'] },
              100
            ]
          }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        tasks,
        stats: stats[0] || {
          totalTasks: 0,
          completedTasks: 0,
          inProgressTasks: 0,
          overdueTasks: 0,
          averageCompletionTime: 0
        },
        priorityStats,
        assigneeStats
      }
    });
  } catch (error) {
    console.error('Get task reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/revenue
// @desc    Get revenue reports
// @access  Private (Admin and Super Admin)
router.get('/revenue', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { startDate, endDate, period } = req.query;
    
    // Build filter
    const filter = {};
    if (startDate && endDate) {
      filter.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    // Determine grouping format
    let groupFormat;
    switch (period) {
      case 'daily':
        groupFormat = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
        break;
      case 'weekly':
        groupFormat = { $dateToString: { format: '%Y-%U', date: '$createdAt' } };
        break;
      case 'monthly':
        groupFormat = { $dateToString: { format: '%Y-%m', date: '$createdAt' } };
        break;
      default:
        groupFormat = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };
    }

    // Revenue by period
    const revenueByPeriod = await Registration.aggregate([
      { $match: { ...filter, status: 'approved' } },
      {
        $group: {
          _id: groupFormat,
          revenue: { $sum: '$paymentAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Revenue by event category
    const revenueByCategory = await Registration.aggregate([
      { $match: { ...filter, status: 'approved' } },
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
          revenue: { $sum: '$paymentAmount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Total revenue statistics
    const totalStats = await Registration.aggregate([
      { $match: { ...filter, status: 'approved' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$paymentAmount' },
          totalRegistrations: { $sum: 1 },
          averageRevenue: { $avg: '$paymentAmount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        revenueByPeriod,
        revenueByCategory,
        totalStats: totalStats[0] || {
          totalRevenue: 0,
          totalRegistrations: 0,
          averageRevenue: 0
        }
      }
    });
  } catch (error) {
    console.error('Get revenue reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/recent-activity
// @desc    Get recent activity across all entities
// @access  Private (Admin and Super Admin)
router.get('/recent-activity', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    
    // Get recent activity from different collections
    const [
      recentUsers,
      recentEvents,
      recentRegistrations,
      recentTasks
    ] = await Promise.all([
      User.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('name email role createdAt')
        .lean(),
      Event.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('name category createdAt')
        .lean(),
      Registration.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('event', 'name')
        .populate('teamLeader', 'name')
        .select('status createdAt')
        .lean(),
      Task.find()
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('title status createdAt')
        .lean()
    ]);

    // Combine and format activity
    const activity = [
      ...recentUsers.map(user => ({
        type: 'user',
        description: `New user ${user.name} registered as ${user.role.replace('_', ' ')}`,
        timestamp: user.createdAt,
        data: user
      })),
      ...recentEvents.map(event => ({
        type: 'event',
        description: `Event "${event.name}" was created`,
        timestamp: event.createdAt,
        data: event
      })),
      ...recentRegistrations.map(reg => ({
        type: 'registration',
        description: `${reg.teamLeader?.name || 'Unknown'} registered for ${reg.event?.name || 'Unknown'}`,
        timestamp: reg.createdAt,
        data: reg
      })),
      ...recentTasks.map(task => ({
        type: 'task',
        description: `Task "${task.title}" was created`,
        timestamp: task.createdAt,
        data: task
      }))
    ];

    // Sort by timestamp and limit
    const sortedActivity = activity
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, limit);

    res.json({
      success: true,
      data: {
        activity: sortedActivity
      }
    });
  } catch (error) {
    console.error('Get recent activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/reports/export/:type
// @desc    Export reports in CSV format
// @access  Private (Admin and Super Admin)
router.get('/export/:type', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { type } = req.params;
    const { startDate, endDate } = req.query;
    
    let data = [];
    let filename = '';
    let headers = [];

    // Build date filter
    const dateFilter = {};
    if (startDate && endDate) {
      dateFilter.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }

    switch (type) {
      case 'events':
        data = await Event.find(dateFilter)
          .populate('organizer', 'name email')
          .lean();
        filename = `events-${new Date().toISOString().split('T')[0]}.csv`;
        headers = ['Name', 'Category', 'Type', 'Start Date', 'End Date', 'Venue', 'Max Participants', 'Current Participants', 'Status', 'Organizer'];
        break;

      case 'registrations':
        data = await Registration.find(dateFilter)
          .populate('event', 'name category')
          .populate('teamLeader', 'name email')
          .lean();
        filename = `registrations-${new Date().toISOString().split('T')[0]}.csv`;
        headers = ['Event Name', 'Category', 'Type', 'Team Leader', 'Email', 'Status', 'Payment Status', 'Payment Amount', 'Registration Date'];
        break;

      case 'tasks':
        data = await Task.find(dateFilter)
          .populate('assignedTo', 'name email')
          .populate('event', 'name')
          .lean();
        filename = `tasks-${new Date().toISOString().split('T')[0]}.csv`;
        headers = ['Title', 'Event', 'Assigned To', 'Status', 'Priority', 'Start Date', 'Due Date', 'Created Date'];
        break;

      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid export type'
        });
    }

    // Convert to CSV
    const csvRows = [headers.join(',')];
    
    for (const item of data) {
      const row = [];
      
      if (type === 'events') {
        row.push(
          `"${item.name}"`,
          `"${item.category}"`,
          `"${item.type}"`,
          `"${new Date(item.startDate).toLocaleDateString()}"`,
          `"${new Date(item.endDate).toLocaleDateString()}"`,
          `"${item.venue}"`,
          item.maxParticipants,
          item.currentParticipants,
          `"${item.status}"`,
          `"${item.organizer?.name || ''}"`
        );
      } else if (type === 'registrations') {
        row.push(
          `"${item.event?.name || ''}"`,
          `"${item.event?.category || ''}"`,
          `"${item.type}"`,
          `"${item.teamLeader?.name || ''}"`,
          `"${item.teamLeader?.email || ''}"`,
          `"${item.status}"`,
          `"${item.paymentStatus}"`,
          item.paymentAmount,
          `"${new Date(item.createdAt).toLocaleDateString()}"`
        );
      } else if (type === 'tasks') {
        row.push(
          `"${item.title}"`,
          `"${item.event?.name || ''}"`,
          `"${item.assignedTo?.name || ''}"`,
          `"${item.status}"`,
          `"${item.priority}"`,
          `"${new Date(item.startDate).toLocaleDateString()}"`,
          `"${new Date(item.dueDate).toLocaleDateString()}"`,
          `"${new Date(item.createdAt).toLocaleDateString()}"`
        );
      }
      
      csvRows.push(row.join(','));
    }

    const csvContent = csvRows.join('\n');
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
