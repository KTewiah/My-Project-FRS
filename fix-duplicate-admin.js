#!/usr/bin/env node

/**
 * Fix Duplicate Admin Script
 * Removes the duplicate admin from admins collection
 */

import { MongoClient } from 'mongodb';

// MongoDB Atlas connection string
const MONGODB_URI =
  'mongodb+srv://admin:andsowhat@cluster0.inq2kts.mongodb.net/fraud_reporting?retryWrites=true&w=majority&appName=Cluster0&maxPoolSize=10&serverSelectionTimeoutMS=30000&socketTimeoutMS=60000';

async function fixDuplicateAdmin() {
  let client;

  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();

    const db = client.db('fraud_reporting');
    const adminsCollection = db.collection('admins');

    // Remove the duplicate admin from admins collection
    console.log('🗑️ Removing duplicate admin from admins collection...');
    const result = await adminsCollection.deleteOne({
      email: 'larteylx8@gmail.com',
    });

    if (result.deletedCount > 0) {
      console.log(
        '✅ Successfully removed duplicate admin from admins collection'
      );
    } else {
      console.log('ℹ️ No admin found to remove in admins collection');
    }

    // Verify only one admin remains (in users collection)
    const usersCollection = db.collection('users');
    const remainingAdmin = await usersCollection.findOne({
      email: 'larteylx8@gmail.com',
    });

    if (remainingAdmin) {
      console.log('✅ Confirmed: Admin still exists in users collection:', {
        email: remainingAdmin.email,
        role: remainingAdmin.role,
        isActive: remainingAdmin.isActive,
      });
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

fixDuplicateAdmin();
