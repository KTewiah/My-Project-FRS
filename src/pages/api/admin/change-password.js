// STUDY NOTE: Admin Change Password API
// Handles password changes for admin users

import { connectToDatabase } from '../../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../../lib/auth';
import bcrypt from 'bcryptjs';

// Verify admin access
const verifyAdminAccess = (req) => {
  // Check JWT token first
  const user = getUserFromRequest(req);
  if (user && (user.role === 'admin' || user.role === 'superadmin')) {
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
      (parsedAuth.user.role === 'admin' ||
        parsedAuth.user.role === 'superadmin')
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
    // Verify admin authentication
    const admin = verifyAdminAccess(req);
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      });
    }

    // Password strength validation
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long',
      });
    }

    // Additional password strength checks
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);

    if (!hasUppercase || !hasLowercase || !hasNumber) {
      return res.status(400).json({
        success: false,
        message:
          'New password must contain at least one uppercase letter, one lowercase letter, and one number',
      });
    }

    const { db } = await connectToDatabase();

    // Check both users collection (for JWT-based admin) and admins collection (for legacy admin)
    let collection, adminId;

    if (admin.userId) {
      // JWT-based admin (stored in users collection)
      collection = db.collection('users');
      adminId = new ObjectId(admin.userId);
    } else {
      // Legacy admin (stored in admins collection)
      collection = db.collection('admins');
      adminId = new ObjectId(admin._id || admin.id);
    }

    // Get admin with password for verification
    const currentAdmin = await collection.findOne({ _id: adminId });

    if (!currentAdmin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      currentAdmin.password
    );

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Check if new password is same as current password
    const isSamePassword = await bcrypt.compare(
      newPassword,
      currentAdmin.password
    );

    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password',
      });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    const result = await collection.updateOne(
      { _id: adminId },
      {
        $set: {
          password: hashedNewPassword,
          updatedAt: new Date(),
          passwordChangedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Admin change password API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
