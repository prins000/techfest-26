const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Event is required']
  },
  type: {
    type: String,
    enum: ['individual', 'team'],
    required: [true, 'Registration type is required']
  },
  teamName: {
    type: String,
    required: function() {
      return this.type === 'team';
    }
  },
  teamLeader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Team leader is required']
  },
  teamMembers: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    phone: {
      type: String,
      required: true
    },
    collegeId: {
      type: String,
      required: true
    },
    department: {
      type: String,
      required: true
    },
    year: {
      type: String,
      required: true
    }
  }],
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded', 'failed'],
    default: 'pending'
  },
  paymentId: {
    type: String
  },
  paymentAmount: {
    type: Number,
    default: 0
  },
  paymentMethod: {
    type: String,
    enum: ['online', 'offline', 'free']
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'waitlisted'],
    default: 'pending'
  },
  approvalDate: {
    type: Date
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectionReason: {
    type: String
  },
  specialRequirements: {
    type: String
  },
  emergencyContact: {
    name: String,
    phone: String,
    relation: String
  },
  documents: [{
    name: String,
    url: String,
    type: {
      type: String,
      enum: ['id_card', 'payment_receipt', 'consent_form', 'other']
    }
  }],
  referralCode: {
    type: String
  },
  waiverSigned: {
    type: Boolean,
    default: false
  },
  waiverSignedAt: {
    type: Date
  },
  checkInStatus: {
    type: String,
    enum: ['not_checked_in', 'checked_in', 'no_show'],
    default: 'not_checked_in'
  },
  checkInTime: {
    type: Date
  },
  checkedInBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  scores: {
    round1: { type: Number, default: 0 },
    round2: { type: Number, default: 0 },
    final: { type: Number, default: 0 },
    total: { type: Number, default: 0 }
  },
  ranking: {
    type: Number
  },
  prizeWon: {
    position: String,
    prize: String,
    amount: Number
  },
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comments: String,
    suggestions: String
  },
  notes: [{
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    note: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Index for searching registrations
registrationSchema.index({ event: 1, status: 1 });
registrationSchema.index({ teamLeader: 1 });
registrationSchema.index({ 'teamMembers.user': 1 });

// Virtual for total team size
registrationSchema.virtual('teamSize').get(function() {
  return this.teamMembers.length;
});

// Pre-save middleware to validate team size
registrationSchema.pre('save', function(next) {
  if (this.type === 'team' && this.teamMembers.length < 2) {
    return next(new Error('Team registration must have at least 2 members'));
  }
  next();
});

module.exports = mongoose.model('Registration', registrationSchema);
