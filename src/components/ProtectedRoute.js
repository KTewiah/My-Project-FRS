/**
 * Protected Route Component for Regular Users
 * Redirects to login if user is not authenticated
 */

'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUserAuth } from '../contexts/UserAuthContext';

export function ProtectedRoute({
  children,
  requireAuth = true,
  allowedRoles = [],
}) {
  const { isAuthenticated, isLoading, user, authInitialized } = useUserAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Only make redirect decisions after auth initialization completes on the client
    if (!isLoading && authInitialized) {
      if (requireAuth && !isAuthenticated) {
        // Not authenticated — redirect to the appropriate login page
        const isAdminRoute = pathname.startsWith('/admin');
        const isInvestigatorRoute = pathname.startsWith('/investigator');
        let loginPath = '/login';
        if (isAdminRoute) loginPath = '/admin/login';
        else if (isInvestigatorRoute) loginPath = '/investigator/login';
        router.push(`${loginPath}?returnTo=${encodeURIComponent(pathname)}`);
        return;
      }

      if (allowedRoles.length > 0 && user) {
        if (!allowedRoles.includes(user.role)) {
          // User doesn't have required role - redirect to appropriate login page for admin/investigator routes
          const isAdminRoute = pathname.startsWith('/admin');
          const isInvestigatorRoute = pathname.startsWith('/investigator');
          if (isAdminRoute) {
            router.push(
              `/admin/login?returnTo=${encodeURIComponent(
                pathname
              )}&error=insufficient_privileges`
            );
          } else if (isInvestigatorRoute) {
            router.push(
              `/investigator/login?returnTo=${encodeURIComponent(
                pathname
              )}&error=insufficient_privileges`
            );
          } else {
            router.push('/');
          }
          return;
        }
      }
    }
  }, [
    isAuthenticated,
    isLoading,
    authInitialized,
    user,
    router,
    pathname,
    requireAuth,
    allowedRoles,
  ]);

  // Show loading while checking authentication or before auth is initialized on client
  if (isLoading || !authInitialized) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Don't render if authentication is required but user is not authenticated
  if (requireAuth && !isAuthenticated) {
    return null;
  }

  // Don't render if user doesn't have required role
  if (allowedRoles.length > 0 && user && !allowedRoles.includes(user.role)) {
    return null;
  }

  return children;
}

// Specific protected route for admin users
export function AdminRoute({ children }) {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['admin', 'superadmin']}>
      {children}
    </ProtectedRoute>
  );
}

// Specific protected route for superadmin users
export function SuperAdminRoute({ children }) {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['superadmin']}>
      {children}
    </ProtectedRoute>
  );
}
