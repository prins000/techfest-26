const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters']
  },
  role: {
    type: String,
    enum: ['super_admin', 'admin', 'faculty_coordinator', 'club_coordinator', 'team_lead', 'volunteer', 'campus_ambassador'],
    default: 'volunteer'
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required']
  },
  department: {
    type: String,
    required: [true, 'Department is required']
  },
  year: {
    type: String,
    enum: ['1st', '2nd', '3rd', '4th', 'Faculty'],
    required: [true, 'Year is required']
  },
  collegeId: {
    type: String,
    required: [true, 'College ID is required'],
    unique: true
  },
  profileImage: {
    type: String,
    default: ''
  },
  referralCode: {
    type: String,
    unique: true,
    sparse: true
  },
  referredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  referralCount: {
    type: Number,
    default: 0
  },
  assignedEvents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event'
  }],
  assignedTasks: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  permissions: {
    canCreateEvents: { type: Boolean, default: false },
    canDeleteEvents: { type: Boolean, default: false },
    canApproveRegistrations: { type: Boolean, default: false },
    canManageUsers: { type: Boolean, default: false },
    canViewReports: { type: Boolean, default: false },
    canManageTasks: { type: Boolean, default: false }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  resetPasswordToken: {
    type: String,
    select: false
  },
  resetPasswordExpires: {
    type: Date,
    select: false
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate referral code for campus ambassadors
userSchema.pre('save', function(next) {
  if (this.isModified('role') && this.role === 'campus_ambassador' && !this.referralCode) {
    this.referralCode = 'TF' + Math.random().toString(36).substr(2, 8).toUpperCase();
  }
  next();
});

// Set permissions based on role
userSchema.pre('save', function(next) {
  switch(this.role) {
    case 'super_admin':
      this.permissions = {
        canCreateEvents: true,
        canDeleteEvents: true,
        canApproveRegistrations: true,
        canManageUsers: true,
        canViewReports: true,
        canManageTasks: true
      };
      break;
    case 'admin':
      this.permissions = {
        canCreateEvents: true,
        canDeleteEvents: true,
        canApproveRegistrations: true,
        canManageUsers: false,
        canViewReports: true,
        canManageTasks: true
      };
      break;
    case 'faculty_coordinator':
      this.permissions = {
        canCreateEvents: false,
        canDeleteEvents: false,
        canApproveRegistrations: true,
        canManageUsers: false,
        canViewReports: true,
        canManageTasks: false
      };
      break;
    case 'club_coordinator':
      this.permissions = {
        canCreateEvents: true,
        canDeleteEvents: false,
        canApproveRegistrations: true,
        canManageUsers: false,
        canViewReports: true,
        canManageTasks: true
      };
      break;
    case 'team_lead':
      this.permissions = {
        canCreateEvents: false,
        canDeleteEvents: false,
        canApproveRegistrations: false,
        canManageUsers: false,
        canViewReports: false,
        canManageTasks: true
      };
      break;
    case 'volunteer':
      this.permissions = {
        canCreateEvents: false,
        canDeleteEvents: false,
        canApproveRegistrations: false,
        canManageUsers: false,
        canViewReports: false,
        canManageTasks: false
      };
      break;
    case 'campus_ambassador':
      this.permissions = {
        canCreateEvents: false,
        canDeleteEvents: false,
        canApproveRegistrations: false,
        canManageUsers: false,
        canViewReports: false,
        canManageTasks: false
      };
      break;
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
