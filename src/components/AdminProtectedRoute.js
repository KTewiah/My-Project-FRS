'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminAuth } from '../contexts/AdminAuthContext';

// STUDY NOTE: Higher-order component to protect admin routes
export const withAdminAuth = (WrappedComponent) => {
  return function AdminProtectedComponent(props) {
    const { isAdminAuthenticated, isLoading } = useAdminAuth();
    const router = useRouter();

    useEffect(() => {
      // STUDY NOTE: Redirect to admin login if not authenticated
      if (!isLoading && !isAdminAuthenticated) {
        router.push('/admin/login');
      }
    }, [isAdminAuthenticated, isLoading, router]);

    // STUDY NOTE: Show loading spinner while checking authentication
    if (isLoading) {
      return (
        <div className="container-fluid bg-light min-vh-100 d-flex justify-content-center align-items-center">
          <div className="text-center">
            <div
              className="spinner-border text-primary mb-3"
              style={{ width: '3rem', height: '3rem' }}
            >
              <span className="visually-hidden">Loading...</span>
            </div>
            <h5 className="text-muted">Verifying Admin Access...</h5>
          </div>
        </div>
      );
    }

    // STUDY NOTE: Show access denied if not authenticated
    if (!isAdminAuthenticated) {
      return (
        <div className="container-fluid bg-light min-vh-100 d-flex justify-content-center align-items-center">
          <div className="text-center">
            <div className="mb-4">
              <i className="fas fa-shield-alt fa-4x text-danger"></i>
            </div>
            <h3 className="text-danger mb-3">Access Denied</h3>
            <p className="text-muted mb-4">
              You don&apos;t have permission to access this area.
            </p>
            <button
              onClick={() => router.push('/admin/login')}
              className="btn btn-danger me-3"
            >
              <i className="fas fa-sign-in-alt me-2"></i>
              Admin Login
            </button>
            <button
              onClick={() => router.push('/')}
              className="btn btn-outline-secondary"
            >
              <i className="fas fa-home me-2"></i>
              Back to Home
            </button>
          </div>
        </div>
      );
    }

    // STUDY NOTE: Render the protected component if authenticated
    return <WrappedComponent {...props} />;
  };
};

// STUDY NOTE: Alternative approach - AdminProtectedRoute component
export const AdminProtectedRoute = ({ children }) => {
  const { isAdminAuthenticated, isLoading } = useAdminAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAdminAuthenticated) {
      router.push('/admin/login');
    }
  }, [isAdminAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="container-fluid bg-light min-vh-100 d-flex justify-content-center align-items-center">
        <div className="text-center">
          <div
            className="spinner-border text-primary mb-3"
            style={{ width: '3rem', height: '3rem' }}
          >
            <span className="visually-hidden">Loading...</span>
          </div>
          <h5 className="text-muted">Verifying Admin Access...</h5>
        </div>
      </div>
    );
  }

  if (!isAdminAuthenticated) {
    return null; // Will redirect to login
  }

  return children;
};
