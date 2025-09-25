/**
 * User Authentication Utilities
 * Helper functions for user API calls
 */

/**
 * Get user token from localStorage
 * @returns {string} User token
 * @throws {Error} If no token found
 */
export const getUserToken = () => {
  if (typeof window !== 'undefined') {
    const userToken = localStorage.getItem('userToken');
    if (!userToken) {
      throw new Error('User authentication required');
    }
    return userToken;
  }
  throw new Error('Not running in browser environment');
};

/**
 * Get headers for user API calls
 * @returns {Object} Headers object with Authorization
 */
export const getUserHeaders = () => {
  const token = getUserToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
};

/**
 * Make authenticated user API call
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options
 * @returns {Promise<Response>} Fetch response
 */
export const userFetch = async (url, options = {}) => {
  const headers = getUserHeaders();

  return fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });
};

/**
 * Get current user data from localStorage
 * @returns {Object|null} User data or null
 */
export const getCurrentUser = () => {
  if (typeof window !== 'undefined') {
    try {
      const userData = localStorage.getItem('user');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error parsing user data:', error);
      return null;
    }
  }
  return null;
};

/**
 * Check if current user has specific role
 * @param {string} role - Role to check
 * @returns {boolean} True if user has role
 */
export const hasRole = (role) => {
  const user = getCurrentUser();
  return user?.role === role;
};

/**
 * Check if current user is admin
 * @returns {boolean} True if user is admin or superadmin
 */
export const isAdmin = () => {
  const user = getCurrentUser();
  return user?.role === 'admin' || user?.role === 'superadmin';
};

/**
 * Check if current user is superadmin
 * @returns {boolean} True if user is superadmin
 */
export const isSuperAdmin = () => {
  const user = getCurrentUser();
  return user?.role === 'superadmin';
};
