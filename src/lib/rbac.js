// /**
//  * Role-Based Access Control (RBAC) Helper Functions
//  * Manages role hierarchy and permissions for user management
//  */

// // Role hierarchy (higher number = more permissions)
// const ROLE_HIERARCHY = {
//   user: 1,
//   investigator: 2,
//   admin: 3,
//   superadmin: 4,
// };

// // Valid roles in the system
// const VALID_ROLES = Object.keys(ROLE_HIERARCHY);

// /**
//  * Check if a user role can assign/modify another role
//  * @param {string} requestingRole - Role of the user making the request
//  * @param {string} targetRole - Role being assigned/modified
//  * @returns {boolean} - True if assignment is allowed
//  */
// function canAssignRole(requestingRole, targetRole) {
//   // Validate input roles
//   if (
//     !VALID_ROLES.includes(requestingRole) ||
//     !VALID_ROLES.includes(targetRole)
//   ) {
//     return false;
//   }

//   const requesterLevel = ROLE_HIERARCHY[requestingRole];
//   const targetLevel = ROLE_HIERARCHY[targetRole];

//   // SuperAdmin can assign any role
//   if (requestingRole === 'superadmin') {
//     return true;
//   }

//   // Admin can only assign user or investigator roles
//   if (requestingRole === 'admin') {
//     return ['user', 'investigator'].includes(targetRole);
//   }

//   // Users and investigators cannot assign roles
//   if (requestingRole === 'user' || requestingRole === 'investigator') {
//     return false;
//   }

//   return false;
// }

// /**
//  * Check if a user can modify another user's profile/role
//  * @param {string} requestingRole - Role of the user making the request
//  * @param {string} targetRole - Role of the user being modified
//  * @param {string} requestingUserId - ID of the user making the request
//  * @param {string} targetUserId - ID of the user being modified
//  * @returns {boolean} - True if modification is allowed
//  */
// function canModifyUser(
//   requestingRole,
//   targetRole,
//   requestingUserId,
//   targetUserId
// ) {
//   // Users can only modify their own profile (but not their role)
//   if (requestingUserId === targetUserId) {
//     return true;
//   }

//   // SuperAdmin can modify anyone except other superadmins (unless it's themselves)
//   if (requestingRole === 'superadmin') {
//     return targetRole !== 'superadmin' || requestingUserId === targetUserId;
//   }

//   // Admin can modify users and investigators
//   if (requestingRole === 'admin') {
//     return ['user', 'investigator'].includes(targetRole);
//   }

//   // Other roles cannot modify other users
//   return false;
// }

// /**
//  * Check if a user can delete another user
//  * @param {string} requestingRole - Role of the user making the request
//  * @param {string} targetRole - Role of the user being deleted
//  * @param {string} requestingUserId - ID of the user making the request
//  * @param {string} targetUserId - ID of the user being deleted
//  * @returns {boolean} - True if deletion is allowed
//  */
// function canDeleteUser(
//   requestingRole,
//   targetRole,
//   requestingUserId,
//   targetUserId
// ) {
//   // Users cannot delete themselves or others
//   if (requestingUserId === targetUserId) {
//     return false;
//   }

//   // SuperAdmin cannot be deleted by anyone
//   if (targetRole === 'superadmin') {
//     return false;
//   }

//   // SuperAdmin can delete anyone except other superadmins
//   if (requestingRole === 'superadmin') {
//     return targetRole !== 'superadmin';
//   }

//   // Admin can delete users and investigators
//   if (requestingRole === 'admin') {
//     return ['user', 'investigator'].includes(targetRole);
//   }

//   // Other roles cannot delete users
//   return false;
// }

// /**
//  * Get roles that a user can assign
//  * @param {string} userRole - Role of the user
//  * @returns {string[]} - Array of roles that can be assigned
//  */
// function getAssignableRoles(userRole) {
//   if (userRole === 'superadmin') {
//     return ['user', 'investigator', 'admin', 'superadmin'];
//   }

//   if (userRole === 'admin') {
//     return ['user', 'investigator'];
//   }

//   return [];
// }

// /**
//  * Check if a role is higher than another role
//  * @param {string} role1 - First role
//  * @param {string} role2 - Second role
//  * @returns {boolean} - True if role1 is higher than role2
//  */
// function isRoleHigher(role1, role2) {
//   if (!VALID_ROLES.includes(role1) || !VALID_ROLES.includes(role2)) {
//     return false;
//   }

//   return ROLE_HIERARCHY[role1] > ROLE_HIERARCHY[role2];
// }

// /**
//  * Validate role assignment request
//  * @param {Object} params - Parameters object
//  * @param {string} params.requestingRole - Role of requester
//  * @param {string} params.targetRole - Role being assigned
//  * @param {string} params.currentTargetRole - Current role of target user
//  * @returns {Object} - Validation result with success and message
//  */
// function validateRoleAssignment({
//   requestingRole,
//   targetRole,
//   currentTargetRole,
// }) {
//   // Check if requesting user can assign the target role
//   if (!canAssignRole(requestingRole, targetRole)) {
//     return {
//       success: false,
//       message: `Access denied. ${requestingRole} cannot assign ${targetRole} role.`,
//     };
//   }

//   // Check if requesting user can modify the current target user
//   if (currentTargetRole === 'superadmin' && requestingRole !== 'superadmin') {
//     return {
//       success: false,
//       message: 'Access denied. Cannot modify Super Admin accounts.',
//     };
//   }

//   return {
//     success: true,
//     message: 'Role assignment is permitted.',
//   };
// }

// export {
//   ROLE_HIERARCHY,
//   VALID_ROLES,
//   canAssignRole,
//   canModifyUser,
//   canDeleteUser,
//   getAssignableRoles,
//   isRoleHigher,
//   validateRoleAssignment,
// };
