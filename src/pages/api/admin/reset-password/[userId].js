import { connectToDatabase } from '../../../../lib/mongodb';
import { getUserFromRequest } from '../../../../lib/auth';
import bcrypt from 'bcryptjs';
import { ObjectId } from 'mongodb';

// STUDY NOTE: Verify admin authentication with role-based access
const verifyAdminAccess = (req) => {
  // Try JWT-based authentication first
  const user = getUserFromRequest(req);
  if (user && ['admin', 'superadmin'].includes(user.role)) {
    return user;
  }

  // Fallback to localStorage-based admin auth for compatibility
  const adminAuth = req.headers['x-admin-auth'];
  if (!adminAuth) return null;

  try {
    const parsedAuth = JSON.parse(adminAuth);
    const expires = new Date(parsedAuth.expires);
    const now = new Date();

    if (
      expires > now &&
      parsedAuth.user &&
      ['admin', 'superadmin'].includes(parsedAuth.user.role)
    ) {
      return parsedAuth.user;
    }
    return null;
  } catch (error) {
    return null;
  }
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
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

    const { userId } = req.query;

    if (!userId || !ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Valid user ID is required' });
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Verify user exists and is an investigator
    const user = await db.collection('users').findOne({
      _id: new ObjectId(userId),
      role: 'investigator',
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Investigator not found',
      });
    }

    // Generate temporary password
    const tempPassword =
      Math.random().toString(36).slice(-8) +
      Math.random().toString(36).slice(-4).toUpperCase();
    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    // Update user with new password and force password change
    const updateResult = await db.collection('users').updateOne(
      { _id: new ObjectId(userId) },
      {
        $set: {
          password: hashedPassword,
          mustChangePassword: true,
          passwordResetAt: new Date(),
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Log the password reset action
    await db.collection('admin_actions').insertOne({
      adminId: new ObjectId(admin.userId || admin.id),
      action: 'password_reset',
      targetUserId: new ObjectId(userId),
      targetUserEmail: user.email,
      timestamp: new Date(),
      details: {
        resetBy: admin.email,
        targetUser: `${user.firstName} ${user.lastName}`,
      },
    });

    res.status(200).json({
      success: true,
      data: {
        temporaryPassword: tempPassword,
        userId: userId,
        userEmail: user.email,
        userName: `${user.firstName} ${user.lastName}`,
      },
      message: 'Password reset successfully. Temporary password generated.',
    });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}
