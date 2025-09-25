// STUDY NOTE: Investigator Reports API
// Handles report management for investigator dashboard

import { connectToDatabase } from '../../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../../lib/auth';

// Helper function to verify investigator access
const verifyInvestigatorAccess = (req) => {
  const user = getUserFromRequest(req);
  if (user && user.role === 'investigator') {
    return user;
  }
  return null;
};

export default async function handler(req, res) {
  // Add connection retry wrapper
  const maxRetries = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await handleWithRetry(req, res, attempt);
    } catch (error) {
      lastError = error;
      console.error(`Attempt ${attempt}/${maxRetries} failed:`, error.message);

      // If it's a connection error and we have retries left, wait and try again
      if (
        attempt < maxRetries &&
        (error.message.includes('Database server unreachable') ||
          error.message.includes('connection') ||
          error.message.includes('timeout'))
      ) {
        console.log(`Retrying in ${attempt * 1000}ms...`);
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        continue;
      }

      // If it's not a connection error or we're out of retries, throw the error
      throw error;
    }
  }

  // If we get here, all retries failed
  return res.status(500).json({
    success: false,
    message:
      'Database connection failed after multiple attempts. Please try again later.',
    error: lastError?.message,
  });
}

async function handleWithRetry(req, res, attempt) {
  try {
    // Verify investigator authentication
    const investigator = verifyInvestigatorAccess(req);
    if (!investigator) {
      return res.status(401).json({
        success: false,
        message: 'Investigator authentication required',
      });
    }

    console.log(`Connection attempt ${attempt} for investigator API...`);
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    if (req.method === 'GET') {
      // Get reports assigned to this investigator
      const {
        page = 1,
        limit = 20,
        search = '',
        status = 'all',
        fraudType = 'all',
        priority = 'all',
        dateRange = 'all',
        sortBy = 'newest',
        assignedTo = null, // For filtering by specific investigator (admin use)
      } = req.query;

      // Build filter query - only show reports assigned to this investigator
      const filter = {
        assignedTo: new ObjectId(investigator.id), // FIXED: Use investigator.id instead of investigator.userId
      };

      console.log('🔍 Investigator Reports API - Filter query:', {
        investigatorId: investigator.id, // FIXED: Use investigator.id
        filter: filter,
        investigatorInfo: {
          email: investigator.email,
          role: investigator.role,
        },
      });

      // Apply search filter
      if (search) {
        filter.$or = [
          { reportNumber: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { fraudType: { $regex: search, $options: 'i' } },
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
        ];
      }

      // Apply status filter
      if (status !== 'all') {
        filter.status = status;
      }

      // Apply fraud type filter
      if (fraudType !== 'all') {
        filter.fraudType = fraudType;
      }

      // Apply priority filter
      if (priority !== 'all') {
        filter.priority = priority;
      }

      // Apply date range filter
      if (dateRange !== 'all') {
        const now = new Date();
        let dateFilter = {};

        switch (dateRange) {
          case 'today':
            dateFilter = {
              $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
              $lt: new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate() + 1
              ),
            };
            break;
          case 'week':
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            dateFilter = { $gte: weekAgo };
            break;
          case 'month':
            const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            dateFilter = { $gte: monthAgo };
            break;
          case 'quarter':
            const quarterAgo = new Date(
              now.getTime() - 90 * 24 * 60 * 60 * 1000
            );
            dateFilter = { $gte: quarterAgo };
            break;
        }

        if (Object.keys(dateFilter).length > 0) {
          filter.assignedAt = dateFilter;
        }
      }

      // Build sort criteria
      let sortCriteria = {};
      switch (sortBy) {
        case 'newest':
          sortCriteria = { assignedAt: -1, createdAt: -1 };
          break;
        case 'oldest':
          sortCriteria = { assignedAt: 1, createdAt: 1 };
          break;
        case 'priority':
          sortCriteria = {
            priority: -1, // high first (assuming alphabetical ordering)
            assignedAt: -1,
          };
          break;
        case 'status':
          sortCriteria = { status: 1, assignedAt: -1 };
          break;
        case 'assignedDate':
          sortCriteria = { assignedAt: -1 };
          break;
        default:
          sortCriteria = { assignedAt: -1, createdAt: -1 };
      }

      // Calculate pagination
      const skip = (parseInt(page) - 1) * parseInt(limit);

      // Get reports
      const reports = await reportsCollection
        .find(filter)
        .sort(sortCriteria)
        .skip(skip)
        .limit(parseInt(limit))
        .toArray();

      // Get total count for pagination
      const totalReports = await reportsCollection.countDocuments(filter);
      const totalPages = Math.ceil(totalReports / parseInt(limit));

      console.log('📊 Investigator Reports API - Results:', {
        totalReports,
        foundReports: reports.length,
        filter: filter,
      });

      return res.status(200).json({
        success: true,
        data: reports,
        pagination: {
          current: parseInt(page),
          total: totalPages,
          limit: parseInt(limit),
          totalReports,
          hasMore: parseInt(page) < totalPages,
        },
      });
    } else {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error) {
    console.error('Investigator reports API error:', error);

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
