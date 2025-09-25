#!/usr/bin/env node

/**
 * Check Super Admin Script
 * Verifies if super admin exists and tests password
 */

import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

// MongoDB Atlas connection string
const MONGODB_URI =
  'mongodb+srv://admin:andsowhat@cluster0.inq2kts.mongodb.net/fraud_reporting?retryWrites=true&w=majority&appName=Cluster0&maxPoolSize=10&serverSelectionTimeoutMS=30000&socketTimeoutMS=60000';

async function checkSuperAdmin() {
  let client;

  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();

    const db = client.db('fraud_reporting');
    const usersCollection = db.collection('users');

    // Find super admin in users collection
    console.log('🔍 Looking for super admin in users collection...');
    const superAdminInUsers = await usersCollection.findOne({
      email: 'larteylx8@gmail.com',
    });

    if (superAdminInUsers) {
      console.log('✅ Super admin found in users collection:', {
        email: superAdminInUsers.email,
        role: superAdminInUsers.role,
        isActive: superAdminInUsers.isActive,
        hasPassword: !!superAdminInUsers.password,
        passwordHash: superAdminInUsers.password
          ? superAdminInUsers.password.substring(0, 20) + '...'
          : 'NO PASSWORD',
      });
    } else {
      console.log('❌ Super admin not found in users collection');
    }

    // Check admins collection
    console.log('\n🔍 Looking for admin in admins collection...');
    const adminsCollection = db.collection('admins');
    const adminInAdminsCollection = await adminsCollection.findOne({
      email: 'larteylx8@gmail.com',
    });

    if (adminInAdminsCollection) {
      console.log('✅ Found admin in admins collection:', {
        email: adminInAdminsCollection.email,
        role: adminInAdminsCollection.role,
        isActive: adminInAdminsCollection.isActive,
        hasPassword: !!adminInAdminsCollection.password,
        passwordHash: adminInAdminsCollection.password
          ? adminInAdminsCollection.password.substring(0, 20) + '...'
          : 'NO PASSWORD',
      });

      // Test password against admins collection entry
      const testPassword = 'andsowhat?';
      console.log('🔒 Testing password against admins collection entry...');
      if (adminInAdminsCollection.password) {
        const isPasswordValid = await bcrypt.compare(
          testPassword,
          adminInAdminsCollection.password
        );
        console.log(
          'Password match result for admins collection:',
          isPasswordValid
        );
      }
    } else {
      console.log('❌ Admin not found in admins collection');
    }

    // Test password against users collection if found
    if (superAdminInUsers && superAdminInUsers.password) {
      const testPassword = 'andsowhat?';
      console.log('\n🔒 Testing password against users collection entry...');
      const isPasswordValid = await bcrypt.compare(
        testPassword,
        superAdminInUsers.password
      );
      console.log(
        'Password match result for users collection:',
        isPasswordValid
      );
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (client) {
      await client.close();
      console.log('🔌 Database connection closed');
    }
  }
}

checkSuperAdmin();
