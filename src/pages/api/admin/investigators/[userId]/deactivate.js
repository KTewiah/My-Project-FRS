import { connectToDatabase } from '../../../../../lib/mongodb';
import { getUserFromRequest } from '../../../../../lib/auth';
import { ObjectId } from 'mongodb';

// Helper: verify admin access
const verifyAdminAccess = (req) => {
  const user = getUserFromRequest(req);
  if (user && ['admin', 'superadmin'].includes(user.role)) {
    return user;
  }
  // Fallback to x-admin-auth header
  const adminAuth = req.headers['x-admin-auth'];
  if (!adminAuth) return null;
  try {
    const parsedAuth = JSON.parse(adminAuth);
    const expires = new Date(parsedAuth.expires);
    const now = new Date();
    if (
      expires > now &&
      parsedAuth.user &&
      ['admin', 'superadmin'].includes(parsedAuth.user.role)
    ) {
      return parsedAuth.user;
    }
    return null;
  } catch (error) {
    return null;
  }
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res
      .status(405)
      .json({ success: false, message: 'Method not allowed' });
  }

  // Verify admin authentication
  const admin = verifyAdminAccess(req);
  if (!admin) {
    return res
      .status(401)
      .json({ success: false, message: 'Admin authentication required' });
  }

  const { userId } = req.query;
  if (!userId || !ObjectId.isValid(userId)) {
    return res
      .status(400)
      .json({ success: false, message: 'Valid user ID is required' });
  }

  try {
    const { db } = await connectToDatabase();
    const result = await db
      .collection('users')
      .updateOne(
        { _id: new ObjectId(userId), role: 'investigator' },
        { $set: { isActive: false, updatedAt: new Date() } }
      );
    if (result.matchedCount === 0) {
      return res
        .status(404)
        .json({ success: false, message: 'Investigator not found' });
    }
    // Log the deactivation action
    await db.collection('admin_actions').insertOne({
      adminId: new ObjectId(admin.userId || admin.id),
      action: 'deactivate_investigator',
      targetUserId: new ObjectId(userId),
      timestamp: new Date(),
      details: { resetBy: admin.email },
    });
    res
      .status(200)
      .json({
        success: true,
        message: 'Investigator deactivated successfully',
      });
  } catch (error) {
    console.error('Error deactivating investigator:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
}
