// STUDY NOTE: Individual report management API endpoint
// Handles updating and retrieving individual fraud reports

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import jwt from 'jsonwebtoken';

const JWT_SECRET =
  process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// STUDY NOTE: Helper function to verify JWT token
const verifyToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

// STUDY NOTE: Alternative admin verification using localStorage format
const verifyAdminSession = (req) => {
  // For current localStorage-based admin auth, we'll check a custom header
  const adminAuth = req.headers['x-admin-auth'];
  if (!adminAuth) return null;

  try {
    const parsedAuth = JSON.parse(adminAuth);
    const expires = new Date(parsedAuth.expires);
    const now = new Date();

    if (expires > now && parsedAuth.user && parsedAuth.user.role === 'admin') {
      return parsedAuth.user;
    }
    return null;
  } catch (error) {
    return null;
  }
};

export default async function handler(req, res) {
  try {
    const { id } = req.query;

    // Validate ObjectId
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid report ID',
      });
    }

    const { db } = await connectToDatabase();
    const reportsCollection = db.collection('fraud_reports');

    if (req.method === 'GET') {
      // STUDY NOTE: Get individual report details - support both auth methods
      const user = verifyToken(req) || verifyAdminSession(req);

      // Require authentication for individual report access
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      const report = await reportsCollection.findOne({
        _id: new ObjectId(id),
      });

      if (!report) {
        return res.status(404).json({
          success: false,
          message: 'Report not found',
        });
      }

      // STUDY NOTE: Check access permissions
      const isAdmin = user.role === 'admin' || user.role === 'investigator';
      const isOwner =
        report.reporterId && report.reporterId.toString() === user.userId;

      if (!isAdmin && !isOwner) {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
        });
      }

      // STUDY NOTE: Remove sensitive fields for non-admin users
      if (!isAdmin) {
        const { ipAddress, userAgent, investigationNotes, ...publicReport } =
          report;
        return res.status(200).json({
          success: true,
          data: publicReport,
        });
      }

      return res.status(200).json({
        success: true,
        data: report,
      });
    } else if (req.method === 'PATCH') {
      // STUDY NOTE: Update report (admin only) - support both auth methods
      const user = verifyToken(req) || verifyAdminSession(req);

      if (!user || (user.role !== 'admin' && user.role !== 'investigator')) {
        return res.status(403).json({
          success: false,
          message: 'Admin access required',
        });
      }

      const { status, priority, assignedTo, investigationNotes } = req.body;

      // STUDY NOTE: Build update object
      const updateData = {
        updatedAt: new Date(),
      };

      if (status) {
        updateData.status = status;
        if (status === 'verified') {
          updateData.verifiedAt = new Date();
        } else if (status === 'closed' || status === 'rejected') {
          updateData.closedAt = new Date();
        }
      }

      if (priority) updateData.priority = priority;
      if (assignedTo) updateData.assignedTo = assignedTo;

      if (investigationNotes) {
        const newNote = {
          id: new ObjectId(),
          note: investigationNotes,
          addedBy: user.userId,
          addedAt: new Date(),
        };
        updateData.$push = { investigationNotes: newNote };
      }

      // STUDY NOTE: Update the report
      const result = await reportsCollection.updateOne(
        { _id: new ObjectId(id) },
        updateData.$push ? updateData : { $set: updateData }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'Report not found',
        });
      }

      if (result.modifiedCount === 0) {
        return res.status(400).json({
          success: false,
          message: 'No changes made to the report',
        });
      }

      // STUDY NOTE: Get updated report
      const updatedReport = await reportsCollection.findOne({
        _id: new ObjectId(id),
      });

      return res.status(200).json({
        success: true,
        message: 'Report updated successfully',
        data: updatedReport,
      });
    } else if (req.method === 'DELETE') {
      // STUDY NOTE: Delete report (admin only) - support both auth methods
      const user = verifyToken(req) || verifyAdminSession(req);

      if (!user || user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Admin access required',
        });
      }

      const result = await reportsCollection.deleteOne({
        _id: new ObjectId(id),
      });

      if (result.deletedCount === 0) {
        return res.status(404).json({
          success: false,
          message: 'Report not found',
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Report deleted successfully',
      });
    } else {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error) {
    console.error('Report API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
