// STUDY NOTE: Create Admin API - Superadmin only functionality
// Allows superadmins to create new admin accounts directly

import { connectToDatabase } from '../../../lib/mongodb';
import bcrypt from 'bcryptjs';
import { getUserFromRequest } from '../../../lib/auth';

// STUDY NOTE: Verify superadmin access
const verifySuperAdminAccess = (req) => {
  // First check JWT token
  const user = getUserFromRequest(req);
  if (user && user.role === 'superadmin') {
    return user;
  }

  // Fallback to localStorage-based auth for compatibility
  const adminAuth = req.headers['x-admin-auth'];
  if (!adminAuth) return null;

  try {
    const parsedAuth = JSON.parse(adminAuth);
    const expires = new Date(parsedAuth.expires);
    const now = new Date();

    if (
      expires > now &&
      parsedAuth.user &&
      parsedAuth.user.role === 'superadmin'
    ) {
      return parsedAuth.user;
    }
  } catch (error) {
    console.error('Error parsing admin auth header:', error);
  }

  return null;
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.',
    });
  }

  try {
    // STUDY NOTE: Verify superadmin access
    const adminUser = verifySuperAdminAccess(req);
    if (!adminUser) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized. Superadmin access required.',
      });
    }

    const {
      email,
      password,
      name,
      role,
      generateTempPassword = false,
    } = req.body;

    // Generate temporary password for admins if not provided
    let adminPassword = password;
    let isTemporaryPassword = false;

    if (!password && (role === 'admin' || generateTempPassword)) {
      // Generate secure temporary password
      const chars =
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*';
      adminPassword = '';
      for (let i = 0; i < 12; i++) {
        adminPassword += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      isTemporaryPassword = true;
    }

    // Validate input
    if (!email || !adminPassword || !name || !role) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required: email, password, name, role',
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address',
      });
    }

    // Validate password strength (only if provided/not auto-generated)
    if (!isTemporaryPassword && adminPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long',
      });
    }

    // Validate role
    const allowedRoles = ['admin', 'superadmin', 'investigator'];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Allowed roles: ' + allowedRoles.join(', '),
      });
    }

    const { db } = await connectToDatabase();
    const adminsCollection = db.collection('admins');

    // Check if admin already exists
    const existingAdmin = await adminsCollection.findOne({
      email: email.toLowerCase(),
    });

    if (existingAdmin) {
      return res.status(409).json({
        success: false,
        message: 'Admin with this email already exists',
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    // Create admin user
    const newAdmin = {
      email: email.toLowerCase(),
      password: hashedPassword,
      name: name.trim(),
      role: role,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: adminUser.userId || adminUser._id,
      passwordChangeRequired: isTemporaryPassword, // Force password change for temp passwords
      temporaryPassword: isTemporaryPassword,
      permissions:
        role === 'superadmin' ? ['all'] : ['reports', 'users', 'analytics'],
    };

    const result = await adminsCollection.insertOne(newAdmin);

    if (result.acknowledged) {
      // Log the activity
      try {
        const activitiesCollection = db.collection('admin_activities');
        await activitiesCollection.insertOne({
          adminId: adminUser.userId || adminUser._id,
          action: 'create_admin',
          details: {
            newAdminId: result.insertedId,
            newAdminEmail: email,
            newAdminRole: role,
          },
          timestamp: new Date(),
          ipAddress:
            req.headers['x-forwarded-for'] ||
            req.connection.remoteAddress ||
            'unknown',
        });
      } catch (error) {
        console.error('Error logging admin activity:', error);
      }

      // Return success response (without password)
      return res.status(201).json({
        success: true,
        message: `Admin ${name} created successfully`,
        data: {
          admin: {
            id: result.insertedId,
            email: newAdmin.email,
            name: newAdmin.name,
            role: newAdmin.role,
            isActive: newAdmin.isActive,
            ...(isTemporaryPassword && {
              temporaryPassword: adminPassword,
              passwordChangeRequired: true,
              notice:
                'Temporary password generated. Admin must change password on first login.',
            }),
            createdAt: newAdmin.createdAt,
          },
        },
      });
    } else {
      throw new Error('Failed to create admin user');
    }
  } catch (error) {
    console.error('Create admin error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
