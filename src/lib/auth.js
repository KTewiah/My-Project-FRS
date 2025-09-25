/**
 * JWT Authentication and Authorization Helper
 * Handles token verification and role extraction
 */

import jwt from 'jsonwebtoken';

const JWT_SECRET =
  process.env.JWT_SECRET || 'fraud-reporting-system-secret-key-2024';

/**
 * Verify JWT token and extract user information
 * @param {string} token - JWT token
 * @returns {Object} - Decoded token payload or null if invalid
 */
export function verifyToken(token) {
  try {
    if (!token) {
      return null;
    }

    // Remove 'Bearer ' prefix if present
    const cleanToken = token.startsWith('Bearer ') ? token.slice(7) : token;

    const decoded = jwt.verify(cleanToken, JWT_SECRET);
    return decoded;
  } catch (error) {
    console.error('JWT verification failed:', error.message);
    return null;
  }
}

/**
 * Extract user role from request headers
 * @param {Object} req - Express request object
 * @returns {Object} - User information or null if unauthorized
 */
export function getUserFromRequest(req) {
  try {
    // Try to get token from Authorization header
    let token = req.headers.authorization;

    // Also try from cookies if not in headers
    if (!token && req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return null;
    }

    const decoded = verifyToken(token);

    if (!decoded || !decoded.userId || !decoded.role) {
      return null;
    }

    return {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      firstName: decoded.firstName,
      lastName: decoded.lastName,
    };
  } catch (error) {
    console.error('Error extracting user from request:', error);
    return null;
  }
}

/**
 * Middleware to verify admin or superadmin role
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
export function requireAdminRole(req, res, next) {
  const user = getUserFromRequest(req);

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please login.',
    });
  }

  if (!['admin', 'superadmin'].includes(user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
    });
  }

  // Attach user to request for use in route handlers
  req.user = user;
  next();
}

/**
 * Middleware to verify superadmin role
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
export function requireSuperAdminRole(req, res, next) {
  const user = getUserFromRequest(req);

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please login.',
    });
  }

  if (user.role !== 'superadmin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Super Admin privileges required.',
    });
  }

  // Attach user to request for use in route handlers
  req.user = user;
  next();
}

/**
 * Middleware to extract user information (but don't require authentication)
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
export function extractUser(req, res, next) {
  const user = getUserFromRequest(req);
  req.user = user; // Will be null if not authenticated
  next();
}
