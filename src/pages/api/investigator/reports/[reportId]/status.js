// STUDY NOTE: Investigator Report Status Update API
// Handles status updates for reports with investigation tracking

import { connectToDatabase } from '../../../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { getUserFromRequest } from '../../../../../lib/auth';

// Helper function to verify investigator access
const verifyInvestigatorAccess = (req) => {
  const user = getUserFromRequest(req);
  if (user && user.role === 'investigator') {
    return user;
  }
  return null;
};

export default async function handler(req, res) {
  const { reportId } = req.query;

  if (req.method !== 'PATCH') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use PATCH.',
    });
  }

  try {
    // Verify investigator authentication
    const investigator = verifyInvestigatorAccess(req);
    if (!investigator) {
      return res.status(401).json({
        success: false,
        message: 'Investigator authentication required',
      });
    }

    // Validate report ID
    if (!ObjectId.isValid(reportId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid report ID format',
      });
    }

    const { status, investigationNotes, priority } = req.body;

    // Validate status
    const validStatuses = [
      'assigned',
      'under_review',
      'investigating',
      'completed',
      'closed',
      'rejected',
    ];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message:
          'Valid status is required. Options: ' + validStatuses.join(', '),
      });
    }

    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    // Verify report is assigned to this investigator
    const existingReport = await reportsCollection.findOne({
      _id: new ObjectId(reportId),
      assignedTo: new ObjectId(investigator.id), // FIXED: Use investigator.id
    });

    if (!existingReport) {
      return res.status(404).json({
        success: false,
        message: 'Report not found or not assigned to you',
      });
    }

    // Build update object
    const updateData = {
      status: status,
      updatedAt: new Date(),
    };

    if (priority) {
      updateData.priority = priority;
    }

    if (investigationNotes) {
      updateData.investigationNotes = investigationNotes;
    }

    // Add completion timestamp for completed/closed reports
    if (status === 'completed' || status === 'closed') {
      updateData.completedAt = new Date();
    }

    // Create investigation history entry
    const historyEntry = {
      timestamp: new Date(),
      investigatorId: new ObjectId(investigator.id), // FIXED: Use investigator.id
      investigatorName: `${investigator.firstName} ${investigator.lastName}`,
      action: 'status_changed',
      oldStatus: existingReport.status,
      newStatus: status,
    };

    if (investigationNotes) {
      historyEntry.note = investigationNotes;
    }

    if (priority && priority !== existingReport.priority) {
      historyEntry.priorityChange = {
        from: existingReport.priority,
        to: priority,
      };
    }

    // Update the report
    const result = await reportsCollection.updateOne(
      { _id: new ObjectId(reportId) },
      {
        $set: updateData,
        $push: {
          investigationHistory: historyEntry,
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Report not found',
      });
    }

    // Get updated report
    const updatedReport = await reportsCollection.findOne({
      _id: new ObjectId(reportId),
    });

    return res.status(200).json({
      success: true,
      message: `Report status updated to ${status.replace('_', ' ')}`,
      data: updatedReport,
    });
  } catch (error) {
    console.error('Status update API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
