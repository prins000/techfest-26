const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Event = require('../models/Event');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
// const emailService = require('../services/emailService');

const router = express.Router();

// @route   GET /api/tasks
// @desc    Get all tasks (with filtering)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter
    let filter = {};
    
    // Role-based filtering
    if (req.user.role === 'volunteer') {
      filter.assignedTo = req.user._id;
    } else if (req.user.role === 'team_lead') {
      filter.assignedTo = { $in: [req.user._id, ...await getTeamMemberIds(req.user._id)] };
    } else if (req.user.role === 'club_coordinator' || req.user.role === 'faculty_coordinator') {
      // Get events they are coordinating
      const events = await Event.find({
        $or: [
          { clubCoordinator: req.user._id },
          { facultyCoordinator: req.user._id }
        ]
      }).select('_id');
      filter.event = { $in: events.map(e => e._id) };
    }

    // Additional filters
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
      .sort({ dueDate: 1, priority: -1 })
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
      message: 'Failed to retrieve tasks. Please try again later.'
    });
  }
});

// Helper function to get team member IDs
async function getTeamMemberIds(teamLeadId) {
  try {
    const events = await Event.find({ teamLeads: teamLeadId }).select('volunteers');
    const volunteerIds = events.reduce((acc, event) => {
      return [...acc, ...event.volunteers];
    }, []);
    return [...new Set(volunteerIds)];
  } catch (error) {
    return [];
  }
}

// @route   GET /api/tasks/:id
// @desc    Get task by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('event', 'name startDate endDate venue')
      .populate('assignedTo', 'name email phone')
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
  body('category').isIn(['setup', 'coordination', 'management', 'technical', 'logistics', 'promotion', 'documentation', 'other']).withMessage('Invalid category'),
  body('priority').isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  body('startDate').isISO8601().withMessage('Invalid start date'),
  body('dueDate').isISO8601().withMessage('Invalid due date'),
  body('estimatedHours').isInt({ min: 1 }).withMessage('Estimated hours must be at least 1')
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

    const { event, assignedTo } = req.body;

    // Check if event exists
    const eventDoc = await Event.findById(event);
    if (!eventDoc) {
      return res.status(404).json({
        success: false,
        message: 'Event not found. Please select a valid event.'
      });
    }

    // Check if user has permission to create task for this event
    const hasPermission = 
      req.user.role === 'super_admin' ||
      req.user.role === 'admin' ||
      (req.user.role === 'club_coordinator' && eventDoc.clubCoordinator.toString() === req.user._id.toString()) ||
      (req.user.role === 'team_lead' && eventDoc.teamLeads.includes(req.user._id));

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to create tasks for this event.'
      });
    }

    // Check if assignee exists and is appropriate role
    const assignee = await User.findById(assignedTo);
    if (!assignee) {
      return res.status(404).json({
        success: false,
        message: 'Assignee not found. Please select a valid user.'
      });
    }

    if (!['volunteer', 'team_lead', 'club_coordinator', 'faculty_coordinator'].includes(assignee.role)) {
      return res.status(400).json({
        success: false,
        message: 'Tasks can only be assigned to volunteers, team leads, or coordinators.'
      });
    }

    const taskData = {
      ...req.body,
      assignedBy: req.user._id
    };

    const task = new Task(taskData);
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

    // Send email notification to assignee
    // await emailService.sendTaskAssignedEmail(
    //   assignee.email,
    //   assignee.name,
    //   task.title,
    //   eventDoc.name,
    //   task.dueDate
    // );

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
    
    // Handle specific errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      return res.status(400).json({
        success: false,
        message: `A task with this ${field} already exists. Please use a different ${field}.`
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
      message: 'Failed to create task. Please try again later.'
    });
  }
});

