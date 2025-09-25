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

    // STUDY NOTE: Get basic statistics
    const totalReports = await FraudReport.countDocuments(baseFilter);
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

    // STUDY NOTE: Get fraud reports by category
    const fraudByCategory = await FraudReport.aggregate([
      { $match: baseFilter },
      {
        $group: {
          _id: '$fraudType',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // STUDY NOTE: Get fraud reports by region
    const fraudByRegion = await FraudReport.aggregate([
      { $match: baseFilter },
      {
        $group: {
          _id: '$region',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // STUDY NOTE: Get reports over time (monthly for the selected year) using incident date
    const reportsOverTime = await FraudReport.aggregate([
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
    ]);

    // STUDY NOTE: Get recent activity (sorted by incident date)
    const recentActivity = await FraudReport.find(baseFilter)
      .sort({ incidentDate: -1 })
      .limit(10)
      .select('fraudType region incidentDate createdAt status');

    // STUDY NOTE: Prepare response data
    const analyticsData = {
      period,
      region: region || 'all',
      overview: {
        totalReports,
        pendingReports,
        verifiedReports,
        rejectedReports: totalReports - pendingReports - verifiedReports,
        totalLoss: 0, // We'll implement this later
        avgLoss: 0, // We'll implement this later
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
        date: report.createdAt,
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
    console.error('Analytics API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}
