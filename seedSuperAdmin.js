#!/usr/bin/env node

/**
 * Super Admin Seeder Script
 * Creates a default Super Admin user if one doesn't exist
 * Usage: node seedSuperAdmin.js
 */

import { MongoClient } from 'mongodb';
import bcrypt from 'bcrypt';

// MongoDB Atlas connection string
const MONGODB_URI =
  'mongodb+srv://admin:andsowhat@cluster0.inq2kts.mongodb.net/fraud_reporting?retryWrites=true&w=majority&appName=Cluster0&maxPoolSize=10&serverSelectionTimeoutMS=30000&socketTimeoutMS=60000';

// Super Admin configuration
const SUPER_ADMIN = {
  email: 'larteylx8@gmail.com',
  password: 'andsowhat?',
  firstName: 'Super',
  lastName: 'Admin',
  role: 'superadmin',
  phoneNumber: '+233241234567',
  region: 'National',
  city: 'Accra',
  isActive: true,
  emailVerified: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

async function createSuperAdmin() {
  let client;

  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    client = new MongoClient(MONGODB_URI);
    await client.connect();

    const db = client.db('fraud_reporting');
    const usersCollection = db.collection('users');

    console.log('🔍 Checking for existing Super Admin...');

    // Check if any superadmin already exists
    const existingSuperAdmin = await usersCollection.findOne({
      role: 'superadmin',
    });

    if (existingSuperAdmin) {
      console.log(
        '🔄 Super Admin exists. Updating with correct schema values...'
      );

      // Hash the new password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(
        SUPER_ADMIN.password,
        saltRounds
      );

      // Update existing superadmin with correct values
      await usersCollection.updateOne(
        { role: 'superadmin' },
        {
          $set: {
            email: SUPER_ADMIN.email.toLowerCase(),
            password: hashedPassword,
            firstName: SUPER_ADMIN.firstName,
            lastName: SUPER_ADMIN.lastName,
            phoneNumber: SUPER_ADMIN.phoneNumber,
            region: SUPER_ADMIN.region,
            city: SUPER_ADMIN.city,
            isActive: true,
            emailVerified: true,
            updatedAt: new Date(),
          },
        }
      );

      console.log(
        '✅ Successfully updated SuperAdmin with valid schema values!'
      );
      console.log(`   Email: ${SUPER_ADMIN.email}`);
      console.log(`   Phone: ${SUPER_ADMIN.phoneNumber}`);
      console.log(`   Region: ${SUPER_ADMIN.region}`);
      return;
    }

    // Check if a user with the target email already exists
    const existingUser = await usersCollection.findOne({
      email: SUPER_ADMIN.email.toLowerCase(),
    });

    if (existingUser) {
      console.log(
        '🔄 User with target email exists. Updating to Super Admin...'
      );

      // Hash the new password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(
        SUPER_ADMIN.password,
        saltRounds
      );

      // Update existing user to superadmin
      await usersCollection.updateOne(
        { email: SUPER_ADMIN.email.toLowerCase() },
        {
          $set: {
            role: 'superadmin',
            password: hashedPassword,
            firstName: SUPER_ADMIN.firstName,
            lastName: SUPER_ADMIN.lastName,
            phoneNumber: SUPER_ADMIN.phoneNumber,
            region: SUPER_ADMIN.region,
            city: SUPER_ADMIN.city,
            isActive: true,
            emailVerified: true,
            updatedAt: new Date(),
          },
        }
      );

      console.log('✅ Successfully updated existing user to Super Admin!');
    } else {
      console.log('🆕 Creating new Super Admin user...');

      // Hash the password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(
        SUPER_ADMIN.password,
        saltRounds
      );

      // Create new superadmin user
      const newSuperAdmin = {
        ...SUPER_ADMIN,
        email: SUPER_ADMIN.email.toLowerCase(),
        password: hashedPassword,
      };

      const result = await usersCollection.insertOne(newSuperAdmin);

      if (result.insertedId) {
        console.log('✅ Successfully created Super Admin!');
        console.log(`   User ID: ${result.insertedId}`);
      } else {
        throw new Error('Failed to create Super Admin');
      }
    }

    console.log('\n📋 Super Admin Details:');
    console.log(`   Email: ${SUPER_ADMIN.email}`);
    console.log(`   Password: ${SUPER_ADMIN.password}`);
    console.log(`   Role: ${SUPER_ADMIN.role}`);
    console.log(`   Name: ${SUPER_ADMIN.firstName} ${SUPER_ADMIN.lastName}`);

    console.log('\n🔒 Security Notes:');
    console.log('   - Password is hashed using bcrypt with 12 salt rounds');
    console.log('   - Super Admin has highest privileges in the system');
    console.log('   - Only Super Admin can assign admin/superadmin roles');
    console.log('   - Super Admin account cannot be deleted by others');
  } catch (error) {
    console.error('❌ Error creating Super Admin:', error.message);
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('\n🔚 Database connection closed.');
    }
  }
}

// Run the seeder immediately
console.log('🚀 Starting Super Admin Seeder...\n');
createSuperAdmin()
  .then(() => {
    console.log('\n✅ Super Admin Seeder completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Super Admin Seeder failed:', error);
    process.exit(1);
  });

export { createSuperAdmin };
