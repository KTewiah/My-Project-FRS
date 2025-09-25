// STUDY NOTE: Admin Activity Tracking API
// Logs and retrieves admin activities for audit purposes

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../lib/auth';

// STUDY NOTE: Admin verification using JWT or localStorage format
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
    if (
      parsedAuth.isAuthenticated &&
      parsedAuth.user &&
      ['admin', 'superadmin'].includes(parsedAuth.user.role)
    ) {
      return parsedAuth.user;
    }
  } catch (error) {
    console.error('Error parsing admin auth header:', error);
  }

  return null;
};

// STUDY NOTE: Log admin activity
export const logAdminActivity = async (adminId, action, details = {}) => {
  try {
    const { db } = await connectToDatabase();
    const activitiesCollection = db.collection('admin_activities');

    // Handle adminId conversion safely
    let validAdminId = null;
    if (adminId) {
      if (ObjectId.isValid(adminId)) {
        validAdminId =
          typeof adminId === 'string' ? new ObjectId(adminId) : adminId;
      } else {
        console.warn('Invalid adminId provided to logAdminActivity:', adminId);
        return; // Skip logging if adminId is invalid
      }
    } else {
      console.warn('No adminId provided to logAdminActivity');
      return; // Skip logging if no adminId
    }

    const activity = {
      adminId: validAdminId,
      action,
      details,
      timestamp: new Date(),
      ipAddress: details.ipAddress || 'unknown',
      userAgent: details.userAgent || 'unknown',
    };

    await activitiesCollection.insertOne(activity);
  } catch (error) {
    console.error('Error logging admin activity:', error);
  }
};

export default async function handler(req, res) {
  console.log('🔍 Admin Activities API called');
  console.log('📋 Request method:', req.method);
  console.log('📋 Request headers:', Object.keys(req.headers));
  console.log(
    '📋 Authorization header:',
    req.headers.authorization ? 'Present' : 'Missing'
  );

  try {
    // STUDY NOTE: Verify admin authentication
    const admin = verifyAdminAccess(req);
    if (!admin) {
      console.log('❌ Admin authentication failed');
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    console.log('✅ Admin authenticated:', admin.email || admin.name);

    const { db } = await connectToDatabase();
    const activitiesCollection = db.collection('admin_activities');

    if (req.method === 'GET') {
      // STUDY NOTE: Get admin activities with filtering and pagination
      const {
        page = 1,
        limit = 50,
        adminId = 'all',
        action = 'all',
        startDate,
        endDate,
        sortBy = 'newest',
      } = req.query;

      // Build filter query
      const filter = {};

      if (adminId !== 'all') {
        filter.adminId = new ObjectId(adminId);
      }

      if (action !== 'all') {
        filter.action = { $regex: action, $options: 'i' };
      }

      // Date range filter
      if (startDate || endDate) {
        filter.timestamp = {};
        if (startDate) filter.timestamp.$gte = new Date(startDate);
        if (endDate) filter.timestamp.$lte = new Date(endDate);
      }

      // Build sort query
      let sort = {};
      switch (sortBy) {
        case 'newest':
          sort = { timestamp: -1 };
          break;
        case 'oldest':
          sort = { timestamp: 1 };
          break;
        case 'action':
          sort = { action: 1, timestamp: -1 };
          break;
        default:
          sort = { timestamp: -1 };
      }

      // Calculate pagination
      const skip = (parseInt(page) - 1) * parseInt(limit);

      // Get activities with admin details
      const activities = await activitiesCollection
        .aggregate([
          { $match: filter },
          {
            $lookup: {
              from: 'users',
              localField: 'adminId',
              foreignField: '_id',
              as: 'adminDetails',
            },
          },
          {
            $unwind: {
              path: '$adminDetails',
              preserveNullAndEmptyArrays: true,
            },
          },
          {
            $project: {
              action: 1,
              details: 1,
              timestamp: 1,
              ipAddress: 1,
              userAgent: 1,
              'adminDetails.firstName': 1,
              'adminDetails.lastName': 1,
              'adminDetails.email': 1,
              'adminDetails.role': 1,
            },
          },
          { $sort: sort },
          { $skip: skip },
          { $limit: parseInt(limit) },
        ])
        .toArray();

      // Get total count for pagination
      const totalActivities = await activitiesCollection.countDocuments(filter);
      const totalPages = Math.ceil(totalActivities / parseInt(limit));

      // Get activity statistics
      const stats = {
        totalActivities: await activitiesCollection.countDocuments(),
        todayActivities: await activitiesCollection.countDocuments({
          timestamp: {
            $gte: new Date(new Date().setHours(0, 0, 0, 0)),
            $lte: new Date(new Date().setHours(23, 59, 59, 999)),
          },
        }),
        thisWeekActivities: await activitiesCollection.countDocuments({
          timestamp: {
            $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        }),
        userManagementActions: await activitiesCollection.countDocuments({
          action: { $regex: 'user', $options: 'i' },
        }),
        reportActions: await activitiesCollection.countDocuments({
          action: { $regex: 'report', $options: 'i' },
        }),
      };

      return res.status(200).json({
        success: true,
        data: {
          activities,
          pagination: {
            current: parseInt(page),
            total: totalPages,
            limit: parseInt(limit),
            totalActivities,
          },
          stats,
        },
      });
    } else if (req.method === 'POST') {
      // STUDY NOTE: Log a new admin activity
      const { action, details } = req.body;

      if (!action) {
        return res.status(400).json({
          success: false,
          message: 'Action is required',
        });
      }
      if (!details || !details.caseId) {
        return res.status(400).json({
          success: false,
          message: 'caseId is required in details for admin action notes',
        });
      }

      await logAdminActivity(admin.userId, action, {
        ...details,
        ipAddress:
          req.headers['x-forwarded-for'] || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
      });

      return res.status(201).json({
        success: true,
        message: 'Activity logged successfully',
      });
    } else {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error) {
    console.error('Admin activities API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
