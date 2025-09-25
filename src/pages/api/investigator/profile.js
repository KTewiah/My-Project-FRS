// STUDY NOTE: Investigator Profile API
// Handles investigator profile management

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
  try {
    // Verify investigator authentication
    const investigator = verifyInvestigatorAccess(req);
    if (!investigator) {
      return res.status(401).json({
        success: false,
        message: 'Investigator authentication required',
      });
    }

    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    if (req.method === 'GET') {
      // Get investigator profile
      const profile = await usersCollection.findOne(
        { _id: new ObjectId(investigator.userId) },
        { projection: { password: 0 } } // Exclude password
      );

      if (!profile) {
        return res.status(404).json({
          success: false,
          message: 'Profile not found',
        });
      }

      return res.status(200).json({
        success: true,
        data: profile,
      });
    } else if (req.method === 'PATCH') {
      // Update investigator profile
      const {
        firstName,
        lastName,
        email,
        phoneNumber,
        department,
        specialization,
      } = req.body;

      // Validate required fields
      if (!firstName || !lastName || !email) {
        return res.status(400).json({
          success: false,
          message: 'First name, last name, and email are required',
        });
      }

      // Check if email is already taken by another user
      if (email !== investigator.email) {
        const existingUser = await usersCollection.findOne({
          email: email.toLowerCase(),
          _id: { $ne: new ObjectId(investigator.userId) },
        });

        if (existingUser) {
          return res.status(400).json({
            success: false,
            message: 'Email address is already in use by another account',
          });
        }
      }

      // Update profile
      const updateData = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.toLowerCase().trim(),
        updatedAt: new Date(),
      };

      if (phoneNumber) {
        updateData.phoneNumber = phoneNumber.trim();
      }

      if (department) {
        updateData.department = department.trim();
      }

      if (specialization) {
        updateData.specialization = specialization.trim();
      }

      const result = await usersCollection.updateOne(
        { _id: new ObjectId(investigator.userId) },
        { $set: updateData }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'Profile not found',
        });
      }

      // Get updated profile
      const updatedProfile = await usersCollection.findOne(
        { _id: new ObjectId(investigator.userId) },
        { projection: { password: 0 } }
      );

      return res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: updatedProfile,
      });
    } else {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error) {
    console.error('Investigator profile API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
