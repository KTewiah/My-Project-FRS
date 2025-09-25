// STUDY NOTE: Admin Users Management API with Role-Based Access Control
// Handles user management operations for admin panel with proper RBAC

import { connectToDatabase } from '../../../lib/mongodb';
import { ObjectId } from 'mongodb';
import { logAdminActivity } from './activities';
import { getUserFromRequest } from '../../../lib/auth';
import {
  canAssignRole,
  canModifyUser,
  canDeleteUser,
  validateRoleAssignment,
  getAssignableRoles,
  VALID_ROLES,
} from '../../../lib/rbac-new';

// STUDY NOTE: Verify admin authentication with role-based access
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
    // STUDY NOTE: Verify admin authentication with RBAC
    const admin = verifyAdminAccess(req);
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required',
      });
    }

    const { db } = await connectToDatabase();
    const usersCollection = db.collection('users');

    if (req.method === 'GET') {
      // STUDY NOTE: Get all users with filtering and pagination
      const {
        page = 1,
        limit = 20,
        search = '',
        role = 'all',
        status = 'all',
        sortBy = 'newest',
      } = req.query;

      // Build filter query
      const filter = {};

      // STUDY NOTE: Role-based filtering - normal admins can only see users and investigators
      if (admin.role === 'admin') {
        // Normal admins can only see users and investigators
        filter.role = { $in: ['user', 'investigator'] };
      } else if (admin.role === 'superadmin') {
        // Superadmins can see all users including other admins
        // No additional filter needed
      }

      if (search) {
        filter.$or = [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { phoneNumber: { $regex: search, $options: 'i' } },
        ];
      }

      if (role !== 'all') {
        // If a specific role filter is requested, apply it
        // But still respect the admin's role limitations
        if (admin.role === 'admin') {
          // Normal admins can only filter within user/investigator roles
          if (['user', 'investigator'].includes(role)) {
            filter.role = role;
          }
          // If they try to filter for admin/superadmin, keep the restriction
        } else {
          // Superadmins can filter for any role
          filter.role = role;
        }
      }

      if (status === 'active') {
        filter.isActive = true;
      } else if (status === 'inactive') {
        filter.isActive = false;
      }

      // Build sort query
      let sort = {};
      switch (sortBy) {
        case 'newest':
          sort = { createdAt: -1 };
          break;
        case 'oldest':
          sort = { createdAt: 1 };
          break;
        case 'name':
          sort = { firstName: 1, lastName: 1 };
          break;
        case 'email':
          sort = { email: 1 };
          break;
        case 'lastLogin':
          sort = { lastLogin: -1 };
          break;
        default:
          sort = { createdAt: -1 };
      }

      // Calculate pagination
      const skip = (parseInt(page) - 1) * parseInt(limit);

      // Get users (excluding passwords)
      const users = await usersCollection
        .find(filter, {
          projection: {
            password: 0, // Exclude password field
          },
        })
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .toArray();

      // Get total count for pagination
      const totalUsers = await usersCollection.countDocuments(filter);
      const totalPages = Math.ceil(totalUsers / parseInt(limit));

      // Get statistics based on admin role permissions
      let stats;
      if (admin.role === 'admin') {
        // Normal admins can only see stats for users and investigators
        const allowedRolesFilter = { role: { $in: ['user', 'investigator'] } };
        stats = {
          total: await usersCollection.countDocuments(allowedRolesFilter),
          active: await usersCollection.countDocuments({
            ...allowedRolesFilter,
            isActive: true,
          }),
          inactive: await usersCollection.countDocuments({
            ...allowedRolesFilter,
            isActive: false,
          }),
          admins: 0, // Normal admins cannot see admin count
          users: await usersCollection.countDocuments({ role: 'user' }),
          investigators: await usersCollection.countDocuments({
            role: 'investigator',
          }),
          recentlyJoined: await usersCollection.countDocuments({
            ...allowedRolesFilter,
            createdAt: {
              $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            }, // Last 30 days
          }),
        };
      } else {
        // Superadmins can see all stats
        stats = {
          total: await usersCollection.countDocuments(),
          active: await usersCollection.countDocuments({ isActive: true }),
          inactive: await usersCollection.countDocuments({ isActive: false }),
          admins: await usersCollection.countDocuments({ role: 'admin' }),
          users: await usersCollection.countDocuments({ role: 'user' }),
          investigators: await usersCollection.countDocuments({
            role: 'investigator',
          }),
          recentlyJoined: await usersCollection.countDocuments({
            createdAt: {
              $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            }, // Last 30 days
          }),
        };
      }

      // Log activity
      await logAdminActivity(admin.userId, 'view_users', {
        filters: { search, role, status, sortBy },
        resultsCount: users.length,
      });

      return res.status(200).json({
        success: true,
        data: {
          users,
          pagination: {
            current: parseInt(page),
            total: totalPages,
            limit: parseInt(limit),
            totalUsers,
          },
          stats,
        },
      });
    } else if (req.method === 'PATCH') {
      // STUDY NOTE: Update user (bulk operations or single user)
      const { userIds, action, userData } = req.body;

      if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'User IDs are required',
        });
      }

      // Validate ObjectIds
      const validIds = userIds.filter((id) => ObjectId.isValid(id));
      if (validIds.length !== userIds.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user ID format',
        });
      }

      const objectIds = validIds.map((id) => new ObjectId(id));
      let updateResult;

      switch (action) {
        case 'activate':
          // STUDY NOTE: Check modification permissions before activating users
          const usersToActivate = await usersCollection
            .find({ _id: { $in: objectIds } })
            .toArray();

          const unauthorizedActivations = usersToActivate.filter(
            (user) =>
              !canModifyUser(
                admin.role,
                user.role,
                admin.userId || admin.id,
                user._id.toString()
              )
          );

          if (unauthorizedActivations.length > 0) {
            return res.status(403).json({
              success: false,
              message:
                'Cannot activate some users due to insufficient permissions',
              details: {
                unauthorizedUsers: unauthorizedActivations.map((u) => ({
                  email: u.email,
                  role: u.role,
                })),
              },
            });
          }

          updateResult = await usersCollection.updateMany(
            { _id: { $in: objectIds } },
            {
              $set: {
                isActive: true,
                updatedAt: new Date(),
              },
            }
          );
          await logAdminActivity(admin.userId || admin.id, 'activate_users', {
            userIds: validIds,
            count: updateResult.modifiedCount,
            requestingRole: admin.role,
          });
          break;

        case 'deactivate':
          // STUDY NOTE: Check modification permissions and prevent deactivating superadmins
          const usersToDeactivate = await usersCollection
            .find({ _id: { $in: objectIds } })
            .toArray();

          const unauthorizedDeactivations = usersToDeactivate.filter((user) => {
            // Prevent deactivating superadmins
            if (user.role === 'superadmin') {
              return true;
            }
            return !canModifyUser(
              admin.role,
              user.role,
              admin.userId || admin.id,
              user._id.toString()
            );
          });

          if (unauthorizedDeactivations.length > 0) {
            return res.status(403).json({
              success: false,
              message:
                'Cannot deactivate some users due to insufficient permissions',
              details: {
                unauthorizedUsers: unauthorizedDeactivations.map((u) => ({
                  email: u.email,
                  role: u.role,
                  reason:
                    u.role === 'superadmin'
                      ? 'Super Admin accounts cannot be deactivated'
                      : 'Insufficient permissions',
                })),
              },
            });
          }

          updateResult = await usersCollection.updateMany(
            { _id: { $in: objectIds } },
            {
              $set: {
                isActive: false,
                updatedAt: new Date(),
              },
            }
          );
          await logAdminActivity(admin.userId || admin.id, 'deactivate_users', {
            userIds: validIds,
            count: updateResult.modifiedCount,
            requestingRole: admin.role,
          });
          break;

        case 'changeRole':
          if (!userData?.role || !VALID_ROLES.includes(userData.role)) {
            return res.status(400).json({
              success: false,
              message: `Valid role is required. Available roles: ${VALID_ROLES.join(
                ', '
              )}`,
            });
          }

          // STUDY NOTE: Check role assignment permissions for each user
          const usersToUpdate = await usersCollection
            .find({ _id: { $in: objectIds } })
            .toArray();

          const unauthorizedUsers = [];
          const authorizedUpdates = [];

          for (const user of usersToUpdate) {
            const validation = validateRoleAssignment({
              requestingRole: admin.role,
              targetRole: userData.role,
              currentTargetRole: user.role,
            });

            if (!validation.success) {
              unauthorizedUsers.push({
                email: user.email,
                currentRole: user.role,
                reason: validation.message,
              });
            } else {
              authorizedUpdates.push(user._id);
            }
          }

          // If any users cannot be updated, return error with details
          if (unauthorizedUsers.length > 0) {
            return res.status(403).json({
              success: false,
              message: 'Role assignment denied for some users',
              details: {
                unauthorizedUsers,
                allowedRoles: getAssignableRoles(admin.role),
              },
            });
          }

          // Perform the role update for authorized users
          updateResult = await usersCollection.updateMany(
            { _id: { $in: authorizedUpdates } },
            {
              $set: {
                role: userData.role,
                updatedAt: new Date(),
              },
            }
          );

          await logAdminActivity(
            admin.userId || admin.id,
            'change_user_roles',
            {
              userIds: authorizedUpdates.map((id) => id.toString()),
              newRole: userData.role,
              count: updateResult.modifiedCount,
              requestingRole: admin.role,
            }
          );
          break;

        case 'update':
          if (!userData) {
            return res.status(400).json({
              success: false,
              message: 'User data is required for update',
            });
          }

          // STUDY NOTE: Check modification permissions for each user
          const usersToModify = await usersCollection
            .find({ _id: { $in: objectIds } })
            .toArray();

          const unauthorizedModifications = [];
          const authorizedModifications = [];

          // Only allow updating specific fields for admin operations
          const allowedFields = ['role', 'isActive'];
          const updateData = { updatedAt: new Date() };

          // Validate each field update
          Object.keys(userData).forEach((key) => {
            if (allowedFields.includes(key)) {
              updateData[key] = userData[key];
            }
          });

          // Check permissions for each user being modified
          for (const user of usersToModify) {
            // Check if admin can modify this user
            const canModify = canModifyUser(
              admin.role,
              user.role,
              admin.userId || admin.id,
              user._id.toString()
            );

            if (!canModify) {
              unauthorizedModifications.push({
                email: user.email,
                currentRole: user.role,
                reason: `${admin.role} cannot modify ${user.role} accounts`,
              });
              continue;
            }

            // If role is being changed, validate role assignment
            if (updateData.role && updateData.role !== user.role) {
              const roleValidation = validateRoleAssignment({
                requestingRole: admin.role,
                targetRole: updateData.role,
                currentTargetRole: user.role,
              });

              if (!roleValidation.success) {
                unauthorizedModifications.push({
                  email: user.email,
                  currentRole: user.role,
                  targetRole: updateData.role,
                  reason: roleValidation.message,
                });
                continue;
              }
            }

            authorizedModifications.push(user._id);
          }

          // If any users cannot be updated, return error with details
          if (unauthorizedModifications.length > 0) {
            return res.status(403).json({
              success: false,
              message: 'Modification denied for some users',
              details: {
                unauthorizedModifications,
                allowedRoles: getAssignableRoles(admin.role),
              },
            });
          }

          // Perform the update for authorized users
          updateResult = await usersCollection.updateMany(
            { _id: { $in: authorizedModifications } },
            { $set: updateData }
          );

          // Log the specific changes made
          if (updateData.role || updateData.isActive !== undefined) {
            await logAdminActivity(admin.userId || admin.id, 'update_user', {
              userIds: authorizedModifications.map((id) => id.toString()),
              changes: updateData,
              count: updateResult.modifiedCount,
              requestingRole: admin.role,
            });
          }
          break;

        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid action',
          });
      }

      return res.status(200).json({
        success: true,
        message: `Successfully ${action}d ${updateResult.modifiedCount} user(s)`,
        data: {
          matched: updateResult.matchedCount,
          modified: updateResult.modifiedCount,
        },
      });
    } else if (req.method === 'DELETE') {
      // STUDY NOTE: Delete users (soft delete or permanent delete)
      const { userIds, permanent = false } = req.body;

      console.log('DELETE request received:', { userIds, permanent });

      if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'User IDs are required',
        });
      }

      const validIds = userIds.filter((id) => ObjectId.isValid(id));
      if (validIds.length !== userIds.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user ID format',
        });
      }

      const objectIds = validIds.map((id) => new ObjectId(id));

      // Get user details for logging before deletion
      const usersToDelete = await usersCollection
        .find(
          { _id: { $in: objectIds } },
          { projection: { firstName: 1, lastName: 1, email: 1, role: 1 } }
        )
        .toArray();

      console.log('Users to delete:', usersToDelete);

      let deleteResult;
      let actionType;

      if (permanent) {
        // STUDY NOTE: Permanent deletion - completely remove from database
        console.log('Performing permanent deletion...');
        deleteResult = await usersCollection.deleteMany({
          _id: { $in: objectIds },
        });
        actionType = 'permanently_delete_users';
        console.log('Permanent delete result:', deleteResult);
      } else {
        // STUDY NOTE: Soft delete - set isActive to false and add deletedAt timestamp
        console.log('Performing soft deletion...');
        deleteResult = await usersCollection.updateMany(
          { _id: { $in: objectIds } },
          {
            $set: {
              isActive: false,
              deletedAt: new Date(),
              updatedAt: new Date(),
            },
          }
        );
        actionType = 'soft_delete_users';
        console.log('Soft delete result:', deleteResult);
      }

      // Log the deletion activity
      await logAdminActivity(admin.userId, actionType, {
        userIds: validIds,
        deletedUsers: usersToDelete,
        permanent,
        count: permanent
          ? deleteResult.deletedCount
          : deleteResult.modifiedCount,
      });

      return res.status(200).json({
        success: true,
        message: `Successfully ${
          permanent ? 'permanently deleted' : 'deleted'
        } ${
          permanent ? deleteResult.deletedCount : deleteResult.modifiedCount
        } user(s)`,
        data: {
          [permanent ? 'deleted' : 'matched']: permanent
            ? deleteResult.deletedCount
            : deleteResult.matchedCount,
          [permanent ? 'deletedCount' : 'modified']: permanent
            ? deleteResult.deletedCount
            : deleteResult.modifiedCount,
          permanent,
        },
      });
    } else if (req.method === 'POST') {
      // STUDY NOTE: Create new user (investigator or regular user)
      // Normal admins can create users and investigators
      const {
        email,
        password,
        name,
        role = 'user',
        generateTempPassword = false,
      } = req.body;

      // Generate temporary password for investigators if not provided
      let userPassword = password;
      let isTemporaryPassword = false;

      if (!password && (role === 'investigator' || generateTempPassword)) {
        // Generate secure temporary password
        const chars =
          'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*';
        userPassword = '';
        for (let i = 0; i < 12; i++) {
          userPassword += chars.charAt(
            Math.floor(Math.random() * chars.length)
          );
        }
        isTemporaryPassword = true;
      }

      // Validate required fields
      if (!email || !userPassword || !name) {
        return res.status(400).json({
          success: false,
          message: 'Email, password, and name are required',
        });
      }

      // Check if admin can assign this role using RBAC
      if (!canAssignRole(admin.role, role)) {
        return res.status(403).json({
          success: false,
          message: `Unauthorized. ${admin.role} cannot create ${role} accounts.`,
        });
      }

      // Check if user already exists
      const existingUser = await usersCollection.findOne({ email });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'User with this email already exists',
        });
      }

      // Hash password
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(userPassword, 12);

      // Parse name into firstName and lastName
      const nameParts = name.trim().split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ') || '';

      // Create user object
      const newUser = {
        email,
        password: hashedPassword,
        firstName,
        lastName,
        role,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        passwordChangeRequired: isTemporaryPassword, // Force password change for temp passwords
        temporaryPassword: isTemporaryPassword,
        ...(role === 'investigator' && {
          department: 'Investigation',
          specialization: 'Fraud Investigation',
        }),
      };

      // Insert user
      const result = await usersCollection.insertOne(newUser);

      // Log the activity
      await logAdminActivity(admin._id || admin.id, 'create_user', {
        targetUserId: result.insertedId,
        targetUserEmail: email,
        targetUserRole: role,
        createdBy: admin.role,
        adminEmail: admin.email,
      });

      return res.status(201).json({
        success: true,
        message: `${
          role === 'investigator' ? 'Investigator' : 'User'
        } created successfully`,
        data: {
          userId: result.insertedId,
          email,
          name,
          role,
          ...(isTemporaryPassword && {
            temporaryPassword: userPassword,
            passwordChangeRequired: true,
            notice:
              'Temporary password generated. User must change password on first login.',
          }),
        },
      });
    } else {
      return res.status(405).json({
        success: false,
        message: 'Method not allowed',
      });
    }
  } catch (error) {
    console.error('Admin users API error:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}
