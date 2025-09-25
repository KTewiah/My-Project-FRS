// STUDY NOTE: Investigator Report Detail API
// Handles individual report management for investigators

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

  // Add connection retry wrapper
  const maxRetries = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await handleReportDetailsWithRetry(req, res, reportId, attempt);
    } catch (error) {
      lastError = error;
      console.error(
        `Report details API attempt ${attempt}/${maxRetries} failed:`,
        error.message
      );

      // If it's a connection error and we have retries left, wait and try again
      if (
        attempt < maxRetries &&
        (error.message.includes('Database server unreachable') ||
          error.message.includes('connection') ||
          error.message.includes('timeout'))
      ) {
        console.log(`Retrying report details API in ${attempt * 1000}ms...`);
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        continue;
      }

      throw error;
    }
  }

  return res.status(500).json({
    success: false,
    message:
      'Database connection failed after multiple attempts. Please try again later.',
    error: lastError?.message,
  });
}

async function handleReportDetailsWithRetry(req, res, reportId, attempt) {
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

    console.log(`Report details API connection attempt ${attempt}...`);
    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    if (req.method === 'GET') {
      // Get specific report assigned to this investigator
      // FIXED: Use investigator.id instead of investigator.userId
      console.log('🔍 Individual Report API - Debug Info:', {
        reportId,
        investigatorId: investigator.id,
        investigatorEmail: investigator.email,
        query: {
          _id: new ObjectId(reportId),
          assignedTo: new ObjectId(investigator.id),
        },
      });

      const report = await reportsCollection.findOne({
        _id: new ObjectId(reportId),
        assignedTo: new ObjectId(investigator.id),
      });

      console.log('📊 Individual Report API - Result:', {
        found: !!report,
        reportId,
        investigatorId: investigator.id,
      });

      if (!report) {
        return res.status(404).json({
          success: false,
          message: 'Report not found or not assigned to you',
        });
      }

      return res.status(200).json({
        success: true,
        data: report,
      });
    } else if (req.method === 'PATCH') {
      // Update report (status, priority, investigation notes)
      const { status, priority, investigationNotes, investigationAction } =
        req.body;

      // Verify report is assigned to this investigator
      const existingReport = await reportsCollection.findOne({
        _id: new ObjectId(reportId),
        assignedTo: new ObjectId(investigator.userId),
      });

      if (!existingReport) {
        return res.status(404).json({
          success: false,
          message: 'Report not found or not assigned to you',
        });
      }

      // Build update object
      const updateData = {
        updatedAt: new Date(),
      };

      if (status) {
        updateData.status = status;
      }

      if (priority) {
        updateData.priority = priority;
      }

      if (investigationNotes) {
        updateData.investigationNotes = investigationNotes;
      }

      // Add to investigation history
      const historyEntry = {
        timestamp: new Date(),
        investigatorId: new ObjectId(investigator.id), // FIXED: Use investigator.id
        investigatorName: `${investigator.firstName} ${investigator.lastName}`,
        action: investigationAction || 'updated',
      };

      if (status && status !== existingReport.status) {
        historyEntry.statusChange = status;
        historyEntry.action = 'status_changed';
      }

      if (investigationNotes) {
        historyEntry.notes = investigationNotes;
        historyEntry.action = 'notes_added';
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
        message: 'Report updated successfully',
        data: updatedReport,
      });
    } else {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error) {
    console.error('Investigator report detail API error:', error);

    // Re-throw connection errors so the retry logic can catch them
    if (
      error.message.includes('Database server unreachable') ||
      error.message.includes('connection') ||
      error.message.includes('timeout')
    ) {
      throw error;
    }

    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message,
    });
  }
}
