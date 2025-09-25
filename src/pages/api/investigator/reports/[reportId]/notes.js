// STUDY NOTE: Investigator Notes API
// Handles adding investigation notes to reports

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

  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use POST.',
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

    const { note } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Note content is required',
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

    // Create investigation history entry
    const historyEntry = {
      timestamp: new Date(),
      investigatorId: new ObjectId(investigator.id),
      investigatorName: `${investigator.firstName} ${investigator.lastName}`,
      action: 'note_added',
      note: note.trim(),
    };

    // Create investigation note entry for investigationNotes array
    const noteEntry = {
      id: Math.random().toString(36).slice(2),
      note: note.trim(),
      addedAt: new Date(),
      addedBy: investigator.firstName || investigator.email || investigator.id,
    };

    // Add note to both investigationHistory and investigationNotes
    const result = await reportsCollection.updateOne(
      { _id: new ObjectId(reportId) },
      {
        $set: {
          updatedAt: new Date(),
        },
        $push: {
          investigationHistory: historyEntry,
          investigationNotes: noteEntry,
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
      message: 'Investigation note added successfully',
      data: updatedReport,
    });
  } catch (error) {
    console.error('Notes API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
