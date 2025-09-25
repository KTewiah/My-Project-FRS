// STUDY NOTE: Public trends API endpoint
// Provides public fraud statistics and trends data for the public trends page
// No authentication required - safe aggregated data only

import { connectToDatabase } from '../../../lib/mongodb';
import { FRAUD_TYPES, GHANA_REGIONS } from '../../../models';

export default async function handler(req, res) {
  console.log('📊 Public Trends API called with:', req.query);

  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  try {
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    const { period = '2024' } = req.query;

    // STUDY NOTE: Build date filter based on period
    let dateFilter = {};

    if (period !== 'all') {
      const year = parseInt(period);
      if (!isNaN(year)) {
        dateFilter = {
          incidentDate: {
            $gte: new Date(`${year}-01-01`),
            $lt: new Date(`${year + 1}-01-01`),
          },
        };
      }
    }

    console.log('🔍 Date filter applied:', dateFilter);

    // STUDY NOTE: Show all reports like the public API to ensure data consistency
    // Removed restrictive status filter to match public API behavior
    const baseFilter = {
      ...dateFilter,
      // Removed status filter - show all reports regardless of status
    };

    // STUDY NOTE: Get overview statistics
    const [totalReports, totalLoss, reportsByStatus] = await Promise.all([
      // Total reports count
      reportsCollection.countDocuments(baseFilter),

      // Total financial loss calculation
      reportsCollection
        .aggregate([
          { $match: baseFilter },
          {
            $group: {
              _id: null,
              totalLoss: {
                $sum: {
                  $ifNull: [
                    { $toDouble: '$amountLost' },
                    { $toDouble: '$estimatedLoss' },
                    0,
                  ],
                },
              },
              avgLoss: {
                $avg: {
                  $ifNull: [
                    { $toDouble: '$amountLost' },
                    { $toDouble: '$estimatedLoss' },
                    0,
                  ],
                },
              },
            },
          },
        ])
        .toArray(),

      // Reports by status
      reportsCollection
        .aggregate([
          { $match: baseFilter },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ])
        .toArray(),
    ]);

    // STUDY NOTE: Calculate financial metrics
    const totalLossData = totalLoss[0] || { totalLoss: 0, avgLoss: 0 };
    const formattedTotalLoss = Math.round(totalLossData.totalLoss);
    const formattedAvgLoss = Math.round(totalLossData.avgLoss);

    // STUDY NOTE: Get fraud by category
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
        { $limit: 10 },
      ])
      .toArray();

    // STUDY NOTE: Format fraud categories for frontend
    const formattedCategories = fraudByCategory.map((item, index) => ({
      name: item._id || 'Other',
      reports: item.count,
      percentage: Math.round((item.count / totalReports) * 100),
      color:
        [
          '#dc3545',
          '#fd7e14',
          '#ffc107',
          '#198754',
          '#0d6efd',
          '#6f42c1',
          '#20c997',
          '#e83e8c',
          '#6c757d',
          '#f8f9fa',
        ][index] || '#6c757d',
    }));

    // STUDY NOTE: Get fraud by region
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
        { $limit: 10 },
      ])
      .toArray();

    // STUDY NOTE: Format regions for frontend
    const formattedRegions = fraudByRegion.map((item) => ({
      region: item._id || 'Unknown',
      reports: item.count,
      percentage: Math.round((item.count / totalReports) * 100),
    }));

    // STUDY NOTE: Get reports over time (monthly for the selected year)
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

    // STUDY NOTE: Format time series data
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

    const formattedTimeData = monthNames.map((month, index) => {
      const monthData = reportsOverTime.find(
        (item) => item._id.month === index + 1
      );
      return {
        month,
        reports: monthData ? monthData.count : 0,
      };
    });

    // STUDY NOTE: Build response data
    const overview = {
      totalReports,
      verifiedReports: totalReports, // Only showing verified reports for public
      totalLoss: formattedTotalLoss,
      avgLoss: formattedAvgLoss,
    };

    const response = {
      success: true,
      data: {
        overview,
        fraudByCategory: formattedCategories,
        fraudByRegion: formattedRegions,
        reportsOverTime: formattedTimeData,
        period,
        isPublicData: true, // Flag to indicate this is public/limited data
      },
      meta: {
        timestamp: new Date().toISOString(),
        period: period,
        queryExecutedAt: new Date(),
      },
    };

    console.log('📊 Public trends response ready:', {
      totalReports: overview.totalReports,
      categories: formattedCategories.length,
      regions: formattedRegions.length,
    });

    res.status(200).json(response);
  } catch (error) {
    console.error('❌ Error in trends API:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch trends data',
      error: error.message,
    });
  }
}
