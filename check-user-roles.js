#!/usr/bin/env node
/**
 * Check User Roles Script
 */
import {
  connectToDatabase,
  closeDatabaseConnection,
} from './src/lib/mongodb.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function checkUserRoles() {
  console.log('🔍 Checking user roles...\n');

  try {
    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    // Get all users
    const users = await usersCollection.find({}).toArray();

    console.log(`Found ${users.length} users:\n`);

    users.forEach((user, index) => {
      console.log(
        `${index + 1}. User: ${user.email || user.username || 'Unknown'}`
      );
      console.log(`   - First Name: ${user.firstName || 'N/A'}`);
      console.log(`   - Last Name: ${user.lastName || 'N/A'}`);
      console.log(`   - Role: ${user.role || 'No role set'}`);
      console.log(`   - Created: ${user.createdAt || 'N/A'}`);
      console.log(`   - ID: ${user._id}`);
      console.log('');
    });
  } catch (error) {
    console.error('❌ Error checking user roles:', error);
  } finally {
    await closeDatabaseConnection();
  }
}

checkUserRoles();
