/**
 * Admin Authentication Utilities
 * Helper functions for admin API calls
 */

/**
 * Get admin token from localStorage
 * @returns {string} Admin token
 * @throws {Error} If no token found
 */
export const getAdminToken = () => {
  const adminToken = localStorage.getItem('adminToken');
  if (!adminToken) {
    throw new Error('Admin authentication required');
  }
  return adminToken;
};

/**
 * Get headers for admin API calls
 * @returns {Object} Headers object with Authorization
 */
export const getAdminHeaders = () => {
  const token = getAdminToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
};

/**
 * Make authenticated admin API call
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options
 * @returns {Promise<Response>} Fetch response
 */
export const adminFetch = async (url, options = {}) => {
  const headers = getAdminHeaders();

  return fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });
};
