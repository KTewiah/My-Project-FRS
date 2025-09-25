'use client';

import { createContext, useContext, useState, useEffect } from 'react';

const AdminAuthContext = createContext();

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const adminData = localStorage.getItem('adminData');

    if (token && adminData) {
      try {
        const parsedAdmin = JSON.parse(adminData);
        // Verify admin role is either 'admin' or 'superadmin'
        if (parsedAdmin.role === 'admin' || parsedAdmin.role === 'superadmin') {
          setAdmin(parsedAdmin);
        }
      } catch (error) {
        console.error('Error parsing admin data:', error);
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminData');
      }
    }

    setLoading(false);
  }, []);

  const adminLogin = async (formData) => {
    try {
      const { email, password } = formData;

      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Verify the response contains admin data
        if (
          data.admin &&
          (data.admin.role === 'admin' || data.admin.role === 'superadmin')
        ) {
          localStorage.setItem('adminToken', data.token);
          localStorage.setItem('adminData', JSON.stringify(data.admin));
          // Set adminAuth for backend compatibility
          const now = new Date();
          const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours from now
          const adminAuth = {
            user: data.admin,
            expires: expires.toISOString(),
            loginTime: now.toISOString(),
          };
          localStorage.setItem('adminAuth', JSON.stringify(adminAuth));
          setAdmin(data.admin); // Set admin state after localStorage
          return { success: true };
        } else {
          return {
            success: false,
            error: 'Access denied. Admin privileges required.',
          };
        }
      } else {
        return { success: false, error: data.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Admin login error:', error);
      return { success: false, error: 'Login failed. Please try again.' };
    }
  };

  const adminLogout = () => {
    setAdmin(null);
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminData');
  };

  // Admin fetch function with authentication headers
  const adminFetch = async (url, options = {}) => {
    const token = localStorage.getItem('adminToken');

    console.log('🔑 AdminFetch called:', { url, hasToken: !!token });

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      console.log('🚀 Sending request with Authorization header');
    } else {
      console.warn('❌ No admin token found!');
    }

    return fetch(url, {
      ...options,
      headers,
    });
  };

  const value = {
    admin,
    adminUser: admin, // Alias for compatibility
    adminLogin,
    adminLogout,
    adminFetch,
    loading,
    isAdminAuthenticated: !!admin, // Boolean check for authentication
    isLoading: loading, // Alias for compatibility
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export default AdminAuthContext;
