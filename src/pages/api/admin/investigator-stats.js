import { connectToDatabase } from '../../../lib/mongodb';
import { verifyToken } from '../../../lib/auth';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    // Verify admin authentication
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ message: 'Authorization token required' });
    }

    const decoded = verifyToken(token);
    if (!decoded || !['admin', 'superadmin'].includes(decoded.role)) {
      return res.status(403).json({ message: 'Admin access required' });
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Debug: Check a sample report to understand the structure
    const sampleReport = await db
      .collection('fraud_reports')
      .findOne(
        {},
        {
          projection: {
            assignedTo: 1,
            investigatorId: 1,
            status: 1,
            type: 1,
            fraudType: 1,
          },
        }
      );
    console.log('Sample report structure:', sampleReport);

    // Get all investigators
    const investigators = await db
      .collection('users')
      .find(
        { role: 'investigator' },
        { projection: { _id: 1, firstName: 1, lastName: 1, email: 1 } }
      )
      .toArray();

    console.log('Found investigators:', investigators.length);

    // Get case statistics for each investigator
    const stats = {};

    for (const investigator of investigators) {
      const investigatorId = investigator._id;

      console.log(
        `Checking cases for investigator: ${investigator.firstName} ${investigator.lastName} (ID: ${investigatorId})`
      );

      // Get total assigned cases - using correct collection name and ObjectId format
      const totalCases = await db.collection('fraud_reports').countDocuments({
        assignedTo: investigatorId,
      });

      console.log(`Total cases found: ${totalCases}`);

      // Get open cases (pending, under_review, in_progress, assigned)
      const openCases = await db.collection('fraud_reports').countDocuments({
        assignedTo: investigatorId,
        status: { $in: ['pending', 'under_review', 'in_progress', 'assigned'] },
      });

      console.log(`Open cases found: ${openCases}`);

      // Get most recent case
      const recentCaseDoc = await db
        .collection('fraud_reports')
        .findOne(
          { assignedTo: investigatorId },
          {
            sort: { createdAt: -1 },
            projection: { type: 1, fraudType: 1, createdAt: 1 },
          }
        );

      const recentCase = recentCaseDoc
        ? `${
            recentCaseDoc.fraudType || recentCaseDoc.type || 'Unknown'
          } (${new Date(recentCaseDoc.createdAt).toLocaleDateString()})`
        : 'No cases assigned';

      stats[investigatorId.toString()] = {
        totalCases,
        openCases,
        recentCase,
        investigatorName: `${investigator.firstName} ${investigator.lastName}`,
      };
    }

    res.status(200).json({
      success: true,
      data: stats,
      message: 'Investigator statistics retrieved successfully',
    });
  } catch (error) {
    console.error('Error fetching investigator stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}
