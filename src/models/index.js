// STUDY NOTE: Data models and validation schemas for the fraud reporting system
// These define the structure of our database documents

import { ObjectId } from 'mongodb';

// STUDY NOTE: User model structure
export const UserModel = {
  // Required fields
  email: String,
  password: String, // Will be hashed
  firstName: String,
  lastName: String,
  phoneNumber: String,

  // Optional fields
  dateOfBirth: Date,
  gender: String, // 'male', 'female', 'other'
  region: String,
  city: String,
  occupation: String,

  // System fields
  role: String, // 'user', 'admin'
  isActive: Boolean,
  emailVerified: Boolean,
  createdAt: Date,
  updatedAt: Date,
  lastLogin: Date,
};

// STUDY NOTE: Fraud Report model structure
export const FraudReportModel = {
  // Reporter information
  reporterId: ObjectId, // Reference to User
  reporterName: String,
  reporterEmail: String,
  reporterPhone: String,

  // Report details
  fraudType: String, // Mobile Money Fraud, Online Shopping Scam, etc.
  title: String,
  description: String,
  incidentDate: Date,
  reportDate: Date,

  // Location information
  region: String,
  city: String,
  location: String,

  // Financial details
  amountLost: Number,
  currency: String, // GHS, USD, etc.

  // Evidence
  evidenceFiles: Array, // File paths/URLs
  screenshots: Array,
  additionalEvidence: String,

  // Fraud-specific fields (dynamic based on fraud type)
  fraudSpecificData: Object, // JSON object with type-specific fields

  // Investigation details
  status: String, // 'pending', 'investigating', 'verified', 'closed', 'rejected'
  priority: String, // 'low', 'medium', 'high', 'critical'
  assignedTo: ObjectId, // Reference to admin/investigator
  investigationNotes: Array,

  // System fields
  ipAddress: String,
  userAgent: String,
  createdAt: Date,
  updatedAt: Date,
  verifiedAt: Date,
  closedAt: Date,
};

// STUDY NOTE: Safety Tips model structure
export const SafetyTipModel = {
  title: String,
  description: String,
  category: String, // Same as fraud types
  content: String, // Detailed tip content
  icon: String, // FontAwesome icon class
  color: String, // CSS color class

  // Metadata
  isActive: Boolean,
  priority: Number, // For ordering
  views: Number,
  likes: Number,

  // Admin fields
  createdBy: ObjectId, // Reference to admin user
  createdAt: Date,
  updatedAt: Date,
  publishedAt: Date,
};

// STUDY NOTE: Admin Activity Log model
export const AdminActivityModel = {
  adminId: ObjectId,
  adminName: String,
  action: String, // 'login', 'report_verified', 'tip_published', etc.
  resourceType: String, // 'report', 'tip', 'user', etc.
  resourceId: ObjectId,
  details: Object, // Additional action details
  ipAddress: String,
  userAgent: String,
  timestamp: Date,
};

// STUDY NOTE: System Analytics model for caching computed statistics
export const AnalyticsModel = {
  type: String, // 'daily', 'weekly', 'monthly', 'yearly'
  period: String, // '2024-07-18', '2024-W29', '2024-07', '2024'
  data: Object, // Computed analytics data
  computedAt: Date,
  validUntil: Date, // When this cache expires
};

// STUDY NOTE: Validation helper functions
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePhoneNumber = (phone) => {
  // Ghana phone number validation (example)
  const phoneRegex = /^(\+233|0)[2-9][0-9]{8}$/;
  return phoneRegex.test(phone);
};

export const validatePassword = (password) => {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
};

