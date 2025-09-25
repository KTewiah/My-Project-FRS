// API endpoint to get available years with fraud reports
import { connectToDatabase } from '../../../lib/mongodb';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  try {
    // Connect to MongoDB
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // Get distinct years from fraud reports using MongoDB aggregation
    const years = await reportsCollection
      .aggregate([
        {
          $match: {
            incidentDate: { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: { $year: '$incidentDate' },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { _id: -1 }, // Sort years in descending order (newest first)
        },
        {
          $project: {
            year: '$_id',
            count: 1,
            _id: 0,
          },
        },
      ])
      .toArray();

    // Format years as strings
    const availableYears = years.map((item) => ({
      year: item.year.toString(),
      count: item.count,
    }));

    const response = {
      success: true,
      data: {
        years: availableYears,
        totalYears: availableYears.length,
      },
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching available years:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch available years',
      error: error.message,
    });
  }
}
