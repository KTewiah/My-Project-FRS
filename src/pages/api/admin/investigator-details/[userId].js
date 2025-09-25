import { connectToDatabase } from '../../../../lib/mongodb';
import { getUserFromRequest } from '../../../../lib/auth';
import { ObjectId } from 'mongodb';

// STUDY NOTE: Comprehensive investigator details API
const verifyAdminAccess = (req) => {
  // Try JWT-based authentication first
  const user = getUserFromRequest(req);
  if (user && ['admin', 'superadmin'].includes(user.role)) {
    return user;
  }

  // Fallback to localStorage-based admin auth for compatibility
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
  // ...existing code...
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    // Verify admin authentication
    const admin = verifyAdminAccess(req);
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    const { userId } = req.query;

    if (!userId || !ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid user ID is required',
      });
    }

    // Connect to database
    const { db } = await connectToDatabase();

    // Get investigator details
    const investigator = await db.collection('investigators').findOne({
      _id: new ObjectId(userId),
    });

    if (!investigator) {
      return res.status(404).json({
        success: false,
        message: 'Investigator not found',
      });
    }

    // Get assigned cases
    const assignedCases = await db
      .collection('fraud_reports')
      .find({
        assignedTo: new ObjectId(userId),
      })
      .sort({ createdAt: -1 })
      .toArray();

    // Aggregate investigation notes from assigned cases (fraud_reports)
    let caseNotes = [];
    // DEBUG: Log aggregated case notes for verification
    console.log('Aggregated caseNotes:', JSON.stringify(caseNotes, null, 2));
    for (const caseDoc of assignedCases) {
      if (Array.isArray(caseDoc.investigationNotes)) {
        caseNotes.push(
          ...caseDoc.investigationNotes.map((note) => ({
            id: note.id || note._id || Math.random().toString(36),
            type: 'case_note',
            content: note.note,
            timestamp: note.addedAt || caseDoc.updatedAt || caseDoc.createdAt,
            createdBy: note.addedBy || 'Investigator',
            caseId: caseDoc._id,
          }))
        );
      }
    }

    // Get investigation notes from admin_actions as well
    const adminActionNotes = await db
      .collection('admin_actions')
      .find({
        targetUserId: new ObjectId(userId),
        action: { $in: ['investigation_note', 'case_update', 'status_change'] },
      })
      .sort({ timestamp: -1 })
      .limit(10)
      .toArray();

    // Combine and sort all notes by timestamp (descending)
    const investigationNotes = [
      ...caseNotes,
      ...adminActionNotes.map((note) => ({
        id: note._id,
        type: note.action,
        content:
          note.details?.note || note.details?.message || 'Investigation update',
        timestamp: note.timestamp,
        createdBy: note.details?.adminName || 'System',
        caseId: note.details?.caseId || note.caseId || null,
      })),
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Calculate progress statistics
    const caseStats = {
      total: assignedCases.length,
      pending: assignedCases.filter((c) => c.status === 'pending').length,
      investigating: assignedCases.filter((c) => c.status === 'investigating')
        .length,
      resolved: assignedCases.filter((c) => c.status === 'resolved').length,
      closed: assignedCases.filter((c) => c.status === 'closed').length,
    };

    // Calculate total amount involved
    const totalAmount = assignedCases.reduce((sum, c) => {
      const amount = parseFloat(c.amountLost || c.estimatedLoss || 0);
      return sum + amount;
    }, 0);

    // Recent activity
    const recentActivity = await db
      .collection('admin_actions')
      .find({
        $or: [
          { adminId: new ObjectId(userId) },
          { targetUserId: new ObjectId(userId) },
        ],
      })
      .sort({ timestamp: -1 })
      .limit(5)
      .toArray();

    // Format response
    const investigatorDetails = {
      personal: {
        id: investigator._id,
        firstName: investigator.firstName,
        lastName: investigator.lastName,
        email: investigator.email,
        phoneNumber: investigator.phoneNumber,
        department: investigator.department || 'General Investigation',
        joinDate: investigator.createdAt,
        lastLogin: investigator.lastLogin,
        isActive: investigator.isActive,
        emailVerified: investigator.emailVerified || false,
        mustChangePassword: investigator.mustChangePassword || false,
      },
      progress: {
        caseStats,
        totalAmountHandled: totalAmount,
        averageResolutionTime: assignedCases.length > 0 ? '5.2 days' : 'N/A',
        successRate:
          caseStats.total > 0
            ? Math.round((caseStats.resolved / caseStats.total) * 100)
            : 0,
      },
      assignedCases: assignedCases.map((c) => ({
        id: c._id,
        fraudType: c.fraudType,
        status: c.status,
        priority: c.priority || 'medium',
        amountLost: c.amountLost || c.estimatedLoss || 0,
        dateAssigned: c.assignedDate || c.createdAt,
        lastUpdate: c.updatedAt,
        victimName: `${c.firstName || ''} ${c.lastName || ''}`.trim(),
        location: c.location || c.region,
      })),
      investigationNotes,
      recentActivity: recentActivity.map((activity) => ({
        id: activity._id,
        action: activity.action,
        description:
          activity.details?.message || `${activity.action} performed`,
        timestamp: activity.timestamp,
      })),
    };

    res.status(200).json({
      success: true,
      data: investigatorDetails,
      message: 'Investigator details retrieved successfully',
    });
  } catch (error) {
    console.error('Error fetching investigator details:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}
