// STUDY NOTE: Assign Cases API - Admin functionality
// Allows admins to assign fraud reports to investigators for review

import { connectToDatabase } from '../../../lib/mongodb';
import { getUserFromRequest } from '../../../lib/auth';
import { ObjectId } from 'mongodb';

// STUDY NOTE: Verify admin access
const verifyAdminAccess = (req) => {
  // First check JWT token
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
    // STUDY NOTE: Verify admin access
    const adminUser = verifyAdminAccess(req);
    if (!adminUser) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized. Admin access required.',
      });
    }

    const { investigatorId, reportIds } = req.body;

    // Validate input
    if (
      !investigatorId ||
      !reportIds ||
      !Array.isArray(reportIds) ||
      reportIds.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Investigator ID and report IDs are required',
      });
    }

    // Validate ObjectId format
    if (!ObjectId.isValid(investigatorId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid investigator ID format',
      });
    }

    for (const reportId of reportIds) {
      if (!ObjectId.isValid(reportId)) {
        return res.status(400).json({
          success: false,
          message: `Invalid report ID format: ${reportId}`,
        });
      }
    }

    const { db } = await connectToDatabase();

    // Verify investigator exists and has correct role
    const investigator = await db.collection('users').findOne({
      _id: new ObjectId(investigatorId),
      role: 'investigator',
      isActive: true,
    });

    if (!investigator) {
      return res.status(404).json({
        success: false,
        message: 'Investigator not found or not active',
      });
    }

    // Convert report IDs to ObjectIds
    const reportObjectIds = reportIds.map((id) => new ObjectId(id));

    // Check if reports exist and are not already assigned
    const reports = await db
      .collection('fraud_reports')
      .find({
        _id: { $in: reportObjectIds },
      })
      .toArray();

    if (reports.length !== reportIds.length) {
      return res.status(404).json({
        success: false,
        message: 'One or more reports not found',
      });
    }

    // Check for already assigned reports
    const alreadyAssigned = reports.filter((report) => report.assignedTo);
    if (alreadyAssigned.length > 0) {
      return res.status(400).json({
        success: false,
        message: `${alreadyAssigned.length} report(s) are already assigned to investigators`,
      });
    }

    // Assign reports to investigator
    const updateResult = await db.collection('fraud_reports').updateMany(
      { _id: { $in: reportObjectIds } },
      {
        $set: {
          assignedTo: new ObjectId(investigatorId),
          assignedBy: adminUser.userId || adminUser._id,
          assignedAt: new Date(),
          status: 'assigned', // Update status to indicate assignment
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.modifiedCount !== reportIds.length) {
      throw new Error('Failed to assign all reports');
    }

    // Log the assignment activity
    try {
      const activitiesCollection = db.collection('admin_activities');
      await activitiesCollection.insertOne({
        adminId: adminUser.userId || adminUser._id,
        action: 'assign_cases',
        details: {
          investigatorId: investigatorId,
          investigatorName: `${investigator.firstName} ${investigator.lastName}`,
          investigatorEmail: investigator.email,
          reportIds: reportIds,
          reportCount: reportIds.length,
        },
        timestamp: new Date(),
        ipAddress:
          req.headers['x-forwarded-for'] ||
          req.connection.remoteAddress ||
          'unknown',
      });
    } catch (error) {
      console.error('Error logging assignment activity:', error);
    }

    // Return success response
    return res.status(200).json({
      success: true,
      message: `Successfully assigned ${reportIds.length} case(s) to ${investigator.firstName} ${investigator.lastName}`,
      data: {
        investigator: {
          id: investigator._id,
          name: `${investigator.firstName} ${investigator.lastName}`,
          email: investigator.email,
        },
        assignedReports: reportIds.length,
        assignedAt: new Date(),
      },
    });
  } catch (error) {
    console.error('Assign cases error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.',
    });
  }
}
