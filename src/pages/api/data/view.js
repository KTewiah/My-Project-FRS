// Endpoint to view all stored data from MongoDB database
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

    // Get collections
    const usersCollection = db.collection('users');
    const reportsCollection = db.collection('fraud_reports');
    const tipsCollection = db.collection('safety_tips');

    // Fetch users (without passwords)
    const users = await usersCollection
      .find(
        {},
        {
          projection: {
            password: 0, // Exclude password field
          },
        }
      )
      .toArray();

    // Fetch reports
    const reports = await reportsCollection.find({}).toArray();

    // Fetch tips
    const tips = await tipsCollection.find({}).toArray();

    // Count evidence files across all reports
    const evidenceFiles = [];
    reports.forEach((report) => {
      if (report.evidenceFiles && Array.isArray(report.evidenceFiles)) {
        report.evidenceFiles.forEach((file) => {
          evidenceFiles.push({
            ...file,
            reportId: report._id,
            reportNumber: report.reportNumber,
            reportTitle: report.title,
            reportFraudType: report.fraudType,
            reporterName: report.reporterName,
            reportCreatedAt: report.createdAt,
          });
        });
      }
    });

    const response = {
      success: true,
      data: {
        users: users.map((user) => ({
          _id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          role: user.role,
          createdAt: user.createdAt,
        })),
        reports: reports.map((report) => ({
          _id: report._id,
          reportNumber: report.reportNumber,
          fraudType: report.fraudType,
          title: report.title,
          description: report.description,
          region: report.region,
          city: report.city,
          amountLost: report.amountLost,
          currency: report.currency,
          incidentDate: report.incidentDate,
          reporterName: report.reporterName,
          reporterPhone: report.reporterPhone,
          submittedAt: report.submittedAt || report.createdAt,
          createdAt: report.createdAt,
          status: report.status,
          fraudSpecificData: report.fraudSpecificData || {}, // Include dynamic fields
          evidence: report.evidence || [], // Include evidence files
          evidenceFiles: report.evidenceFiles || [], // Include file metadata
        })),
        tips: tips.map((tip) => ({
          _id: tip._id,
          title: tip.title,
          description: tip.description,
          category: tip.category,
          content: tip.content,
          icon: tip.icon,
          priority: tip.priority,
          isActive: tip.isActive,
          views: tip.views || 0,
          likes: tip.likes || 0,
          createdAt: tip.createdAt,
          publishedAt: tip.publishedAt,
        })),
        evidenceFiles: evidenceFiles,
        counts: {
          users: users.length,
          reports: reports.length,
          tips: tips.length,
          evidenceFiles: evidenceFiles.length,
        },
      },
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching data from MongoDB:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch data from database',
      error: error.message,
    });
  }
}
