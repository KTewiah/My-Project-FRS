// STUDY NOTE: Database connection and initialization for MongoDB
// This file handles connecting to MongoDB and setting up the database

import mongoose from 'mongoose';
import {
  User,
  FraudReport,
  SafetyTip,
  AdminActivity,
  Analytics,
} from '../models/mongoose-schemas.js';

// STUDY NOTE: Cached connection to prevent multiple connections in serverless environments
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

// STUDY NOTE: Connect to MongoDB with optimization for production
async function connectToDatabase() {
  // Get MongoDB URI (read at runtime to ensure env vars are loaded)
  const MONGODB_URI =
    process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud-reporting';
  console.log('🔗 Connecting to MongoDB with URI:', MONGODB_URI);

  // Clear any existing connections to ensure fresh start
  if (cached.conn) {
    console.log('🧹 Clearing existing database connection...');
    await cached.conn.disconnect();
    cached.conn = null;
    cached.promise = null;
  }

  if (cached.conn) {
    console.log('♻️  Using cached database connection');
    return cached.conn;
  }

  if (!cached.promise) {
    const options = {
      bufferCommands: false,
      // Connection pool settings
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      // Additional settings for production
      heartbeatFrequencyMS: 10000,
      maxIdleTimeMS: 30000,
    };

    cached.promise = mongoose.connect(MONGODB_URI, options).then((mongoose) => {
      console.log('✅ Connected to MongoDB successfully');
      return mongoose;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error('❌ MongoDB connection error:', e);
    throw e;
  }

  return cached.conn;
}

// STUDY NOTE: Initialize database with indexes and default data
async function initializeDatabase() {
  try {
    await connectToDatabase();

    // STUDY NOTE: Create indexes for better performance (skip if they already exist)
    console.log('📊 Creating database indexes...');

    try {
      await Promise.allSettled([
        User.createIndexes(),
        FraudReport.createIndexes(),
        SafetyTip.createIndexes(),
        AdminActivity.createIndexes(),
        Analytics.createIndexes(),
      ]);
      console.log('✅ Database indexes created/verified successfully');
    } catch (indexError) {
      console.log(
        '⚠️  Some indexes already exist - continuing with initialization'
      );
    }

    // STUDY NOTE: Create default admin user if none exists
    const adminExists = await User.findOne({ role: 'admin' });

    if (!adminExists) {
      console.log('👤 Creating default admin user...');

      const defaultAdmin = new User({
        email: 'admin@safereport.gh',
        password: 'admin123',
        firstName: 'System',
        lastName: 'Administrator',
        phoneNumber: '+233241234567',
        role: 'admin',
        emailVerified: true,
        region: 'Greater Accra',
      });

      await defaultAdmin.save();
      console.log('✅ Default admin user created successfully');
    }

    // STUDY NOTE: Create default safety tips if none exist
    const tipsCount = await SafetyTip.countDocuments();

    if (tipsCount === 0) {
      console.log('💡 Creating default safety tips...');

      const defaultTips = [
        {
          title: 'Verify Mobile Money Transactions',
          description:
            'Always verify mobile money requests before sending money.',
          content: `Before sending mobile money:
• Verify the recipient's identity through a phone call
• Double-check the mobile money number
• Be suspicious of urgent money requests
• Never share your mobile money PIN with anyone
• Keep transaction receipts for your records`,
          category: 'Mobile Money Fraud',
          icon: 'fas fa-mobile-alt',
          color: '#dc3545',
          createdBy: (await User.findOne({ role: 'admin' }))._id,
          publishedAt: new Date(),
          priority: 10,
        },
        {
          title: 'Online Shopping Safety',
          description:
            'Protect yourself when shopping online from social media.',
          content: `When shopping online:
• Research the seller's reputation and reviews
• Use secure payment methods
• Avoid deals that seem too good to be true
• Verify the seller's contact information
• Keep screenshots of product descriptions and conversations`,
          category: 'Online Shopping Scam',
          icon: 'fas fa-shopping-cart',
          color: '#fd7e14',
          createdBy: (await User.findOne({ role: 'admin' }))._id,
          publishedAt: new Date(),
          priority: 9,
        },
        {
          title: 'Banking Security Best Practices',
          description: 'Keep your banking information secure and safe.',
          content: `Banking security tips:
• Never share your banking passwords or PINs
• Use official bank apps and websites only
• Enable SMS alerts for all transactions
• Monitor your account statements regularly
• Report suspicious activities immediately`,
          category: 'Banking Fraud',
          icon: 'fas fa-university',
          color: '#198754',
          createdBy: (await User.findOne({ role: 'admin' }))._id,
          publishedAt: new Date(),
          priority: 8,
        },
        {
          title: 'Job Scam Red Flags',
          description: 'Identify and avoid fraudulent job opportunities.',
          content: `Watch out for job scams:
• Be wary of jobs requiring upfront payments
• Verify company information independently
• Be suspicious of guaranteed high salaries
• Never send money for job applications
• Research the company's reputation online`,
          category: 'Job & Scholarship Scam',
          icon: 'fas fa-briefcase',
          color: '#6f42c1',
          createdBy: (await User.findOne({ role: 'admin' }))._id,
          publishedAt: new Date(),
          priority: 7,
        },
        {
          title: 'Investment Fraud Prevention',
          description: 'Avoid fake investment schemes and Ponzi scams.',
          content: `Investment safety guidelines:
• Research investment opportunities thoroughly
• Be skeptical of guaranteed high returns
• Verify the credentials of financial advisors
• Don't invest money you can't afford to lose
• Get investment advice from licensed professionals`,
          category: 'Fake Investment / Ponzi Scheme',
          icon: 'fas fa-chart-line',
          color: '#ffc107',
          createdBy: (await User.findOne({ role: 'admin' }))._id,
          publishedAt: new Date(),
          priority: 6,
        },
      ];

      await SafetyTip.insertMany(defaultTips);
      console.log('✅ Default safety tips created successfully');
    }

    console.log('🎉 Database initialization completed successfully');
  } catch (error) {
    console.error('❌ Database initialization error:', error);
    throw error;
  }
}

// STUDY NOTE: Database helper functions
const dbHelpers = {
  // Connect to database
  connect: connectToDatabase,

  // Initialize database with default data
  initialize: initializeDatabase,

  // Get connection status
  isConnected: () => mongoose.connection.readyState === 1,

  // Close database connection
  disconnect: async () => {
    if (cached.conn) {
      await cached.conn.disconnect();
      cached.conn = null;
      cached.promise = null;
      console.log('🔌 Disconnected from MongoDB');
    }
  },

  // Get database statistics
  getStats: async () => {
    await connectToDatabase();

    const stats = await Promise.all([
      User.countDocuments(),
      FraudReport.countDocuments(),
      SafetyTip.countDocuments(),
      AdminActivity.countDocuments(),
    ]);

    return {
      users: stats[0],
      reports: stats[1],
      tips: stats[2],
      activities: stats[3],
      connected: mongoose.connection.readyState === 1,
      database: mongoose.connection.db?.databaseName || 'Not connected',
    };
  },
};

export default dbHelpers;
export { connectToDatabase, initializeDatabase };
