const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Event name is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Event description is required']
  },
  category: {
    type: String,
    required: [true, 'Event category is required'],
    enum: ['technical', 'cultural', 'sports', 'workshop', 'seminar', 'competition', 'exhibition']
  },
  type: {
    type: String,
    enum: ['individual', 'team'],
    required: [true, 'Event type is required']
  },
  maxTeamSize: {
    type: Number,
    default: 1
  },
  minTeamSize: {
    type: Number,
    default: 1
  },
  maxParticipants: {
    type: Number,
    required: [true, 'Maximum participants limit is required']
  },
  currentParticipants: {
    type: Number,
    default: 0
  },
  registrationFee: {
    type: Number,
    default: 0
  },
  prizePool: {
    type: Number,
    default: 0
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  venue: {
    type: String,
    required: [true, 'Venue is required']
  },
  organizer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Event organizer is required']
  },
  facultyCoordinator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  clubCoordinator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  teamLeads: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  volunteers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  poster: {
    type: String,
    default: ''
  },
  images: [{
    type: String
  }],
  rules: [{
    type: String
  }],
  judgingCriteria: [{
    type: String
  }],
  schedule: [{
    day: Date,
    activities: [{
      time: String,
      activity: String,
      venue: String
    }]
  }],
  resources: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ['document', 'link', 'video', 'image']
    }
  }],
  sponsors: [{
    name: String,
    logo: String,
    tier: {
      type: String,
      enum: ['title', 'gold', 'silver', 'bronze', 'partner']
    }
  }],
  status: {
    type: String,
    enum: ['draft', 'published', 'ongoing', 'completed', 'cancelled'],
    default: 'draft'
  },
  registrationDeadline: {
    type: Date,
    required: [true, 'Registration deadline is required']
  },
  approvalRequired: {
    type: Boolean,
    default: true
  },
  tags: [{
    type: String
  }],
  visibility: {
    type: String,
    enum: ['public', 'college_only', 'department_only'],
    default: 'public'
  },
  requirements: {
    type: String
  },
  contactInfo: {
    email: String,
    phone: String,
    whatsapp: String
  }
}, {
  timestamps: true
});

// Index for searching events
eventSchema.index({ name: 'text', description: 'text', tags: 'text' });
eventSchema.index({ category: 1, status: 1 });
eventSchema.index({ startDate: 1 });

// Virtual for checking if registration is still open
eventSchema.virtual('isRegistrationOpen').get(function() {
  return new Date() < this.registrationDeadline && this.status === 'published';
});

// Virtual for checking if event is full
eventSchema.virtual('isFull').get(function() {
  return this.currentParticipants >= this.maxParticipants;
});

// Virtual for days remaining
eventSchema.virtual('daysRemaining').get(function() {
  const today = new Date();
  const diffTime = this.startDate - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

module.exports = mongoose.model('Event', eventSchema);
