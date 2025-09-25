/**
 * User Authentication Context
 * Manages user authentication state and provides auth utilities
 */

'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const UserAuthContext = createContext();

export function UserAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Initial auth state - keep loading true until we validate on the client
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authInitialized, setAuthInitialized] = useState(false);
  const router = useRouter();

  // Initialize auth state from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const userToken = localStorage.getItem('userToken');
        const userData = localStorage.getItem('user');
        const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

        if (userToken && userData && isLoggedIn) {
          const parsedUser = JSON.parse(userData);
          setUser(parsedUser);
          setIsAuthenticated(true);
        } else {
          // Clear any incomplete auth data
          localStorage.removeItem('userToken');
          localStorage.removeItem('user');
          localStorage.removeItem('isLoggedIn');
        }
      } catch (error) {
        console.error('Error loading user auth state:', error);
        // Clear invalid data
        localStorage.removeItem('userToken');
        localStorage.removeItem('user');
        localStorage.removeItem('isLoggedIn');
      } finally {
        setIsLoading(false);
        // Mark that we've finished the initial client-side auth hydration
        setAuthInitialized(true);
      }
    } else {
      // Server-side rendering - just set loading to false
      setIsLoading(false);
    }
  }, []);

  // Login function - handles API call and authentication
  const login = async (credentials) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        // Store in localStorage
        localStorage.setItem('userToken', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        localStorage.setItem('isLoggedIn', 'true');

        // Update state
        setUser(result.user);
        setIsAuthenticated(true);

        return result;
      } else {
        throw new Error(result.message || result.error || 'Login failed');
      }
    } catch (error) {
      console.error('Error during login:', error);
      return {
        success: false,
        message: error.message || 'An error occurred during login',
      };
    }
  };

  // Set user data directly (for cases where we already have user data and token)
  const setUserData = (userData, token) => {
    try {
      // Store in localStorage
      localStorage.setItem('userToken', token);
      localStorage.setItem('user', JSON.stringify(userData));
      localStorage.setItem('isLoggedIn', 'true');

      // Update state
      setUser(userData);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Error setting user data:', error);
      throw error;
    }
  };

  // Logout function
  const logout = () => {
    try {
      // Clear localStorage
      localStorage.removeItem('userToken');
      localStorage.removeItem('user');
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('rememberLogin');

      // Update state
      setUser(null);
      setIsAuthenticated(false);

      // Redirect to home page
      router.push('/');
    } catch (error) {
      console.error('Error during logout:', error);
    }
  };

  // Get user token
  const getToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('userToken');
    }
    return null;
  };

  // Check if user has specific role
  const hasRole = (role) => {
    return user?.role === role;
  };

  // Check if user has admin privileges
  const isAdmin = () => {
    return user?.role === 'admin' || user?.role === 'superadmin';
  };

  // Check if user has superadmin privileges
  const isSuperAdmin = () => {
    return user?.role === 'superadmin';
  };

  const value = {
    user,
    isAuthenticated,
    isLoading,
    authInitialized,
    login,
    setUserData,
    logout,
    getToken,
    hasRole,
    isAdmin,
    isSuperAdmin,
  };

  return (
    <UserAuthContext.Provider value={value}>
      {children}
    </UserAuthContext.Provider>
  );
}

export function useUserAuth() {
  const context = useContext(UserAuthContext);
  if (context === undefined) {
    throw new Error('useUserAuth must be used within a UserAuthProvider');
  }
  return context;
}
