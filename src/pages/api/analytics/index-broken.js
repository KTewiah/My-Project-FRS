// STUDY NOTE: Analytics API endpoint
// Provides fraud statistics and trends data for the dashboard

import { connectToDatabase } from '../../../lib/database';
import { FraudReport } from '../../../models/mongoose-schemas';
import { FRAUD_TYPES, GHANA_REGIONS } from '../../../models';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  try {
    await connectToDatabase();

    // STUDY NOTE: Get query parameters for filtering
    const { period = new Date().getFullYear().toString(), region = null } =
      req.query;

    // STUDY NOTE: Build date filter based on period using incident date
    let dateFilter = {};
    const currentYear = new Date().getFullYear();

    if (period === 'all') {
      // No date filter for all time
    } else {
      // Parse the year from the period parameter
      const year = parseInt(period);
      if (!isNaN(year)) {
        // Filter for specific year by incident date (when fraud actually occurred)
        // This provides more accurate trend analysis by actual fraud occurrence
        dateFilter = {
          incidentDate: {
            $gte: new Date(year, 0, 1),
            $lt: new Date(year + 1, 0, 1),
          },
        };
      } else {
        // Default to current year if parsing fails
        dateFilter = {
          incidentDate: {
            $gte: new Date(currentYear, 0, 1),
            $lt: new Date(currentYear + 1, 0, 1),
          },
        };
      }
    }

    // STUDY NOTE: Add region filter if specified
    const baseFilter = { ...dateFilter };
    if (region && GHANA_REGIONS.includes(region)) {
      baseFilter.region = region;
    }

    // STUDY NOTE: Get total statistics using Mongoose
    const totalReportsCount = await FraudReport.countDocuments(baseFilter);
    const pendingReports = await FraudReport.countDocuments({
      ...baseFilter,
      $or: [
        { status: 'pending' },
        { status: null },
        { status: { $exists: false } },
        { status: { $nin: ['verified', 'rejected', 'under_review'] } },
      ],
    });
    const verifiedReports = await FraudReport.countDocuments({
      ...baseFilter,
      status: 'verified',
    });
    const rejectedReports = await FraudReport.countDocuments({
      ...baseFilter,
      status: 'rejected',
    });

    const totalStats = [
      {
        _id: null,
        totalReports: totalReportsCount,
        pendingReports,
        verifiedReports,
        rejectedReports,
        totalLoss: 0, // We'll calculate this separately if needed
      },
    ];
    // STUDY NOTE: Get fraud reports by category using Mongoose
    const fraudByCategory = await FraudReport.aggregate([
      { $match: baseFilter },
      {
        $group: {
          _id: '$fraudType',
          reports: { $sum: 1 },
          totalAmount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$amountLost', null] },
                    { $ne: ['$amountLost', ''] },
                    { $gt: ['$amountLost', 0] },
                  ],
                },
                { $toDouble: '$amountLost' },
                0,
              ],
            },
          },
        },
      },
      {
        $project: {
          name: '$_id',
          reports: 1,
          totalAmount: 1,
          _id: 0,
        },
      },
      { $sort: { reports: -1 } },
    ]);

    // STUDY NOTE: Calculate percentages and add colors
    const totalReports = totalStats[0]?.totalReports || 0;
    const enrichedFraudByCategory = fraudByCategory.map((item) => ({
      ...item,
      percentage:
        totalReports > 0 ? Math.round((item.reports / totalReports) * 100) : 0,
      color: FRAUD_TYPES[item.name]?.color || '#6c757d',
    }));

    // STUDY NOTE: Get fraud reports by region
    const fraudByRegion = await reportsCollection
      .aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: '$region',
            reports: { $sum: 1 },
            totalAmount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$amountLost', null] },
                      { $ne: ['$amountLost', ''] },
                      { $gt: ['$amountLost', 0] },
                    ],
                  },
                  { $toDouble: '$amountLost' },
                  0,
                ],
              },
            },
          },
        },
        {
          $project: {
            region: '$_id',
            reports: 1,
            totalAmount: 1,
            _id: 0,
          },
        },
        { $sort: { reports: -1 } },
      ])
      .toArray();

    // STUDY NOTE: Add percentages to regional data
    const enrichedFraudByRegion = fraudByRegion.map((item) => ({
      ...item,
      percentage:
        totalReports > 0 ? Math.round((item.reports / totalReports) * 100) : 0,
    }));

    // STUDY NOTE: Get reports over time (monthly for the year) using incident date
    const reportsOverTime = await reportsCollection
      .aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: {
              year: { $year: '$incidentDate' },
              month: { $month: '$incidentDate' },
            },
            reports: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ])
      .toArray();

    // STUDY NOTE: Format monthly data
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    const formattedReportsOverTime = reportsOverTime.map((item) => ({
      month: monthNames[item._id.month - 1],
      year: item._id.year,
      reports: item.reports,
    }));

    // STUDY NOTE: Get affected regions count
    const affectedRegions = await reportsCollection.distinct(
      'region',
      baseFilter
    );

    // STUDY NOTE: Find top fraud type
    const topFraudType = enrichedFraudByCategory[0];

    // STUDY NOTE: Calculate growth rate (compare with previous period)
    let growthRate = '+0%';
    if (period !== 'all') {
      const year = parseInt(period) || currentYear;
      const previousYearFilter = {
        createdAt: {
          $gte: new Date(year - 1, 0, 1),
          $lt: new Date(year, 0, 1),
        },
      };

      const previousYearStats = await reportsCollection
        .aggregate([
          { $match: previousYearFilter },
          { $group: { _id: null, totalReports: { $sum: 1 } } },
        ])
        .toArray();

      const currentTotal = totalStats[0]?.totalReports || 0;
      const previousTotal = previousYearStats[0]?.totalReports || 0;

      if (previousTotal > 0) {
        const growth = ((currentTotal - previousTotal) / previousTotal) * 100;
        growthRate = `${growth >= 0 ? '+' : ''}${Math.round(growth)}%`;
      }
    }

    // STUDY NOTE: Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentActivity = await reportsCollection
      .aggregate([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo },
          },
        },
        {
          $group: {
            _id: null,
            recentReports: { $sum: 1 },
            recentVerified: {
              $sum: { $cond: [{ $eq: ['$status', 'verified'] }, 1, 0] },
            },
          },
        },
      ])
      .toArray();

    // STUDY NOTE: Compile analytics response
    const analyticsData = {
      // Overview statistics
      totalReports: totalStats[0]?.totalReports || 0,
      pendingReports: totalStats[0]?.pendingReports || 0,
      verifiedReports: totalStats[0]?.verifiedReports || 0,
      affectedRegions: affectedRegions.length,
      topFraudType: topFraudType?.name || 'N/A',
      growthRate,

      // Financial impact
      totalAmountLost: totalStats[0]?.totalAmountLost || 0,
      avgAmountLost: Math.round(totalStats[0]?.avgAmountLost || 0),

      // Chart data
      fraudByCategory: enrichedFraudByCategory,
      fraudByRegion: enrichedFraudByRegion,
      reportsOverTime: formattedReportsOverTime,

      // Recent activity
      recentActivity: {
        reports: recentActivity[0]?.recentReports || 0,
        verified: recentActivity[0]?.recentVerified || 0,
      },

      // Metadata
      period,
      region: region || 'All Regions',
      generatedAt: new Date(),
      dataSource: 'fraud_reports_collection',
    };

    return res.status(200).json({
      success: true,
      data: analyticsData,
    });
  } catch (error) {
    console.error('Analytics API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate analytics data',
    });
  }
}
