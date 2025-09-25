// Handles password changes for investigators

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../lib/auth';
import bcrypt from 'bcryptjs';

// Helper function to verify investigator access
const verifyInvestigatorAccess = (req) => {
  const user = getUserFromRequest(req);
  if (user && user.role === 'investigator') {
    return user;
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
    // Verify investigator authentication
    const investigator = verifyInvestigatorAccess(req);
    if (!investigator) {
      return res.status(401).json({
        success: false,
        message: 'Investigator authentication required',
      });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message:
          'Current password, new password, and confirmation are required',
      });
    }

    // You should also add the rest of the password change logic here, similar to the commented-out code above,
    // including password validation, database update, etc.
  } catch (error) {
    console.error('Change password API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
// OLD PAGES API ROUTE - COMMENTED OUT TO AVOID CONFLICTS WITH APP ROUTER
/*
// STUDY NOTE: Investigator Change Password API
// Handles password changes for investigators

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../lib/auth';
import bcrypt from 'bcryptjs';

// Helper function to verify investigator access
const verifyInvestigatorAccess = (req) => {
  const user = getUserFromRequest(req);
  if (user && user.role === 'investigator') {
    return user;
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
    // Verify investigator authentication
    const investigator = verifyInvestigatorAccess(req);
    if (!investigator) {
      return res.status(401).json({
        success: false,
        message: 'Investigator authentication required',
      });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password, new password, and confirmation are required',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long',
      });
    }

    // Password strength validation
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      });
    }

    // Connect to database
    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    // Get user with password for verification
    const user = await usersCollection.findOne({
      _id: new ObjectId(investigator.userId),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    const result = await usersCollection.updateOne(
      { _id: new ObjectId(investigator.userId) },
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
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
*/
