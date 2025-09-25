// Create Admin User for Local Database
// This script creates the admin user you've been using to login

import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://localhost:27017/fraud_reporting_local';
const MONGODB_DB = process.env.MONGODB_DB || 'fraud_reporting_local';

console.log('👤 Creating admin user for local database...');

async function createAdminUser() {
  let client;

  try {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ Connected to local MongoDB');

    const db = client.db(MONGODB_DB);
    const adminsCollection = db.collection('admins');

    // Admin credentials that work with your system
    const adminEmail = 'larteylx8@gmail.com'; // The email you've been using
    const adminPassword = 'admin123!'; // Standard admin password

    // Check if this admin already exists
    const existingAdmin = await adminsCollection.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log(`⚠️ Admin user ${adminEmail} already exists`);
      console.log('🔄 Updating password...');

      // Update the existing admin password
      const hashedPassword = await bcrypt.hash(adminPassword, 12);
      await adminsCollection.updateOne(
        { email: adminEmail },
        {
          $set: {
            password: hashedPassword,
            updatedAt: new Date(),
          },
        }
      );
      console.log('✅ Admin password updated');
    } else {
      console.log(`➕ Creating new admin user: ${adminEmail}`);

      const hashedPassword = await bcrypt.hash(adminPassword, 12);

      const adminUser = {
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
        updatedAt: new Date(),
      };

      await adminsCollection.insertOne(adminUser);
      console.log('✅ Admin user created successfully');
    }

    // Also create the default admin for completeness
    const defaultAdminEmail = 'admin@fraudreport.gov.gh';
    const defaultAdmin = await adminsCollection.findOne({
      email: defaultAdminEmail,
    });

    if (!defaultAdmin) {
      console.log(`➕ Creating default admin: ${defaultAdminEmail}`);

      const hashedPassword = await bcrypt.hash('admin123', 12);

      const defaultAdminUser = {
        email: defaultAdminEmail,
        password: hashedPassword,
        role: 'superadmin',
        name: 'Default Administrator',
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
        updatedAt: new Date(),
      };

      await adminsCollection.insertOne(defaultAdminUser);
      console.log('✅ Default admin created');
    }

    // Display all admin users
    const allAdmins = await adminsCollection
      .find(
        {},
        {
          projection: { email: 1, role: 1, name: 1, isActive: 1 },
        }
      )
      .toArray();

    console.log('\n👥 Current Admin Users:');
    allAdmins.forEach((admin) => {
      console.log(
        `📧 ${admin.email} - ${admin.role} (${
          admin.isActive ? 'Active' : 'Inactive'
        })`
      );
    });

    console.log('\n🔑 Login Credentials:');
    console.log(`📧 Email: ${adminEmail}`);
    console.log(`🔐 Password: ${adminPassword}`);
    console.log('\nOR');
    console.log(`📧 Email: ${defaultAdminEmail}`);
    console.log(`🔐 Password: admin123`);

    console.log('\n🌐 Admin Login URL: http://localhost:3002/admin/login');
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    if (client) {
      await client.close();
      console.log('📦 Database connection closed');
    }
  }
}

createAdminUser();
