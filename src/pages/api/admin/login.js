// Admin Login API Endpoint
// Handles admin authentication with email/password for admin panel access

import { connectToDatabase } from '../../../lib/mongodb';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET =
  process.env.JWT_SECRET || 'fraud-reporting-system-secret-key-2024';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

console.log('🔧 Admin Login API loaded');

export default async function handler(req, res) {
  console.log('🔐 Admin login request received:', req.method);

  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.',
    });
  }

  try {
    const { email, password } = req.body;

    console.log('📧 Login attempt received:', { email, password });

    // Input validation
    if (!email) {
      console.log('❌ Email missing from request body:', req.body);
      return res.status(400).json({
        success: false,
        message: 'Email is required',
      });
    }
    if (typeof email !== 'string') {
      console.log('❌ Email is not a string:', email);
      return res.status(400).json({
        success: false,
        message: 'Email must be a string',
      });
    }
    if (!email.trim()) {
      console.log('❌ Email is empty after trim:', email);
      return res.status(400).json({
        success: false,
        message: 'Email is required',
      });
    }

    if (!password) {
      console.log('❌ Password missing from request body:', req.body);
      return res.status(400).json({
        success: false,
        message: 'Password is required',
      });
    }
    if (typeof password !== 'string') {
      console.log('❌ Password is not a string:', password);
      return res.status(400).json({
        success: false,
        message: 'Password must be a string',
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      console.log('❌ Invalid email format:', email);
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address',
      });
    }

    // Connect to database
    console.log('🔌 Connecting to database...');
    const { db } = await connectToDatabase();

    // Check both collections - first try legacy admins collection, then users collection
    console.log('🔍 Looking for admin in database...');
    let admin = await db.collection('admins').findOne({
      email: email.toLowerCase(),
    });

    let isFromUsersCollection = false;

    // If not found in admins collection, check users collection for admin/superadmin roles
    if (!admin) {
      console.log(
        '🔍 Admin not found in admins collection, checking users collection...'
      );
      admin = await db.collection('users').findOne({
        email: email.toLowerCase(),
        role: { $in: ['admin', 'superadmin'] },
      });
      isFromUsersCollection = true;
    }

    if (!admin) {
      console.log('❌ Admin not found in either collection:', email);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    console.log('✅ Admin found:', admin.email, 'Role:', admin.role);

    // Check if admin account is active
    if (!admin.isActive) {
      console.log('❌ Admin account is inactive');
      return res.status(403).json({
        success: false,
        message: 'Account is disabled. Contact system administrator.',
      });
    }

    // Verify password using bcrypt
    console.log('🔒 Verifying password...');
    console.log('📧 Email from request:', email);
    console.log('🔑 Password from request:', `"${password}"`);
    console.log('🔑 Password length:', password.length);
    console.log(
      '� Password chars:',
      password.split('').map((c) => c.charCodeAt(0))
    );
    console.log('�👤 Found admin:', {
      email: admin.email,
      role: admin.role,
      isActive: admin.isActive,
      hasPassword: !!admin.password,
      collection: isFromUsersCollection ? 'users' : 'admins',
    });

    // Test with known working password
    console.log('🧪 Testing with known password "andsowhat?"...');
    const testResult = await bcrypt.compare('andsowhat?', admin.password);
    console.log('🧪 Known password test result:', testResult);

    const isPasswordValid = await bcrypt.compare(password, admin.password);
    console.log('🔍 Actual password comparison result:', isPasswordValid);

    if (!isPasswordValid) {
      console.log('❌ Invalid password for admin:', email);
      console.log(
        '💾 Stored hash preview:',
        admin.password ? admin.password.substring(0, 20) + '...' : 'NO HASH'
      );
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    console.log('✅ Password verified for admin:', email);

    // Update last login timestamp in the correct collection
    const collectionName = isFromUsersCollection ? 'users' : 'admins';
    await db
      .collection(collectionName)
      .updateOne({ _id: admin._id }, { $set: { lastLogin: new Date() } });

    // Create JWT token
    const tokenPayload = {
      userId: admin._id, // Changed from adminId to userId for compatibility
      adminId: admin._id, // Keep adminId for backwards compatibility
      email: admin.email,
      role: admin.role,
      firstName: admin.name, // Map name to firstName for compatibility
      lastName: '', // Default empty lastName
      name: admin.name,
      permissions: admin.permissions,
      isAdmin: true, // Important flag for admin authentication
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    // Prepare admin response (exclude password)
    const adminResponse = {
      id: admin._id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      permissions: admin.permissions,
      isActive: admin.isActive,
      lastLogin: new Date(),
      passwordChangeRequired: admin.passwordChangeRequired || false,
      temporaryPassword: admin.temporaryPassword || false,
    };

    console.log('🎉 Admin login successful:', email);

    return res.status(200).json({
      success: true,
      message: admin.passwordChangeRequired
        ? 'Admin login successful. Password change required.'
        : 'Admin login successful',
      admin: adminResponse,
      token,
      passwordChangeRequired: admin.passwordChangeRequired || false,
      expiresIn: JWT_EXPIRES_IN,
    });
  } catch (error) {
    console.error('❌ Admin login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
