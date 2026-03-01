const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Task description is required']
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Associated event is required']
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Assignee is required']
  },
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Assigner is required']
  },
  category: {
    type: String,
    enum: ['setup', 'coordination', 'management', 'technical', 'logistics', 'promotion', 'documentation', 'other'],
    default: 'other'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['todo', 'in_progress', 'completed', 'cancelled'],
    default: 'todo'
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  dueDate: {
    type: Date,
    required: [true, 'Due date is required']
  },
  estimatedHours: {
    type: Number,
    required: [true, 'Estimated hours is required'],
    min: 1
  },
  actualHours: {
    type: Number,
    default: 0
  },
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  subtasks: [{
    title: {
      type: String,
      required: [true, 'Subtask title is required']
    },
    description: {
      type: String,
      required: [true, 'Subtask description is required']
    },
    title: String,
    description: String,
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'completed'],
      default: 'todo'
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    dueDate: Date,
    completedAt: Date
  }],
  attachments: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ['document', 'image', 'video', 'other']
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  comments: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author is required']
    },
    comment: {
      type: String,
      required: [true, 'Comment is required']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  location: {
    type: String
  },
  resources: [{
    name: String,
    quantity: Number,
    allocated: Number,
    returned: Number
  }],
  budget: {
    allocated: Number,
    spent: Number,
    currency: {
      type: String,
      default: 'INR'
    }
  },
  checklist: [{
    item: String,
    completed: {
      type: Boolean,
      default: false
    },
    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    completedAt: Date
  }],
  tags: [{
    type: String
  }],
  visibility: {
    type: String,
    enum: ['public', 'team_only', 'private'],
    default: 'team_only'
  },
  reminderSent: {
    type: Boolean,
    default: false
  },
  overdueNotified: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for searching tasks
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ event: 1, dueDate: 1 });
taskSchema.index({ priority: 1, status: 1 });

// Virtual for checking if task is overdue
taskSchema.virtual('isOverdue').get(function() {
  return new Date() > this.dueDate && this.status !== 'completed';
});

// Virtual for days remaining
taskSchema.virtual('daysRemaining').get(function() {
  const today = new Date();
  const diffTime = this.dueDate - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for completion percentage based on subtasks
taskSchema.virtual('subtaskProgress').get(function() {
  if (this.subtasks.length === 0) return 0;
  const completed = this.subtasks.filter(subtask => subtask.status === 'completed').length;
  return Math.round((completed / this.subtasks.length) * 100);
});

// Pre-save middleware to update progress based on subtasks
taskSchema.pre('save', function(next) {
  if (this.subtasks.length > 0) {
    const completed = this.subtasks.filter(subtask => subtask.status === 'completed').length;
    this.progress = Math.round((completed / this.subtasks.length) * 100);
  }
  
  if (this.status === 'completed' && !this.completedAt) {
    this.completedAt = new Date();
  }
  
  next();
});

module.exports = mongoose.model('Task', taskSchema);
