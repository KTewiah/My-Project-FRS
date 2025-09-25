// STUDY NOTE: Investigator Statistics API
// Provides performance statistics for investigator dashboard

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../lib/auth';

// Helper function to verify investigator access
const verifyInvestigatorAccess = (req) => {
  const user = getUserFromRequest(req);
  if (user && user.role === 'investigator') {
    return user;
  }
  return null;
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  // Add connection retry wrapper
  const maxRetries = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await handleStatsWithRetry(req, res, attempt);
    } catch (error) {
      lastError = error;
      console.error(
        `Stats API attempt ${attempt}/${maxRetries} failed:`,
        error.message
      );

      // If it's a connection error and we have retries left, wait and try again
      if (
        attempt < maxRetries &&
        (error.message.includes('Database server unreachable') ||
          error.message.includes('connection') ||
          error.message.includes('timeout'))
      ) {
        console.log(`Retrying stats API in ${attempt * 1000}ms...`);
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        continue;
      }

      throw error;
    }
  }

  return res.status(500).json({
    success: false,
    message:
      'Database connection failed after multiple attempts. Please try again later.',
    error: lastError?.message,
  });
}

async function handleStatsWithRetry(req, res, attempt) {
  try {
    // Verify investigator authentication
    const investigator = verifyInvestigatorAccess(req);
    if (!investigator) {
      return res.status(401).json({
        success: false,
        message: 'Investigator authentication required',
      });
    }

    console.log(`Stats API connection attempt ${attempt}...`);
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // FIXED: Use investigator.id instead of investigator.userId
    const investigatorId = new ObjectId(investigator.id);

    // Get basic statistics
    const [
      totalAssigned,
      pending,
      underReview,
      investigating,
      completed,
      highPriority,
    ] = await Promise.all([
      // Total assigned reports
      reportsCollection.countDocuments({
        assignedTo: investigatorId,
      }),

      // Pending reports
      reportsCollection.countDocuments({
        assignedTo: investigatorId,
        status: 'assigned',
      }),

      // Under review reports
      reportsCollection.countDocuments({
        assignedTo: investigatorId,
        status: 'under_review',
      }),

      // Investigating reports
      reportsCollection.countDocuments({
        assignedTo: investigatorId,
        status: 'investigating',
      }),

      // Completed reports
      reportsCollection.countDocuments({
        assignedTo: investigatorId,
        status: { $in: ['completed', 'closed'] },
      }),

      // High priority reports
      reportsCollection.countDocuments({
        assignedTo: investigatorId,
        priority: 'high',
      }),
    ]);

    // Calculate average completion time
    const completedReportsWithTimes = await reportsCollection
      .find({
        assignedTo: investigatorId,
        status: { $in: ['completed', 'closed'] },
        assignedAt: { $exists: true },
        completedAt: { $exists: true },
      })
      .project({
        assignedAt: 1,
        completedAt: 1,
      })
      .toArray();

    let averageCompletionTime = 0;
    if (completedReportsWithTimes.length > 0) {
      const totalCompletionTime = completedReportsWithTimes.reduce(
        (sum, report) => {
          const timeDiff =
            new Date(report.completedAt) - new Date(report.assignedAt);
          return sum + timeDiff / (1000 * 60 * 60 * 24); // Convert to days
        },
        0
      );

      averageCompletionTime =
        Math.round(
          (totalCompletionTime / completedReportsWithTimes.length) * 10
        ) / 10;
    }

    // Get fraud type distribution
    const fraudTypeStats = await reportsCollection
      .aggregate([
        {
          $match: { assignedTo: investigatorId },
        },
        {
          $group: {
            _id: '$fraudType',
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1 },
        },
      ])
      .toArray();

    // Get monthly progress (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyProgress = await reportsCollection
      .aggregate([
        {
          $match: {
            assignedTo: investigatorId,
            assignedAt: { $gte: sixMonthsAgo },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$assignedAt' },
              month: { $month: '$assignedAt' },
            },
            assigned: { $sum: 1 },
            completed: {
              $sum: {
                $cond: [{ $in: ['$status', ['completed', 'closed']] }, 1, 0],
              },
            },
          },
        },
        {
          $sort: { '_id.year': 1, '_id.month': 1 },
        },
      ])
      .toArray();

    // Recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentActivity = await reportsCollection.countDocuments({
      assignedTo: investigatorId,
      updatedAt: { $gte: thirtyDaysAgo },
    });

    const stats = {
      totalAssigned,
      pending,
      underReview,
      investigating,
      completed,
      highPriority,
      averageCompletionTime,
      recentActivity,
      fraudTypeDistribution: fraudTypeStats,
      monthlyProgress,
      successRate:
        totalAssigned > 0 ? Math.round((completed / totalAssigned) * 100) : 0,
    };

    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Investigator stats API error:', error);

    // Re-throw connection errors so the retry logic can catch them
    if (
      error.message.includes('Database server unreachable') ||
      error.message.includes('connection') ||
      error.message.includes('timeout')
    ) {
      throw error;
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
