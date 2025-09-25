// API endpoint to update case status (admin action)
import { connectToDatabase } from '../../../lib/mongodb';
import { getUserFromRequest } from '../../../lib/auth';
import { ObjectId } from 'mongodb';

export default async function handler(req, res) {
  if (req.method !== 'PATCH') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed' });
  }

  try {
    const admin = getUserFromRequest(req);
    if (!admin || !['admin', 'superadmin'].includes(admin.role)) {
      return res
        .status(401)
        .json({ success: false, message: 'Admin authentication required' });
    }

    const { caseId, status } = req.body;
    console.log('PATCH /api/admin/update-case-status received:', {
      caseId,
      status,
    });
    if (!caseId || !status) {
      return res
        .status(400)
        .json({ success: false, message: 'Case ID and status required' });
    }

    const { db } = await connectToDatabase();
    const result = await db
      .collection('fraud_reports')
      .updateOne(
        { _id: new ObjectId(caseId) },
        { $set: { status, updatedAt: new Date() } }
      );
    console.log('Update result:', result);

    if (result.modifiedCount === 1) {
      return res
        .status(200)
        .json({ success: true, message: 'Case status updated' });
    } else {
      return res.status(404).json({
        success: false,
        message: 'Case not found or not updated',
        debug: { caseId, result },
      });
    }
  } catch (error) {
    console.error('Error updating case status:', error);
    return res
      .status(500)
      .json({ success: false, message: 'Internal server error' });
  }
}