// STUDY NOTE: Fraud type categories and their specific fields
export const FRAUD_TYPES = {
  'Mobile Money Fraud': {
    fields: [
      'mobileMoneyProvider',
      'transactionId',
      'recipientNumber',
      'referenceNumber',
    ],
    icon: 'fas fa-mobile-alt',
    color: '#dc3545',
  },
  'Online Shopping Scam': {
    fields: ['website', 'productOrdered', 'paymentMethod', 'orderNumber'],
    icon: 'fas fa-shopping-cart',
    color: '#fd7e14',
  },
  'Fake Investment': {
    fields: [
      'investmentPlatform',
      'investmentType',
      'promisedReturns',
      'investmentAmount',
    ],
    icon: 'fas fa-chart-line',
    color: '#ffc107',
  },
  'Banking Fraud': {
    fields: [
      'bankName',
      'accountNumber',
      'transactionType',
      'transactionReference',
    ],
    icon: 'fas fa-university',
    color: '#198754',
  },
  'Identity Theft': {
    fields: [
      'documentsStolen',
      'accountsAffected',
      'discoveryMethod',
      'identityUsage',
    ],
    icon: 'fas fa-user-secret',
    color: '#0d6efd',
  },
  'Romance Scam': {
    fields: [
      'platform',
      'scammerProfile',
      'relationshipDuration',
      'communicationMethod',
    ],
    icon: 'fas fa-heart',
    color: '#e83e8c',
  },
  'Job Scam': {
    fields: ['jobTitle', 'companyName', 'platform', 'feeRequested'],
    icon: 'fas fa-briefcase',
    color: '#6f42c1',
  },
  'Social Media Scam': {
    fields: ['platform', 'scammerHandle', 'amount'],
    icon: 'fas fa-share-alt',
    color: '#17a2b8',
  },
  'Job & Scholarship Scam': {
    fields: ['jobTitleOrOffer', 'platform', 'applicationFeePaid', 'amount'],
    icon: 'fas fa-graduation-cap',
    color: '#6610f2',
  },
  'Fake Investment / Ponzi Scheme': {
    fields: ['platformName', 'promisedReturn', 'investmentAmount'],
    icon: 'fas fa-coins',
    color: '#fd7e14',
  },
  'Impersonation / Fake Profiles': {
    fields: ['whoWasImpersonated', 'platform'],
    icon: 'fas fa-mask',
    color: '#dc3545',
  },
  'Lottery / Promo Scams': {
    fields: ['claimedPrize', 'platformUsed'],
    icon: 'fas fa-gift',
    color: '#20c997',
  },
  'Business Email Compromise': {
    fields: ['businessName', 'scamEmailUsed', 'expectedTransaction'],
    icon: 'fas fa-envelope-open-text',
    color: '#6c757d',
  },
  'Romance / Dating Scam': {
    fields: ['platformUsed', 'durationOfRelationship', 'amountLost'],
    icon: 'fas fa-heart-broken',
    color: '#e83e8c',
  },
  'Advance Fee Fraud': {
    fields: ['scammerPromise', 'amountPaid'],
    icon: 'fas fa-hand-holding-usd',
    color: '#28a745',
  },
  'Fake NGO / Fundraising': {
    fields: ['organizationName', 'platformUsed', 'amountDonated'],
    icon: 'fas fa-hands-helping',
    color: '#17a2b8',
  },
  'Real Estate / Land Fraud': {
    fields: ['propertyLocation', 'agentName', 'paymentMade'],
    icon: 'fas fa-home',
    color: '#795548',
  },
  'Online Loan Scams': {
    fields: ['loanAppOrWebsite', 'amountBorrowed', 'harassmentExperienced'],
    icon: 'fas fa-money-check-alt',
    color: '#ff5722',
  },
  Other: {
    fields: ['customCategory', 'extraDetails'],
    icon: 'fas fa-question-circle',
    color: '#6c757d',
  },
};

// STUDY NOTE: Ghana regions for validation
export const GHANA_REGIONS = [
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
];

// STUDY NOTE: Report status options
export const REPORT_STATUSES = [
  'pending',
  'investigating',
  'verified',
  'closed',
  'rejected',
];

// STUDY NOTE: User roles
export const USER_ROLES = ['user', 'admin', 'investigator'];

export default {
  UserModel,
  FraudReportModel,
  SafetyTipModel,
  AdminActivityModel,
  AnalyticsModel,
  FRAUD_TYPES,
  GHANA_REGIONS,
  REPORT_STATUSES,
  USER_ROLES,
  validateEmail,
  validatePhoneNumber,
  validatePassword,
};
