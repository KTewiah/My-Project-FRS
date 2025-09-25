// STUDY NOTE: User Reports API
// Allows regular users to view progress of their own reported cases

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../lib/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  try {
    // Verify user authentication
    const user = getUserFromRequest(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // Get query parameters for filtering and pagination
    const {
      page = 1,
      limit = 20,
      status = 'all',
      sortBy = 'newest',
    } = req.query;

    // Build filter - only show reports created by this user
    const filter = {
      reporterId: new ObjectId(user.userId),
    };

    // Apply status filter
    if (status && status !== 'all') {
      filter.status = status;
    }

    // Build sort criteria
    let sortCriteria = {};
    switch (sortBy) {
      case 'newest':
        sortCriteria = { createdAt: -1 };
        break;
      case 'oldest':
        sortCriteria = { createdAt: 1 };
        break;
      case 'status':
        sortCriteria = { status: 1, createdAt: -1 };
        break;
      case 'priority':
        sortCriteria = { priority: -1, createdAt: -1 };
        break;
      default:
        sortCriteria = { createdAt: -1 };
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get reports
    const reports = await reportsCollection
      .find(filter)
      .sort(sortCriteria)
      .skip(skip)
      .limit(parseInt(limit))
      .project({
        // Include only safe fields for user viewing
        reportNumber: 1,
        fraudType: 1,
        title: 1,
        description: 1,
        region: 1,
        city: 1,
        amountLost: 1,
        currency: 1,
        status: 1,
        priority: 1,
        createdAt: 1,
        updatedAt: 1,
        assignedAt: 1,
        completedAt: 1,
        verifiedAt: 1,
        closedAt: 1,
        reportDate: 1,
        incidentDate: 1,
        // Exclude sensitive investigator data
        // investigationNotes: 0,
        // ipAddress: 0,
        // userAgent: 0
      })
      .toArray();

    // Get total count for pagination
    const totalReports = await reportsCollection.countDocuments(filter);
    const totalPages = Math.ceil(totalReports / parseInt(limit));

    // Calculate summary statistics
    const stats = await reportsCollection
      .aggregate([
        {
          $match: filter,
        },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            pending: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            assigned: {
              $sum: { $cond: [{ $eq: ['$status', 'assigned'] }, 1, 0] },
            },
            underReview: {
              $sum: { $cond: [{ $eq: ['$status', 'under_review'] }, 1, 0] },
            },
            completed: {
              $sum: {
                $cond: [{ $in: ['$status', ['completed', 'closed']] }, 1, 0],
              },
            },
            verified: {
              $sum: { $cond: [{ $eq: ['$status', 'verified'] }, 1, 0] },
            },
          },
        },
      ])
      .toArray();

    const summary = stats[0] || {
      total: 0,
      pending: 0,
      assigned: 0,
      underReview: 0,
      completed: 0,
      verified: 0,
    };

    return res.status(200).json({
      success: true,
      data: reports,
      summary,
      pagination: {
        current: parseInt(page),
        total: totalPages,
        limit: parseInt(limit),
        totalReports,
        hasMore: parseInt(page) < totalPages,
      },
    });
  } catch (error) {
    console.error('User reports API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
