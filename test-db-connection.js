#!/usr/bin/env node

/**
 * MongoDB Connection Test Script
 *
 * This script tests the MongoDB Atlas connection to help diagnose connectivity issues
 */

import {
  connectToDatabase,
  closeDatabaseConnection,
} from './src/lib/mongodb.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function testDatabaseConnection() {
  console.log('🔍 Testing MongoDB Atlas connection...\n');

  try {
    console.log('📋 Configuration:');
    console.log(
      '- Database URI:',
      process.env.MONGODB_URI ? 'Set ✅' : 'Missing ❌'
    );
    console.log(
      '- Database Name:',
      process.env.MONGODB_DB || 'fraud_reporting'
    );
    console.log('- Node Environment:', process.env.NODE_ENV || 'development');
    console.log('');

    console.log('🚀 Attempting to connect to MongoDB Atlas...');
    const startTime = Date.now();

    const { client, db } = await connectToDatabase();
    const connectionTime = Date.now() - startTime;

    console.log(`✅ Connection successful! (${connectionTime}ms)`);
    console.log('');

    // Test database operations
    console.log('🧪 Testing database operations...');

    // List collections
    const collections = await db.listCollections().toArray();
    console.log(`📊 Found ${collections.length} collections:`);
    collections.forEach((col) => {
      console.log(`   - ${col.name}`);
    });
    console.log('');

    // Test ping
    const pingResult = await db.admin().ping();
    console.log(
      '🏓 Database ping:',
      pingResult.ok === 1 ? 'Success ✅' : 'Failed ❌'
    );

    // Get database stats
    const stats = await db.stats();
    console.log('📈 Database statistics:');
    console.log(`   - Collections: ${stats.collections}`);
    console.log(`   - Objects: ${stats.objects}`);
    console.log(
      `   - Data Size: ${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`
    );
    console.log('');

    // Test a simple query
    const usersCollection = db.collection('users');
    const userCount = await usersCollection.countDocuments();
    console.log(`👥 Users in database: ${userCount}`);

    const reportsCollection = db.collection('fraud_reports');
    const reportCount = await reportsCollection.countDocuments();
    console.log(`📋 Reports in database: ${reportCount}`);
    console.log('');

    console.log(
      '🎉 All tests passed! Database connection is working properly.'
    );
  } catch (error) {
    console.error('❌ Database connection test failed:');
    console.error('');
    console.error('Error Details:');
    console.error(`- Type: ${error.name}`);
    console.error(`- Message: ${error.message}`);
    console.error('');

    // Provide troubleshooting suggestions
    console.log('🔧 Troubleshooting suggestions:');

    if (error.name === 'MongoServerSelectionError') {
      console.log('- Check your internet connection');
      console.log('- Verify MongoDB Atlas cluster is running');
      console.log(
        '- Check IP whitelist in MongoDB Atlas (add 0.0.0.0/0 for testing)'
      );
      console.log('- Verify your MongoDB URI is correct');
    } else if (error.name === 'MongoAuthenticationError') {
      console.log('- Check your MongoDB username and password');
      console.log('- Verify database user has proper permissions');
    } else {
      console.log('- Check your MongoDB URI format');
      console.log('- Ensure .env.local file is properly configured');
      console.log('- Try restarting your application');
    }

    process.exit(1);
  } finally {
    // Clean up connection
    await closeDatabaseConnection();
  }
}

// Run the test
testDatabaseConnection()
  .then(() => {
    console.log('');
    console.log('✨ Database connection test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Unexpected error during testing:', error);
    process.exit(1);
  });
