// STUDY NOTE: API client utility for making HTTP requests to backend
// Centralized API communication with error handling and authentication

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';

// STUDY NOTE: Helper function to get authentication token from localStorage
const getAuthToken = () => {
  if (typeof window !== 'undefined') {
    // Prefer userToken, fallback to authToken for legacy compatibility
    return (
      localStorage.getItem('userToken') || localStorage.getItem('authToken')
    );
  }
  return null;
};

// STUDY NOTE: Helper function to make HTTP requests with proper headers and timeout
const makeRequest = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getAuthToken();

  // Only add Authorization header if token exists
  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const config = {
    headers: defaultHeaders,
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  try {
    // STUDY NOTE: Add timeout for long requests (60 seconds for better reliability)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    config.signal = controller.signal;

    const response = await fetch(url, config);
    clearTimeout(timeoutId);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Request timeout - please try again');
    }
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};

// STUDY NOTE: Authentication API calls
export const authAPI = {
  // User registration
  register: async (userData) => {
    return makeRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  // User login
  login: async (email, password) => {
    const response = await makeRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    // STUDY NOTE: Store token in localStorage on successful login
    if (response.success && response.token) {
      localStorage.setItem('authToken', response.token);
      localStorage.setItem('user', JSON.stringify(response.user));
    }

    return response;
  },

  // User logout
  logout: () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    return Promise.resolve({ success: true });
  },

  // Get current user from localStorage
  getCurrentUser: () => {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    }
    return null;
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    return !!getAuthToken();
  },
};

// STUDY NOTE: Reports API calls
export const reportsAPI = {
  // Submit new fraud report
  submit: async (reportData) => {
    return makeRequest('/reports/index-fast', {
      method: 'POST',
      body: JSON.stringify(reportData),
    });
  },

  // Get reports (admin/user specific)
  getReports: async (filters = {}) => {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        queryParams.append(key, value);
      }
    });

    const queryString = queryParams.toString();
    const endpoint = queryString ? `/reports?${queryString}` : '/reports';

    return makeRequest(endpoint);
  },

  // Get single report by ID
  getReport: async (reportId) => {
    return makeRequest(`/reports/${reportId}`);
  },

  // Update report status (admin only)
  updateStatus: async (reportId, status, notes = '') => {
    return makeRequest(`/reports/${reportId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notes }),
    });
  },
};

// STUDY NOTE: Analytics API calls
export const analyticsAPI = {
  // Get analytics data
  getAnalytics: async (period = '2024', region = null) => {
    const queryParams = new URLSearchParams();
    queryParams.append('period', period);
    if (region) queryParams.append('region', region);

    return makeRequest(`/analytics?${queryParams.toString()}`);
  },

  // Get trends data
  getTrends: async (period = '2024') => {
    return makeRequest(`/analytics/trends?period=${period}`);
  },
};

// STUDY NOTE: Tips API calls
export const tipsAPI = {
  // Get safety tips
  getTips: async (category = null, params = {}) => {
    const queryParams = new URLSearchParams();

    if (category && category !== 'all') {
      queryParams.append('category', category);
    }

    // Add additional parameters
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        queryParams.append(key, value);
      }
    });

    const queryString = queryParams.toString();
    const endpoint = queryString ? `/tips?${queryString}` : '/tips';

    return makeRequest(endpoint);
  },

  // Get specific tip
  getTip: async (tipId) => {
    return makeRequest(`/tips/${tipId}`);
  },

  // Create new tip (admin only)
  createTip: async (tipData) => {
    return makeRequest('/tips', {
      method: 'POST',
      body: JSON.stringify(tipData),
    });
  },

  // Update tip (admin only)
  updateTip: async (tipId, tipData) => {
    return makeRequest(`/tips/${tipId}`, {
      method: 'PUT',
      body: JSON.stringify(tipData),
    });
  },

  // Delete tip (admin only)
  deleteTip: async (tipId) => {
    return makeRequest(`/tips/${tipId}`, {
      method: 'DELETE',
    });
  },

  // Like/unlike tip
  likeTip: async (tipId) => {
    return makeRequest(`/tips/${tipId}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'like' }),
    });
  },

  // Unlike tip
  unlikeTip: async (tipId) => {
    return makeRequest(`/tips/${tipId}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'unlike' }),
    });
  },
};

// STUDY NOTE: Admin API calls
export const adminAPI = {
  // Get dashboard statistics
  getDashboard: async () => {
    return makeRequest('/admin/dashboard');
  },

  // Get users list
  getUsers: async (filters = {}) => {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        queryParams.append(key, value);
      }
    });

    const queryString = queryParams.toString();
    const endpoint = queryString
      ? `/admin/users?${queryString}`
      : '/admin/users';

    return makeRequest(endpoint);
  },

  // Update user status
  updateUserStatus: async (userId, isActive) => {
    return makeRequest(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  // Get admin activity logs
  getActivityLogs: async (limit = 50) => {
    return makeRequest(`/admin/activity?limit=${limit}`);
  },
};

// STUDY NOTE: File upload utility
export const uploadAPI = {
  // Upload files (evidence, screenshots, etc.)
  uploadFiles: async (files, reportId = null) => {
    const formData = new FormData();

    files.forEach((file, index) => {
      formData.append(`file_${index}`, file);
    });

    if (reportId) {
      formData.append('reportId', reportId);
    }

    const token = getAuthToken();
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Upload failed');
    }

    return data;
  },
};

// STUDY NOTE: Error handling utility
export const handleAPIError = (error) => {
  console.error('API Error:', error);

  // STUDY NOTE: Handle different error types
  if (error.message.includes('401')) {
    // Unauthorized - redirect to login
    authAPI.logout();
    window.location.href = '/login';
    return 'Session expired. Please login again.';
  }

  if (error.message.includes('403')) {
    return 'Access denied. You do not have permission for this action.';
  }

  if (error.message.includes('404')) {
    return 'Resource not found.';
  }

  if (error.message.includes('500')) {
    return 'Server error. Please try again later.';
  }

  return error.message || 'An unexpected error occurred.';
};

// STUDY NOTE: Export all APIs as default
export default {
  authAPI,
  reportsAPI,
  analyticsAPI,
  tipsAPI,
  adminAPI,
  uploadAPI,
  handleAPIError,
};
