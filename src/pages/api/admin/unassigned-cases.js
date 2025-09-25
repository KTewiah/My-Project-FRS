import { connectToDatabase } from '../../../lib/mongodb';
import { getUserFromRequest } from '../../../lib/auth';
import { ObjectId } from 'mongodb';

// STUDY NOTE: Get unassigned cases for investigator assignment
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
  try {
    // Verify admin authentication
    const admin = verifyAdminAccess(req);
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    const { db } = await connectToDatabase();

    if (req.method === 'GET') {
      // Get all unassigned cases
      const unassignedCases = await db
        .collection('fraud_reports')
        .find({
          $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
          status: { $nin: ['resolved', 'closed', 'rejected'] },
        })
        .sort({ createdAt: -1 })
        .toArray();

      const formattedCases = unassignedCases.map((c) => ({
        id: c._id,
        fraudType: c.fraudType,
        status: c.status,
        priority: c.priority || 'medium',
        amountLost: c.amountLost || c.estimatedLoss || 0,
        dateReported: c.createdAt,
        victimName: `${c.firstName || ''} ${c.lastName || ''}`.trim(),
        victimEmail: c.email,
        victimPhone: c.phoneNumber,
        location: c.location || c.region,
        description: c.incidentDescription,
        urgency: c.urgencyLevel || 'medium',
      }));

      return res.status(200).json({
        success: true,
        data: formattedCases,
        total: formattedCases.length,
        message: 'Unassigned cases retrieved successfully',
      });
    } else if (req.method === 'POST') {
      // Assign cases to investigator
      const { investigatorId, caseIds, priority, notes } = req.body;

      if (!investigatorId || !ObjectId.isValid(investigatorId)) {
        return res.status(400).json({
          success: false,
          message: 'Valid investigator ID is required',
        });
      }

      if (!caseIds || !Array.isArray(caseIds) || caseIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Case IDs are required',
        });
      }

      // Validate case IDs
      const validCaseIds = caseIds.filter((id) => ObjectId.isValid(id));
      if (validCaseIds.length !== caseIds.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid case ID format',
        });
      }

      // Verify investigator exists and is active
      const investigator = await db.collection('investigators').findOne({
        _id: new ObjectId(investigatorId),
        role: 'investigator',
        isActive: true,
      });

      if (!investigator) {
        return res.status(404).json({
          success: false,
          message: 'Active investigator not found',
        });
      }

      const caseObjectIds = validCaseIds.map((id) => new ObjectId(id));
      const assignmentDate = new Date();

      // Update cases with assignment
      const updateResult = await db.collection('fraud_reports').updateMany(
        {
          _id: { $in: caseObjectIds },
          $or: [{ assignedTo: null }, { assignedTo: { $exists: false } }],
        },
        {
          $set: {
            assignedTo: new ObjectId(investigatorId),
            assignedDate: assignmentDate,
            status: 'investigating',
            priority: priority || 'medium',
            updatedAt: assignmentDate,
          },
        }
      );

      // Log the assignment activity
      await db.collection('admin_actions').insertOne({
        adminId: new ObjectId(admin.userId || admin.id),
        action: 'assign_cases',
        targetUserId: new ObjectId(investigatorId),
        timestamp: assignmentDate,
        details: {
          assignedBy: admin.email,
          investigatorName: `${investigator.firstName} ${investigator.lastName}`,
          investigatorEmail: investigator.email,
          caseIds: validCaseIds,
          casesAssigned: updateResult.modifiedCount,
          priority: priority || 'medium',
          notes: notes || '',
        },
      });

      // Create individual case assignment logs
      for (const caseId of validCaseIds) {
        await db.collection('case_logs').insertOne({
          caseId: new ObjectId(caseId),
          action: 'assigned',
          performedBy: new ObjectId(admin.userId || admin.id),
          assignedTo: new ObjectId(investigatorId),
          timestamp: assignmentDate,
          details: {
            message: `Case assigned to ${investigator.firstName} ${investigator.lastName}`,
            priority: priority || 'medium',
            notes: notes || '',
          },
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          assignedCases: updateResult.modifiedCount,
          investigatorName: `${investigator.firstName} ${investigator.lastName}`,
          assignmentDate,
        },
        message: `Successfully assigned ${updateResult.modifiedCount} case(s) to ${investigator.firstName} ${investigator.lastName}`,
      });
    }

    return res.status(405).json({
      success: false,
      message: 'Method not allowed',
    });
  } catch (error) {
    console.error('Error in unassigned cases API:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
}
