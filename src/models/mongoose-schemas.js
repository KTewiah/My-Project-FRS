// Admin Schema
const AdminSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false,
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  role: {
    type: String,
    enum: ['admin', 'superadmin'],
    default: 'admin',
  },
  permissions: {
    type: [String],
    default: [],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  passwordChangeRequired: {
    type: Boolean,
    default: false,
  },
  temporaryPassword: {
    type: Boolean,
    default: false,
  },
  lastLogin: Date,
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

AdminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

AdminSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const Admin = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);

// Investigator Schema
const InvestigatorSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false,
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  role: {
    type: String,
    enum: ['investigator'],
    default: 'investigator',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  lastLogin: Date,
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

InvestigatorSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

InvestigatorSchema.methods.comparePassword = async function (
  candidatePassword
) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const Investigator =
  mongoose.models.Investigator ||
  mongoose.model('Investigator', InvestigatorSchema);
// PasswordReset Schema for OTP-based password reset
const PasswordResetSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    index: true,
  },
  otp: {
    type: String,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: true,
  },
  verified: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// TTL index for auto-removal of expired OTPs
PasswordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const PasswordReset =
  mongoose.models.PasswordReset ||
  mongoose.model('PasswordReset', PasswordResetSchema);
// STUDY NOTE: Complete Mongoose schemas for the fraud reporting system
// This file contains all the MongoDB schemas with proper validation, indexing, and relationships

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// STUDY NOTE: User Schema with authentication and profile management
const UserSchema = new mongoose.Schema(
  {
    // Authentication fields
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // Don't include in queries by default
    },

    // Personal information
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      maxlength: [20, 'First name cannot exceed 20 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      maxlength: [20, 'Last name cannot exceed 20 characters'],
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [
        /^(\+233|0)[2-9][0-9]{8}$/,
        'Please enter a valid Ghana phone number',
      ],
    },

    // Optional profile fields
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
    },
    region: {
      type: String,
      enum: [
        'National',
        'Greater Accra',
        'Ashanti',
        'Western',
        'Western North',
        'Central',
        'Eastern',
        'Northern',
        'Upper East',
        'Upper West',
        'Volta',
        'Oti',
        'Brong Ahafo',
        'Ahafo',
        'Bono East',
        'North East',
        'Savannah',
      ],
    },
    city: String,
    occupation: String,

    // System fields
    role: {
      type: String,
      enum: ['user', 'investigator', 'admin', 'superadmin'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    lastLogin: Date,

    // Metadata
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// STUDY NOTE: Virtual for full name
UserSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// STUDY NOTE: Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();

  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// STUDY NOTE: Compare password method
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// STUDY NOTE: Indexes for performance
UserSchema.index({ region: 1 });
UserSchema.index({ createdAt: -1 });

// STUDY NOTE: Fraud Report Schema with comprehensive fraud tracking
const FraudReportSchema = new mongoose.Schema(
  {
    // Reporter information
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function () {
        return this.reporterEmail ? false : true;
      },
    },
    reporterName: {
      type: String,
      required: [true, 'Reporter name is required'],
      trim: true,
    },
    reporterEmail: {
      type: String,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    reporterPhone: {
      type: String,
      required: [true, 'Reporter phone is required'],
    },

    // Report identification
    reportNumber: {
      type: String,
      unique: true,
      required: true,
    },

    // Fraud details
    fraudType: {
      type: String,
      required: [true, 'Fraud type is required'],
      enum: [
        'Mobile Money Fraud',
        'Banking Fraud',
        'Online Shopping Scam',
        'Social Media Scam',
        'Job & Scholarship Scam',
        'Fake Investment / Ponzi Scheme',
        'Impersonation / Fake Profiles',
        'Lottery / Promo Scams',
      ],
    },
    title: {
      type: String,
      required: [true, 'Report title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    incidentDate: {
      type: Date,
      required: [true, 'Incident date is required'],
      validate: {
        validator: function (date) {
          return date <= new Date();
        },
        message: 'Incident date cannot be in the future',
      },
    },

    // Location information
    region: {
      type: String,
      required: [true, 'Region is required'],
      enum: [
        'Greater Accra',
        'Ashanti',
        'Western',
        'Western North',
        'Central',
        'Eastern',
        'Northern',
        'Upper East',
        'Upper West',
        'Volta',
        'Oti',
        'Brong Ahafo',
        'Ahafo',
        'Bono East',
        'North East',
        'Savannah',
      ],
    },
    city: String,
    specificLocation: String,

    // Financial details
    amountLost: {
      type: Number,
      min: [0, 'Amount cannot be negative'],
    },
    currency: {
      type: String,
      default: 'GHS',
      enum: ['GHS', 'USD', 'EUR', 'GBP'],
    },

    // Evidence
    evidenceFiles: [
      {
        filename: String,
        originalName: String,
        mimetype: String,
        size: Number,
        path: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    screenshots: [String], // URLs or file paths
    additionalEvidence: String,

    // Fraud-specific dynamic fields
    fraudSpecificData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Investigation status
    status: {
      type: String,
      enum: ['pending', 'investigating', 'verified', 'closed', 'rejected'],
      default: 'pending',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    // Investigation notes
    investigationNotes: [
      {
        note: String,
        addedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // System tracking
    ipAddress: String,
    userAgent: String,

    // Timestamps
    reportDate: {
      type: Date,
      default: Date.now,
    },
    verifiedAt: Date,
    closedAt: Date,

    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// STUDY NOTE: Generate unique report number before saving
FraudReportSchema.pre('save', async function (next) {
  if (!this.reportNumber) {
    const count = await mongoose.model('FraudReport').countDocuments();
    this.reportNumber = `FR${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

// STUDY NOTE: Virtual for days since report
FraudReportSchema.virtual('daysSinceReport').get(function () {
  return Math.floor((new Date() - this.reportDate) / (1000 * 60 * 60 * 24));
});

// STUDY NOTE: Indexes for efficient querying
FraudReportSchema.index({ fraudType: 1 });
FraudReportSchema.index({ region: 1 });
FraudReportSchema.index({ status: 1 });
FraudReportSchema.index({ reportDate: -1 });
FraudReportSchema.index({ reporterId: 1 });
FraudReportSchema.index({ assignedTo: 1 });

// STUDY NOTE: Safety Tips Schema
const SafetyTipSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
      minlength: [50, 'Content must be at least 50 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Mobile Money Fraud',
        'Banking Fraud',
        'Online Shopping Scam',
        'Social Media Scam',
        'Job & Scholarship Scam',
        'Fake Investment / Ponzi Scheme',
        'Impersonation / Fake Profiles',
        'Lottery / Promo Scams',
        'General Safety',
      ],
    },
    icon: {
      type: String,
      default: 'fas fa-shield-alt',
    },
    color: {
      type: String,
      default: '#007bff',
    },

    // Engagement metrics
    views: {
      type: Number,
      default: 0,
    },
    likes: {
      type: Number,
      default: 0,
    },
    shares: {
      type: Number,
      default: 0,
    },

    // Publishing status
    isActive: {
      type: Boolean,
      default: true,
    },
    priority: {
      type: Number,
      default: 1,
      min: 1,
      max: 10,
    },

    // Admin fields
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    publishedAt: Date,

    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// STUDY NOTE: Indexes for tips
SafetyTipSchema.index({ category: 1 });
SafetyTipSchema.index({ isActive: 1, priority: -1 });
SafetyTipSchema.index({ createdAt: -1 });

// STUDY NOTE: Admin Activity Log Schema
const AdminActivitySchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  adminName: {
    type: String,
    required: true,
  },
  action: {
    type: String,
    required: true,
    enum: [
      'login',
      'logout',
      'report_viewed',
      'report_verified',
      'report_rejected',
      'report_assigned',
      'tip_created',
      'tip_published',
      'tip_deleted',
      'user_created',
      'user_deactivated',
      'analytics_viewed',
      'system_config_changed',
    ],
  },
  resourceType: {
    type: String,
    enum: ['report', 'tip', 'user', 'system', 'analytics'],
  },
  resourceId: mongoose.Schema.Types.ObjectId,
  details: mongoose.Schema.Types.Mixed,

  // System tracking
  ipAddress: String,
  userAgent: String,

  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// STUDY NOTE: Analytics Cache Schema for performance
const AnalyticsSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['daily', 'weekly', 'monthly', 'yearly', 'custom'],
  },
  period: {
    type: String,
    required: true,
    index: true,
  },
  data: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  computedAt: {
    type: Date,
    default: Date.now,
  },
  validUntil: {
    type: Date,
    required: true,
  },
});

// STUDY NOTE: TTL index for auto-cleanup of expired analytics
AnalyticsSchema.index({ validUntil: 1 }, { expireAfterSeconds: 0 });

// STUDY NOTE: Compound indexes for analytics
AnalyticsSchema.index({ type: 1, period: 1 });

// STUDY NOTE: Create and export models
const User = mongoose.models.User || mongoose.model('User', UserSchema);
const FraudReport =
  mongoose.models.FraudReport ||
  mongoose.model('FraudReport', FraudReportSchema, 'fraud_reports'); // Explicitly specify collection name
const SafetyTip =
  mongoose.models.SafetyTip || mongoose.model('SafetyTip', SafetyTipSchema);
const AdminActivity =
  mongoose.models.AdminActivity ||
  mongoose.model('AdminActivity', AdminActivitySchema);
const Analytics =
  mongoose.models.Analytics || mongoose.model('Analytics', AnalyticsSchema);

export {
  User,
  FraudReport,
  SafetyTip,
  AdminActivity,
  Analytics,
  PasswordReset,
  Admin,
  Investigator,
  UserSchema,
  FraudReportSchema,
  SafetyTipSchema,
  AdminActivitySchema,
  AnalyticsSchema,
  PasswordResetSchema,
  AdminSchema,
  InvestigatorSchema,
};

export default {
  User,
  FraudReport,
  SafetyTip,
  AdminActivity,
  Analytics,
  PasswordReset,
  Admin,
  Investigator,
};
