// STUDY NOTE: Analytics API endpoint
// Provides fraud statistics and trends data for the dashboard

import { connectToDatabase } from '../../../lib/mongodb';
import { FRAUD_TYPES, GHANA_REGIONS } from '../../../models';
import { getUserFromRequest } from '../../../lib/auth';

// STUDY NOTE: Verify admin authentication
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

export default async function handler(req, res) {
  console.log('📊 Analytics API called with:', req.query);
  console.log('🔄 Using incident date for analytics filtering');

  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  // STUDY NOTE: Verify admin authentication
  const adminUser = verifyAdminAccess(req);
  if (!adminUser) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized. Admin access required.',
    });
  }

  console.log('✅ Admin authenticated:', adminUser.email);

  try {
    console.log('🔌 Connecting to database...');
    const { db } = await connectToDatabase();
    console.log('✅ Database connected successfully');

    // STUDY NOTE: Get query parameters for filtering
    const { period = new Date().getFullYear().toString(), region = null } =
      req.query;
    console.log('📅 Period filter:', period);
    console.log('🌍 Region filter:', region);

    // STUDY NOTE: Build date filter based on period using incident date
    let dateFilter = {};
    const currentYear = new Date().getFullYear();

    if (period === 'all') {
      // No date filter for all time
    } else {
      // Parse the year from the period parameter
      const year = parseInt(period) || currentYear;
      const startDate = new Date(year, 0, 1);
      const endDate = new Date(year + 1, 0, 1);
      dateFilter = {
        incidentDate: {
          $gte: startDate,
          $lt: endDate,
        },
      };
    }

    // STUDY NOTE: Build base filter
    let baseFilter = { ...dateFilter };

    if (region && region !== 'all') {
      baseFilter.region = region;
    }

    // STUDY NOTE: Get basic statistics using native MongoDB
    const reportsCollection = db.collection('fraud_reports');
    console.log(
      '📊 Collection accessed, applying filter:',
      JSON.stringify(baseFilter, null, 2)
    );

    const totalReports = await reportsCollection.countDocuments(baseFilter);
    console.log('📈 Total reports found:', totalReports);
    const pendingReports = await reportsCollection.countDocuments({
      ...baseFilter,
      $or: [
        { status: 'pending' },
        { status: null },
        { status: { $exists: false } },
        { status: { $nin: ['verified', 'rejected', 'under_review'] } },
      ],
    });
    const verifiedReports = await reportsCollection.countDocuments({
      ...baseFilter,
      status: 'verified',
    });

    // STUDY NOTE: Get fraud reports by category
    const fraudByCategory = await reportsCollection
      .aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: '$fraudType',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ])
      .toArray();

    // STUDY NOTE: Get fraud reports by region
    const fraudByRegion = await reportsCollection
      .aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: '$region',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ])
      .toArray();

    // STUDY NOTE: Get reports over time (monthly for the selected year) using incident date
    const reportsOverTime = await reportsCollection
      .aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: {
              year: { $year: '$incidentDate' },
              month: { $month: '$incidentDate' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ])
      .toArray();

    // STUDY NOTE: Get recent activity (sorted by incident date, but show recent reports)
    const recentActivity = await reportsCollection
      .find(baseFilter, {
        projection: {
          fraudType: 1,
          region: 1,
          incidentDate: 1,
          createdAt: 1,
          status: 1,
        },
      })
      .sort({ incidentDate: -1 })
      .limit(10)
      .toArray();

    // STUDY NOTE: Calculate financial statistics with fallback to estimatedLoss
    console.log('💰 Calculating financial statistics...');
    const financialAggregation = await reportsCollection
      .aggregate([
        { $match: baseFilter },
        {
          $addFields: {
            // Use amountLost if available, otherwise estimatedLoss
            lossAmount: {
              $cond: {
                if: { $ne: ['$amountLost', null] },
                then: '$amountLost',
                else: '$estimatedLoss',
              },
            },
          },
        },
        {
          $group: {
            _id: null,
            totalLoss: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$lossAmount', null] },
                      { $ne: ['$lossAmount', ''] },
                      { $gte: ['$lossAmount', 0] },
                    ],
                  },
                  '$lossAmount',
                  0,
                ],
              },
            },
            reportsWithAmounts: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$lossAmount', null] },
                      { $ne: ['$lossAmount', ''] },
                      { $gte: ['$lossAmount', 0] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            totalReportsForAvg: { $sum: 1 },
          },
        },
      ])
      .toArray();

    const financialData = financialAggregation[0] || {
      totalLoss: 0,
      reportsWithAmounts: 0,
      totalReportsForAvg: totalReports,
    };

    const avgLoss =
      financialData.reportsWithAmounts > 0
        ? financialData.totalLoss / financialData.reportsWithAmounts
        : 0;

    console.log('💰 Financial calculations:', {
      totalLoss: financialData.totalLoss,
      reportsWithAmounts: financialData.reportsWithAmounts,
      avgLoss: avgLoss.toFixed(2),
    });

    // STUDY NOTE: Debug the financial aggregation result
    console.log(
      '🔍 Full financial aggregation result:',
      JSON.stringify(financialAggregation, null, 2)
    );

    // STUDY NOTE: Prepare response data
    // Calculate most affected region
    let affectedRegions = 'N/A';
    if (fraudByRegion.length > 0) {
      affectedRegions = fraudByRegion[0]._id || 'Other';
    }

    // Calculate growth rate (percentage change between last two months)
    let growthRate = 'N/A';
    if (reportsOverTime.length >= 2) {
      const last = reportsOverTime[reportsOverTime.length - 1].count;
      const prev = reportsOverTime[reportsOverTime.length - 2].count;
      if (prev > 0) {
        const rate = ((last - prev) / prev) * 100;
        growthRate = `${rate.toFixed(1)}%`;
      } else {
        growthRate = last > 0 ? '100%' : '0%';
      }
    }

    const analyticsData = {
      period,
      region: region || 'all',
      affectedRegions,
      growthRate,
      overview: {
        totalReports,
        pendingReports,
        verifiedReports,
        rejectedReports: totalReports - pendingReports - verifiedReports,
        totalLoss: Math.round(financialData.totalLoss * 100) / 100, // Round to 2 decimal places
        avgLoss: Math.round(avgLoss * 100) / 100, // Round to 2 decimal places
        changeFromPrevious: {
          reports: 0, // We'll implement this later
          loss: 0, // We'll implement this later
        },
      },
      fraudByCategory: fraudByCategory.map((item) => ({
        name: item._id || 'Other',
        count: item.count,
        percentage:
          totalReports > 0 ? ((item.count / totalReports) * 100).toFixed(1) : 0,
      })),
      fraudByRegion: fraudByRegion.map((item) => ({
        region: item._id || 'Other',
        count: item.count,
        percentage:
          totalReports > 0 ? ((item.count / totalReports) * 100).toFixed(1) : 0,
      })),
      reportsOverTime: reportsOverTime.map((item) => ({
        period: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
        count: item.count,
      })),
      recentActivity: recentActivity.map((report) => ({
        id: report._id,
        type: report.fraudType,
        region: report.region,
        date: report.incidentDate,
        status: report.status || 'pending',
      })),
      metadata: {
        availableYears: [currentYear, currentYear - 1, currentYear - 2],
        availableRegions: GHANA_REGIONS,
        fraudTypes: FRAUD_TYPES,
        lastUpdated: new Date().toISOString(),
        totalRecords: totalReports,
      },
    };

    return res.status(200).json({
      success: true,
      data: analyticsData,
    });
  } catch (error) {
    console.error('❌ Analytics API error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
    });

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics data',
      error:
        process.env.NODE_ENV === 'development'
          ? error.message
          : 'Internal server error',
      details:
        process.env.NODE_ENV === 'development'
          ? {
              type: error.name,
              message: error.message,
            }
          : undefined,
    });
  }
}
