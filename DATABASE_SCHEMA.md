# Fraud Reporting System - Database Setup Guide

## 📊 Database Schema Overview

Your fraud reporting system uses MongoDB with Mongoose for data modeling. Here's the complete database structure:

## 🗄️ Collections and Schemas

### 1. **Users Collection**

```javascript
{
  _id: ObjectId,
  email: String (unique, indexed),
  password: String (hashed),
  firstName: String,
  lastName: String,
  phoneNumber: String,
  dateOfBirth: Date,
  gender: String,
  region: String (Ghana regions),
  city: String,
  occupation: String,
  role: String (user/admin/investigator),
  isActive: Boolean,
  emailVerified: Boolean,
  lastLogin: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 2. **Fraud Reports Collection**

```javascript
{
  _id: ObjectId,
  reportNumber: String (unique, auto-generated FR000001),
  reporterId: ObjectId (ref: User),
  reporterName: String,
  reporterEmail: String,
  reporterPhone: String,

  // Fraud Details
  fraudType: String (8 predefined types),
  title: String,
  description: String,
  incidentDate: Date,

  // Location
  region: String (Ghana regions),
  city: String,
  specificLocation: String,

  // Financial Impact
  amountLost: Number,
  currency: String (GHS default),

  // Evidence
  evidenceFiles: [FileObject],
  screenshots: [String],
  additionalEvidence: String,

  // Dynamic fraud-specific data
  fraudSpecificData: Mixed Object,

  // Investigation
  status: String (pending/investigating/verified/closed/rejected),
  priority: String (low/medium/high/critical),
  assignedTo: ObjectId (ref: User),
  investigationNotes: [NoteObject],

  // System tracking
  ipAddress: String,
  userAgent: String,
  reportDate: Date,
  verifiedAt: Date,
  closedAt: Date
}
```

### 3. **Safety Tips Collection**

```javascript
{
  _id: ObjectId,
  title: String,
  description: String,
  content: String (detailed tip),
  category: String (matches fraud types),
  icon: String (FontAwesome class),
  color: String (CSS color),

  // Engagement
  views: Number,
  likes: Number,
  shares: Number,

  // Publishing
  isActive: Boolean,
  priority: Number (1-10),
  createdBy: ObjectId (ref: User),
  publishedAt: Date
}
```

### 4. **Admin Activity Logs**

```javascript
{
  _id: ObjectId,
  adminId: ObjectId (ref: User),
  adminName: String,
  action: String (predefined actions),
  resourceType: String,
  resourceId: ObjectId,
  details: Mixed Object,
  ipAddress: String,
  userAgent: String,
  timestamp: Date
}
```

### 5. **Analytics Cache**

```javascript
{
  _id: ObjectId,
  type: String (daily/weekly/monthly/yearly),
  period: String (2024-07-20, 2024-W29, etc),
  data: Mixed Object (computed analytics),
  computedAt: Date,
  validUntil: Date (TTL index)
}
```

## 🚀 Quick Database Setup

### Prerequisites

- MongoDB installed locally OR MongoDB Atlas account
- Node.js environment variables configured

### Step 1: Install Dependencies

```bash
npm install mongoose bcryptjs
```

### Step 2: Environment Variables

Create `.env.local` file:

```env
MONGODB_URI=mongodb://localhost:27017/fraud-reporting
# OR for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/fraud-reporting
```

### Step 3: Initialize Database

```javascript
import dbHelpers from './src/lib/database.js';

// Initialize database with indexes and default data
await dbHelpers.initialize();
```

## 📊 Database Indexes (Auto-created)

### Performance Indexes:

- **Users**: `email`, `region`, `createdAt`
- **Reports**: `reportNumber`, `fraudType`, `region`, `status`, `reportDate`, `reporterId`
- **Tips**: `category`, `isActive + priority`, `createdAt`
- **Activities**: `timestamp`
- **Analytics**: `type + period`, `validUntil` (TTL)

## 🔐 Default Admin Account

When you initialize the database, it creates:

- **Email**: admin@safereport.gh
- **Password**: admin123
- **Role**: admin
- **Region**: Greater Accra

## 📈 Sample Data Relationships

### Report Flow:

```
User (Reporter) → FraudReport → AdminActivity (Investigation) → Analytics (Aggregation)
```

### Content Management:

```
Admin User → SafetyTip → Category (Fraud Type) → Public Display
```

## 🔍 Query Examples

### Get all reports by region:

```javascript
const reports = await FraudReport.find({ region: 'Greater Accra' })
  .populate('reporterId', 'firstName lastName')
  .sort({ reportDate: -1 });
```

### Get analytics for fraud types:

```javascript
const analytics = await FraudReport.aggregate([
  {
    $group: {
      _id: '$fraudType',
      count: { $sum: 1 },
      totalLoss: { $sum: '$amountLost' },
    },
  },
  { $sort: { count: -1 } },
]);
```

### Get recent admin activities:

```javascript
const activities = await AdminActivity.find()
  .populate('adminId', 'firstName lastName')
  .sort({ timestamp: -1 })
  .limit(50);
```

## ⚡ Performance Features

- **Connection Pooling**: Optimized for serverless environments
- **Indexed Queries**: All common queries are indexed
- **Analytics Caching**: Pre-computed analytics with TTL
- **Virtual Fields**: Computed fields like `fullName`, `daysSinceReport`
- **Validation**: Built-in schema validation for data integrity

## 🔄 Migration Notes

If you're migrating from your current dummy data setup:

1. Replace API calls in your components to use real database queries
2. Update your authentication to use the User model
3. Connect your admin dashboard to real FraudReport data
4. Enable real-time analytics computation

Your existing form fields and data structure are already perfectly aligned with this schema!

## 📞 Support

The schema includes all the fields from your existing forms:

- ✅ All fraud report fields (shared + dynamic)
- ✅ User registration fields
- ✅ Admin dashboard data
- ✅ Safety tips management
- ✅ Analytics and reporting
- ✅ Complete audit trail

Ready to connect your MongoDB database!