// @route   PUT /api/tasks/:id
// @desc    Update task
// @access  Private (with task access)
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

    // Check if user can update this field
    const { status, progress } = req.body;
    
    // Only assigned user can update status and progress
    if ((status || progress !== undefined) && task.assignedTo.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only assigned user can update task status'
      });
    }

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('event', 'name')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    // Create notification if status changed
    if (status && status !== task.status) {
      await Notification.create({
        recipient: task.assignedBy,
        title: 'Task Status Updated',
        message: `Task "${task.title}" status changed to ${status}`,
        type: 'info',
        category: 'task',
        relatedEntity: 'Task',
        relatedEntityId: task._id
      });
    }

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
// @access  Private (Admin, Super Admin, or task creator)
router.delete('/:id', protect, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check permissions
    const hasPermission = 
      req.user.role === 'super_admin' ||
      req.user.role === 'admin' ||
      task.assignedBy.toString() === req.user._id.toString();

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this task'
      });
    }

    // Cannot delete completed tasks
    if (task.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete completed tasks'
      });
    }

    await Task.findByIdAndDelete(req.params.id);

    // Remove task from user's assigned tasks
    await User.findByIdAndUpdate(task.assignedTo, {
      $pull: { assignedTasks: req.params.id }
    });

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

// @route   POST /api/tasks/:id/comments
// @desc    Add comment to task
// @access  Private (with task access)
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

    const comment = {
      author: req.user._id,
      comment: req.body.comment,
      timestamp: new Date()
    };

    task.comments.push(comment);
    await task.save();

    // Create notification for other party
    const notifyUser = task.assignedTo.toString() === req.user._id.toString() 
      ? task.assignedBy 
      : task.assignedTo;

    if (notifyUser && notifyUser.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: notifyUser,
        title: 'New Comment on Task',
        message: `${req.user.name} commented on task: ${task.title}`,
        type: 'info',
        category: 'task',
        relatedEntity: 'Task',
        relatedEntityId: task._id
      });
    }

    const updatedTask = await Task.findById(task._id)
      .populate('comments.author', 'name email');

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: { 
        comment: updatedTask.comments[updatedTask.comments.length - 1]
      }
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/tasks/my-tasks
// @desc    Get tasks assigned to current user
// @access  Private
router.get('/my-tasks', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    
    const tasks = await Task.find({ assignedTo: req.user._id })
      .populate('event', 'name startDate')
      .sort({ dueDate: 1, priority: -1 })
      .limit(limit);

    res.json({
      success: true,
      data: { tasks }
    });
  } catch (error) {
    console.error('Get my tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/tasks/team-tasks
// @desc    Get tasks for team (Team Lead only)
// @access  Private (Team Lead)
router.get('/team-tasks', protect, authorize('team_lead'), async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    
    // Get team member IDs
    const teamMemberIds = await getTeamMemberIds(req.user._id);
    const allMemberIds = [req.user._id, ...teamMemberIds];
    
    const tasks = await Task.find({ assignedTo: { $in: allMemberIds } })
      .populate('assignedTo', 'name email')
      .populate('event', 'name')
      .sort({ dueDate: 1, priority: -1 })
      .limit(limit);

    res.json({
      success: true,
      data: { tasks }
    });
  } catch (error) {
    console.error('Get team tasks error:', error);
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
    let matchStage = {};
    
    // Role-based filtering
    if (req.user.role === 'volunteer') {
      matchStage.assignedTo = req.user._id;
    } else if (req.user.role === 'team_lead') {
      const teamMemberIds = await getTeamMemberIds(req.user._id);
      matchStage.assignedTo = { $in: [req.user._id, ...teamMemberIds] };
    }

    const stats = await Task.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalTasks: { $sum: 1 },
          todoTasks: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          completedTasks: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          overdueTasks: {
            $sum: {
              $cond: [
                { $and: [{ $lt: ['$dueDate', new Date()] }, { $ne: ['$status', 'completed'] }] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    const priorityStats = await Task.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        totalTasks: stats[0]?.totalTasks || 0,
        todoTasks: stats[0]?.todoTasks || 0,
        inProgressTasks: stats[0]?.inProgressTasks || 0,
        completedTasks: stats[0]?.completedTasks || 0,
        overdueTasks: stats[0]?.overdueTasks || 0,
        priorityStats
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

module.exports = router;
