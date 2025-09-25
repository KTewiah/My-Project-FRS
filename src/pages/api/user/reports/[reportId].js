// STUDY NOTE: User Report Detail API
// Allows users to view details of their own reports

import { connectToDatabase } from '../../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../../lib/auth';

export default async function handler(req, res) {
  const { reportId } = req.query;

  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  try {
    // Verify user authentication
    const user = getUserFromRequest(req);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    // Validate report ID
    if (!ObjectId.isValid(reportId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid report ID format',
      });
    }

    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // Get specific report - only if user owns it
    const report = await reportsCollection.findOne(
      {
        _id: new ObjectId(reportId),
        reporterId: new ObjectId(user.userId),
      },
      {
        projection: {
          // Include user-safe fields only
          reportNumber: 1,
          fraudType: 1,
          title: 1,
          description: 1,
          region: 1,
          city: 1,
          location: 1,
          amountLost: 1,
          currency: 1,
          status: 1,
          priority: 1,
          createdAt: 1,
          updatedAt: 1,
          assignedAt: 1,
          completedAt: 1,
          verifiedAt: 1,
          closedAt: 1,
          reportDate: 1,
          incidentDate: 1,
          evidenceFiles: 1,
          // Exclude sensitive data
          investigationNotes: 0,
          ipAddress: 0,
          userAgent: 0,
          assignedTo: 0,
          assignedBy: 0,
          investigationHistory: 0,
        },
      }
    );

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found or access denied',
      });
    }

    // Add status progression information
    const statusProgression = [];

    if (report.createdAt) {
      statusProgression.push({
        status: 'submitted',
        timestamp: report.createdAt,
        description: 'Report submitted successfully',
      });
    }

    if (report.assignedAt) {
      statusProgression.push({
        status: 'assigned',
        timestamp: report.assignedAt,
        description: 'Report assigned to investigator',
      });
    }

    if (report.status === 'under_review' && report.updatedAt) {
      statusProgression.push({
        status: 'under_review',
        timestamp: report.updatedAt,
        description: 'Investigation in progress',
      });
    }

    if (report.completedAt) {
      statusProgression.push({
        status: 'completed',
        timestamp: report.completedAt,
        description: 'Investigation completed',
      });
    }

    if (report.verifiedAt) {
      statusProgression.push({
        status: 'verified',
        timestamp: report.verifiedAt,
        description: 'Report verified by authorities',
      });
    }

    if (report.closedAt) {
      statusProgression.push({
        status: 'closed',
        timestamp: report.closedAt,
        description: 'Case closed',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        ...report,
        statusProgression,
      },
    });
  } catch (error) {
    console.error('User report detail API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
