/**
 * API endpoint to get roles that the current user can assign
 * Used by frontend to populate role selection dropdowns
 */

import { getUserFromRequest } from '../../../lib/auth';
import { getAssignableRoles, VALID_ROLES } from '../../../lib/rbac-new';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed. Use GET.',
    });
  }

  try {
    // Get current user from JWT token
    const user = getUserFromRequest(req);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    // Check if user has admin privileges
    if (!['admin', 'superadmin'].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Admin privileges required',
      });
    }

    // Get roles that this user can assign
    const assignableRoles = getAssignableRoles(user.role);

    return res.status(200).json({
      success: true,
      data: {
        currentUser: {
          role: user.role,
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
        },
        assignableRoles,
        allRoles: VALID_ROLES,
        permissions: {
          canAssignAdmin: user.role === 'superadmin',
          canAssignSuperAdmin: user.role === 'superadmin',
          canModifySuperAdmin: user.role === 'superadmin',
        },
      },
    });
  } catch (error) {
    console.error('Error getting assignable roles:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
