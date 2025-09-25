// Public analytics API endpoint for homepage
// Provides basic fraud statistics without authentication requirements

import { connectToDatabase } from '../../../lib/database';
import { FraudReport } from '../../../models/mongoose-schemas';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  try {
    await connectToDatabase();

    // Get all reports by default instead of filtering by current year
    // This ensures we show actual data on the homepage
    const dateFilter = {}; // No date filtering - show all reports

    // If you want to filter by a specific period, you can add query parameters
    const { period } = req.query;

    if (period && period !== 'all') {
      const year = parseInt(period);
      if (!isNaN(year)) {
        const startDate = new Date(year, 0, 1);
        const endDate = new Date(year + 1, 0, 1);
        dateFilter.incidentDate = {
          $gte: startDate,
          $lt: endDate,
        };
      }
    }

    // Get basic statistics
    const totalReports = await FraudReport.countDocuments(dateFilter);

    // Get fraud types distribution (top 5)
    const fraudTypeStats = await FraudReport.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$fraudType',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $project: {
          type: '$_id',
          count: 1,
          _id: 0,
        },
      },
    ]);

    // Get status distribution
    const statusStats = await FraudReport.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          status: '$_id',
          count: 1,
          _id: 0,
        },
      },
    ]);

    // Get regional distribution (top 5)
    const regionalStats = await FraudReport.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$region',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $project: {
          region: '$_id',
          count: 1,
          _id: 0,
        },
      },
    ]);

    // Get recent trends (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const trendsData = await FraudReport.aggregate([
      {
        $match: {
          incidentDate: { $gte: sixMonthsAgo },
        },
      },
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
      {
        $project: {
          month: '$_id.month',
          year: '$_id.year',
          count: 1,
          _id: 0,
        },
      },
    ]);

    // Format month names for trends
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

    const formattedTrends = trendsData.map((item) => ({
      period: `${monthNames[item.month - 1]} ${item.year}`,
      count: item.count,
    }));

    const analyticsData = {
      totalReports,
      currentYear: new Date().getFullYear(),
      period: period || 'all',
      fraudTypes: fraudTypeStats.map((item) => ({
        type: item.type || 'Unknown',
        count: item.count,
      })),
      statusDistribution: statusStats,
      regionalDistribution: regionalStats.map((item) => ({
        region: item.region || 'Unknown',
        count: item.count,
      })),
      trends: formattedTrends,
      lastUpdated: new Date().toISOString(),
    };

    return res.status(200).json({
      success: true,
      data: analyticsData,
    });
  } catch (error) {
    console.error('Analytics API Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while fetching analytics data',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}
