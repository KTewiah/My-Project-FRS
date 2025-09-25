'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DataPageRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to admin login page with a message
    router.replace('/admin/login?message=admin-access-required');
  }, [router]);

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card border-danger">
            <div className="card-header bg-danger text-white">
              <h5 className="mb-0">
                <i className="fas fa-shield-alt me-2"></i>
                Access Restricted
              </h5>
            </div>
            <div className="card-body text-center">
              <i className="fas fa-lock fa-3x text-danger mb-3"></i>
              <h4 className="text-danger">Admin Access Required</h4>
              <p className="text-muted mb-4">
                This page has been moved to the admin dashboard for security
                purposes. Only authorized administrators can view database
                records.
              </p>
              <div className="d-grid gap-2">
                <a href="/admin/login" className="btn btn-danger">
                  <i className="fas fa-sign-in-alt me-2"></i>
                  Admin Login
                </a>
                <a href="/" className="btn btn-outline-secondary">
                  <i className="fas fa-home me-2"></i>
                  Return Home
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
