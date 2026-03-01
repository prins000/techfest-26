const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Event = require('../models/Event');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/tasks
// @desc    Get all tasks (with filtering)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    console.log('Tasks endpoint called with query params:', req.query);
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    
    // Filter by assigned user
    if (req.user.role !== 'super_admin' && req.user.role !== 'admin') {
      filter.assignedTo = req.user._id;
    }
    
    // Search filter
    if (req.query.search) {
      console.log('Adding search filter for:', req.query.search);
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    console.log('Final filter:', filter);
    
    if (req.query.status) {
      filter.status = req.query.status;
    }
    
    if (req.query.priority) {
      filter.priority = req.query.priority;
    }
    
    if (req.query.category) {
      filter.category = req.query.category;
    }
    
    if (req.query.event) {
      filter.event = req.query.event;
    }

    const tasks = await Task.find(filter)
      .populate('event', 'name startDate endDate')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Task.countDocuments(filter);

    res.json({
      success: true,
      data: {
        tasks,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/tasks/:id
// @desc    Get task by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('event', 'name startDate endDate venue')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email')
      .populate('dependencies', 'title status dueDate')
      .populate('subtasks.assignedTo', 'name email')
      .populate('attachments.uploadedBy', 'name email')
      .populate('comments.author', 'name email');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to this task
    if (req.user.role !== 'super_admin' && 
        req.user.role !== 'admin' && 
        task.assignedTo._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this task'
      });
    }

    res.json({
      success: true,
      data: { task }
    });
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/tasks
// @desc    Create new task
// @access  Private (Admin, Club Coordinator, Team Lead)
router.post('/', protect, [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('event').isMongoId().withMessage('Valid event ID is required'),
  body('assignedTo').isMongoId().withMessage('Valid assignee ID is required'),
  body('priority').isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  body('status').isIn(['todo', 'in_progress', 'completed', 'cancelled']).withMessage('Invalid status'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('dueDate').isISO8601().withMessage('Valid due date is required'),
  body('estimatedHours').isInt({ min: 1 }).withMessage('Estimated hours must be at least 1')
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

    const {
      title,
      description,
      event,
      assignedTo,
      priority,
      status,
      startDate,
      dueDate,
      estimatedHours,
      category,
      tags
    } = req.body;

    // Check if event exists
    const eventDoc = await Event.findById(event);
    if (!eventDoc) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if assignee exists
    const assignee = await User.findById(assignedTo);
    if (!assignee) {
      return res.status(404).json({
        success: false,
        message: 'Assignee not found'
      });
    }

    const task = new Task({
      title,
      description,
      event,
      assignedTo,
      priority,
      status,
      startDate,
      dueDate,
      estimatedHours,
      category,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      assignedBy: req.user._id
    });

    await task.save();

    // Update user's assigned tasks
    await User.findByIdAndUpdate(assignedTo, {
      $push: { assignedTasks: task._id }
    });

    // Create notification for assignee
    await Notification.create({
      recipient: assignedTo,
      title: 'New Task Assigned',
      message: `You have been assigned a new task: ${task.title}`,
      type: 'info',
      category: 'task',
      relatedEntity: 'Task',
      relatedEntityId: task._id
    });

    const populatedTask = await Task.findById(task._id)
      .populate('event', 'name')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    res.status(201).json({
      success: true,
      message: `Task "${task.title}" has been created and assigned to ${assignee.name}.`,
      data: { task: populatedTask }
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/tasks/:id
// @desc    Update task
// @access  Private
router.put('/:id', protect, [
  body('title').optional().trim().notEmpty().withMessage('Task title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('status').optional().isIn(['todo', 'in_progress', 'completed', 'cancelled']).withMessage('Invalid status'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority')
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

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to this task
    if (req.user.role !== 'super_admin' && 
        req.user.role !== 'admin' && 
        task.assignedTo._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this task'
      });
    }

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('event', 'name')
     .populate('assignedTo', 'name email')
     .populate('assignedBy', 'name email');

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: { task: updatedTask }
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/tasks/:id
// @desc    Delete task
// @access  Private (Admin, Super Admin, or task assignee)
router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to delete this task
    if (req.user.role !== 'super_admin' && 
        req.user.role !== 'admin' && 
        task.assignedTo._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this task'
      });
    }

    await Task.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/tasks/stats
// @desc    Get task statistics
// @access  Private
router.get('/stats', protect, async (req, res) => {
  try {
    let filter = {};
    
    // Non-admin users can only see their own stats
    if (req.user.role !== 'super_admin' && req.user.role !== 'admin') {
      filter.assignedTo = req.user._id;
    }

    const [
      totalTasks,
      todoTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks
    ] = await Promise.all([
      Task.countDocuments(filter),
      Task.countDocuments({ ...filter, status: 'todo' }),
      Task.countDocuments({ ...filter, status: 'in_progress' }),
      Task.countDocuments({ ...filter, status: 'completed' }),
      Task.countDocuments({ 
        ...filter, 
        status: { $in: ['todo', 'in_progress'] },
        dueDate: { $lt: new Date() }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalTasks,
        todoTasks,
        inProgressTasks,
        completedTasks,
        overdueTasks,
        completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
      }
    });
  } catch (error) {
    console.error('Get task stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/tasks/my-stats
// @desc    Get current user's task statistics
// @access  Private
router.get('/my-stats', protect, async (req, res) => {
  try {
    console.log('Fetching stats for user:', req.user._id);
    const filter = { assignedTo: req.user._id };
    console.log('Filter:', filter);

    const [
      totalTasks,
      todoTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks
    ] = await Promise.all([
      Task.countDocuments(filter).catch(err => {
        console.error('Error counting total tasks:', err);
        throw err;
      }),
      Task.countDocuments({ ...filter, status: 'todo' }).catch(err => {
        console.error('Error counting todo tasks:', err);
        throw err;
      }),
      Task.countDocuments({ ...filter, status: 'in_progress' }).catch(err => {
        console.error('Error counting in progress tasks:', err);
        throw err;
      }),
      Task.countDocuments({ ...filter, status: 'completed' }).catch(err => {
        console.error('Error counting completed tasks:', err);
        throw err;
      }),
      Task.countDocuments({ 
        ...filter, 
        status: { $in: ['todo', 'in_progress'] },
        dueDate: { $lt: new Date() }
      }).catch(err => {
        console.error('Error counting overdue tasks:', err);
        throw err;
      })
    ]);

    console.log('Stats result:', {
      totalTasks,
      todoTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks
    });

    res.json({
      success: true,
      data: {
        assignedTasks: totalTasks,
        completedTasks,
        todoTasks,
        inProgressTasks,
        pendingTasks: todoTasks + inProgressTasks,
        upcomingEvents: 0 // Will be implemented when we add user event associations
      }
    });
  } catch (error) {
    console.error('Get my task stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/tasks/my-tasks
// @desc    Get current user's tasks
// @access  Private
router.get('/my-tasks', protect, async (req, res) => {
  try {
    console.log('My-tasks endpoint called for user:', req.user._id);
    
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { assignedTo: req.user._id };
    console.log('Filter for my-tasks:', filter);
    
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const tasks = await Task.find(filter)
      .populate('event', 'name startDate endDate')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Task.countDocuments(filter);
    console.log('Found tasks:', tasks.length, 'Total:', total);

    res.json({
      success: true,
      data: {
        tasks,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get my tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/tasks/team-stats
// @desc    Get team lead's team statistics
// @access  Private (Team Lead only)
router.get('/team-stats', protect, async (req, res) => {
  try {
    // Check if user is team lead
    if (req.user.role !== 'team_lead') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    // Get team members (volunteers assigned to this team lead's tasks)
    const teamMembers = await User.distinct('assignedTo', { 
      'assignedBy': req.user._id 
    });

    const [
      totalTasks,
      activeTasks,
      completedTasks
    ] = await Promise.all([
      Task.countDocuments({ assignedBy: req.user._id }),
      Task.countDocuments({ 
        assignedBy: req.user._id, 
        status: { $in: ['todo', 'in_progress'] }
      }),
      Task.countDocuments({ 
        assignedBy: req.user._id, 
        status: 'completed' 
      })
    ]);

    res.json({
      success: true,
      data: {
        teamMembers: teamMembers.length,
        activeTasks,
        completedTasks,
        upcomingEvents: 0
      }
    });
  } catch (error) {
    console.error('Get team stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/tasks/team-tasks
// @desc    Get team lead's team tasks
// @access  Private (Team Lead only)
router.get('/team-tasks', protect, async (req, res) => {
  try {
    // Check if user is team lead
    if (req.user.role !== 'team_lead') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { assignedBy: req.user._id };
    
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const tasks = await Task.find(filter)
      .populate('event', 'name startDate endDate')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Task.countDocuments(filter);

    res.json({
      success: true,
      data: {
        tasks,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get team tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/tasks/:id/comments
// @desc    Add comment to task
// @access  Private
router.post('/:id/comments', protect, [
  body('comment').trim().notEmpty().withMessage('Comment is required')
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

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if user has access to this task
    if (req.user.role !== 'super_admin' && 
        req.user.role !== 'admin' && 
        task.assignedTo._id.toString() !== req.user._id.toString() &&
        task.assignedBy._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to comment on this task'
      });
    }

    const newComment = {
      author: req.user._id,
      comment: req.body.comment,
      createdAt: new Date().toISOString()
    };

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      { 
        $push: { comments: newComment }
      },
      { new: true }
    ).populate('comments.author', 'name email');

    const addedComment = updatedTask.comments[updatedTask.comments.length - 1];

    res.json({
      success: true,
      message: 'Comment added successfully',
      data: { comment: addedComment }
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
