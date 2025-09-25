// Local MongoDB Database Initialization Script
// This script will create the necessary collections and indexes for local MongoDB

import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

console.log('🚀 Initializing Local MongoDB Database...');
console.log('📍 MongoDB URI:', MONGODB_URI);
console.log('📍 Database Name:', MONGODB_DB);

async function initializeLocalDatabase() {
  let client;

  try {
    // Connect to MongoDB
    console.log('\n🔗 Connecting to MongoDB...');
    client = new MongoClient(MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 10000,
      connectTimeoutMS: 5000,
    });

    await client.connect();
    console.log('✅ Connected to MongoDB successfully');

    const db = client.db(MONGODB_DB);

    // Test the connection
    await db.admin().ping();
    console.log('✅ Database ping successful');

    // Create collections with proper schemas
    console.log('\n📊 Creating collections...');

    // 1. Reports Collection
    const reportsCollection = db.collection('reports');
    await reportsCollection.createIndex({ reportNumber: 1 }, { unique: true });
    await reportsCollection.createIndex({ userId: 1 });
    await reportsCollection.createIndex({ fraudType: 1 });
    await reportsCollection.createIndex({ status: 1 });
    await reportsCollection.createIndex({ createdAt: -1 });
    console.log('✅ Reports collection created with indexes');

    // 2. Users Collection
    const usersCollection = db.collection('users');
    await usersCollection.createIndex({ email: 1 }, { unique: true });
    await usersCollection.createIndex({ phone: 1 });
    console.log('✅ Users collection created with indexes');

    // 3. Admins Collection
    const adminsCollection = db.collection('admins');
    await adminsCollection.createIndex({ email: 1 }, { unique: true });
    await adminsCollection.createIndex({ role: 1 });
    console.log('✅ Admins collection created with indexes');

    // 4. Tips Collection
    const tipsCollection = db.collection('tips');
    await tipsCollection.createIndex({ category: 1 });
    await tipsCollection.createIndex({ isActive: 1 });
    console.log('✅ Tips collection created with indexes');

    // 5. Evidence Collection
    const evidenceCollection = db.collection('evidence');
    await evidenceCollection.createIndex({ reportId: 1 });
    await evidenceCollection.createIndex({ fileHash: 1 }, { unique: true });
    console.log('✅ Evidence collection created with indexes');

    // 6. Activities Collection (for admin activity logging)
    const activitiesCollection = db.collection('activities');
    await activitiesCollection.createIndex({ adminId: 1 });
    await activitiesCollection.createIndex({ timestamp: -1 });
    await activitiesCollection.createIndex({ action: 1 });
    console.log('✅ Activities collection created with indexes');

    // Create Super Admin User
    console.log('\n👤 Creating Super Admin user...');
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@safereport.gh';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123!';

    const existingAdmin = await adminsCollection.findOne({ email: adminEmail });

    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(adminPassword, 12);

      const superAdmin = {
        email: adminEmail,
        password: hashedPassword,
        role: 'superadmin',
        name: 'System Administrator',
        isActive: true,
        permissions: {
          manageUsers: true,
          manageReports: true,
          manageAdmins: true,
          viewAnalytics: true,
          manageTips: true,
          viewEvidence: true,
          exportData: true,
          systemSettings: true,
        },
        createdAt: new Date(),
        lastLogin: null,
      };

      await adminsCollection.insertOne(superAdmin);
      console.log('✅ Super Admin created successfully');
      console.log(`📧 Email: ${adminEmail}`);
      console.log(`🔑 Password: ${adminPassword}`);
    } else {
      console.log('⚠️ Super Admin already exists');
    }

    // Insert sample fraud prevention tips
    console.log('\n💡 Creating fraud prevention tips...');
    const sampleTips = [
      {
        title: 'Mobile Money Safety',
        content:
          'Never share your mobile money PIN with anyone, including customer service representatives.',
        category: 'mobile_money',
        fraudType: 'mobile_money',
        priority: 'high',
        isActive: true,
        tags: ['mobile money', 'PIN', 'security'],
        createdAt: new Date(),
      },
      {
        title: 'Online Shopping Protection',
        content:
          'Always verify the legitimacy of online stores before making payments. Check for secure payment methods.',
        category: 'online_shopping',
        fraudType: 'online_shopping',
        priority: 'medium',
        isActive: true,
        tags: ['online shopping', 'verification', 'payments'],
        createdAt: new Date(),
      },
      {
        title: 'Social Media Scam Warning',
        content:
          'Be cautious of investment opportunities shared on social media. Verify before investing.',
        category: 'social_media',
        fraudType: 'social_media',
        priority: 'high',
        isActive: true,
        tags: ['social media', 'investment', 'verification'],
        createdAt: new Date(),
      },
      {
        title: 'Job Scam Alert',
        content:
          'Legitimate employers will never ask for upfront fees for job opportunities.',
        category: 'job_scholarship',
        fraudType: 'job_scholarship',
        priority: 'high',
        isActive: true,
        tags: ['job', 'employment', 'fees'],
        createdAt: new Date(),
      },
      {
        title: 'Banking Security',
        content:
          'Always log out of your bank account and never use public computers for banking.',
        category: 'banking',
        fraudType: 'banking',
        priority: 'high',
        isActive: true,
        tags: ['banking', 'security', 'logout'],
        createdAt: new Date(),
      },
    ];

    const existingTips = await tipsCollection.countDocuments();
    if (existingTips === 0) {
      await tipsCollection.insertMany(sampleTips);
      console.log(`✅ Inserted ${sampleTips.length} fraud prevention tips`);
    } else {
      console.log('⚠️ Tips already exist in database');
    }

    // Database statistics
    console.log('\n📈 Database Statistics:');
    const stats = await db.stats();
    console.log(`Database: ${stats.db}`);
    console.log(`Collections: ${stats.collections}`);
    console.log(`Data Size: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`);

    // List all collections
    const collections = await db.listCollections().toArray();
    console.log('\n📋 Created Collections:');
    collections.forEach((collection) => {
      console.log(`  - ${collection.name}`);
    });

    console.log('\n🎉 Local MongoDB database initialized successfully!');
    console.log('🔗 Your application is now configured to use local MongoDB');
    console.log('\n📝 Next steps:');
    console.log('1. Start your application: npm run dev');
    console.log('2. Login to admin panel with the credentials above');
    console.log('3. Start testing the application with local database');
  } catch (error) {
    console.error('❌ Error initializing database:', error);

    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 Troubleshooting:');
      console.log('- Make sure MongoDB is running on your system');
      console.log('- Check if MongoDB service is started');
      console.log('- Verify the connection string in .env.local');
      console.log('\n🏃‍♂️ To start MongoDB:');
      console.log('Windows: Open Services and start "MongoDB Server"');
      console.log('Or run: net start MongoDB');
    }

    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('📦 Database connection closed');
    }
  }
}

// Run the initialization
initializeLocalDatabase();
