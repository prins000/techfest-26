const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient is required']
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  title: {
    type: String,
    required: [true, 'Notification title is required']
  },
  message: {
    type: String,
    required: [true, 'Notification message is required']
  },
  type: {
    type: String,
    enum: ['info', 'success', 'warning', 'error', 'announcement', 'reminder', 'task_update', 'event_update', 'registration_update'],
    required: [true, 'Notification type is required']
  },
  category: {
    type: String,
    enum: ['system', 'event', 'task', 'registration', 'payment', 'announcement', 'reminder'],
    required: [true, 'Notification category is required']
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  actionRequired: {
    type: Boolean,
    default: false
  },
  actionUrl: {
    type: String
  },
  actionText: {
    type: String
  },
  relatedEntity: {
    type: String,
    enum: ['Event', 'Task', 'Registration', 'User']
  },
  relatedEntityId: {
    type: mongoose.Schema.Types.ObjectId
  },
  scheduledFor: {
    type: Date
  },
  sentVia: [{
    type: String,
    enum: ['in_app', 'email', 'sms', 'whatsapp', 'push']
  }],
  emailSent: {
    type: Boolean,
    default: false
  },
  smsSent: {
    type: Boolean,
    default: false
  },
  pushSent: {
    type: Boolean,
    default: false
  },
  deliveryStatus: {
    email: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed'],
      default: 'pending'
    },
    sms: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed'],
      default: 'pending'
    },
    push: {
      type: String,
      enum: ['pending', 'sent', 'delivered', 'failed'],
      default: 'pending'
    }
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  },
  expiresAt: {
    type: Date
  },
  batchId: {
    type: String
  }
}, {
  timestamps: true
});

// Index for searching notifications
notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ type: 1, priority: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ scheduledFor: 1 });

// Virtual for checking if notification is expired
notificationSchema.virtual('isExpired').get(function() {
  return this.expiresAt && new Date() > this.expiresAt;
});

// Pre-save middleware to set default sentVia
notificationSchema.pre('save', function(next) {
  if (!this.sentVia || this.sentVia.length === 0) {
    this.sentVia = ['in_app'];
  }
  next();
});

// Static method to mark notifications as read
notificationSchema.statics.markAsRead = async function(userId, notificationIds = null) {
  const query = { recipient: userId, isRead: false };
  if (notificationIds) {
    query._id = { $in: notificationIds };
  }
  
  return await this.updateMany(query, {
    isRead: true,
    readAt: new Date()
  });
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({ recipient: userId, isRead: false });
};

module.exports = mongoose.model('Notification', notificationSchema);
