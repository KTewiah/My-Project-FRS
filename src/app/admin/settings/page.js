'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAdminAuth } from '../../../contexts/AdminAuthContext';
import { ProtectedRoute as AdminProtectedRoute } from '../../../components/ProtectedRoute';

function AdminSettingsContent() {
  const { adminUser, adminLogout } = useAdminAuth();
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [updating, setUpdating] = useState(false);

  // Helper function for authenticated API calls
  const adminFetch = async (url, options = {}) => {
    let headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add admin authentication
    const adminAuth = localStorage.getItem('adminAuth');
    if (adminAuth) {
      headers['x-admin-auth'] = adminAuth;
    }

    return fetch(url, {
      ...options,
      headers,
    });
  };

  // Password form validation
  const validatePasswordForm = () => {
    const errors = {};

    if (!passwordForm.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }

    if (!passwordForm.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (passwordForm.newPassword.length < 8) {
      errors.newPassword = 'Password must be at least 8 characters';
    } else {
      // Check password strength
      const hasUppercase = /[A-Z]/.test(passwordForm.newPassword);
      const hasLowercase = /[a-z]/.test(passwordForm.newPassword);
      const hasNumber = /\d/.test(passwordForm.newPassword);

      if (!hasUppercase || !hasLowercase || !hasNumber) {
        errors.newPassword =
          'Password must contain uppercase, lowercase, and number';
      }
    }

    if (!passwordForm.confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password';
    } else if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setPasswordErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Change password
  const changePassword = async () => {
    if (!validatePasswordForm()) {
      return;
    }

    try {
      setUpdating(true);

      const response = await adminFetch('/api/admin/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to change password');
      }

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setPasswordErrors({});
      setIsChangingPassword(false);
      alert('Password changed successfully!');
    } catch (err) {
      console.error('Password change error:', err);
      alert('Failed to change password: ' + err.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="container-fluid bg-light min-vh-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-bottom">
        <div className="container-fluid px-4 py-3">
          <div className="row align-items-center">
            <div className="col">
              <nav aria-label="breadcrumb">
                <ol className="breadcrumb mb-2">
                  <li className="breadcrumb-item">
                    <Link href="/admin" className="text-decoration-none">
                      Dashboard
                    </Link>
                  </li>
                  <li className="breadcrumb-item active">Settings</li>
                </ol>
              </nav>
              <h1 className="h3 mb-0 text-dark">
                <i className="fas fa-cog text-primary me-3"></i>
                Admin Settings
              </h1>
            </div>
            <div className="col-auto">
              <Link href="/admin" className="btn btn-outline-secondary">
                <i className="fas fa-arrow-left me-2"></i>
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid px-4 py-4">
        <div className="row justify-content-center">
          <div className="col-lg-8">
            {/* Admin Profile Info */}
            <div className="card mb-4">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-user text-primary me-2"></i>
                  Admin Profile
                </h5>
              </div>
              <div className="card-body">
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <strong>Name:</strong>
                    <p className="mb-0 text-muted">
                      {adminUser?.name || 'N/A'}
                    </p>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Email:</strong>
                    <p className="mb-0 text-muted">{adminUser?.email}</p>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Role:</strong>
                    <div>
                      <span
                        className={`badge ${
                          adminUser?.role === 'superadmin'
                            ? 'bg-danger'
                            : 'bg-warning'
                        }`}
                      >
                        {adminUser?.role?.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Status:</strong>
                    <div>
                      <span className="badge bg-success">Active</span>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Last Login:</strong>
                    <p className="mb-0 text-muted">
                      {adminUser?.lastLogin
                        ? new Date(adminUser.lastLogin).toLocaleString()
                        : 'Never'}
                    </p>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Account Created:</strong>
                    <p className="mb-0 text-muted">
                      {adminUser?.createdAt
                        ? new Date(adminUser.createdAt).toLocaleDateString()
                        : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Settings */}
            <div className="card">
              <div className="card-header bg-white">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="fas fa-shield-alt text-primary me-2"></i>
                    Security Settings
                  </h5>
                  {!isChangingPassword && (
                    <button
                      className="btn btn-outline-danger"
                      onClick={() => setIsChangingPassword(true)}
                    >
                      <i className="fas fa-key me-2"></i>
                      Change Password
                    </button>
                  )}
                </div>
              </div>

              {isChangingPassword && (
                <div className="card-body">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      changePassword();
                    }}
                  >
                    <div className="mb-3">
                      <label className="form-label">Current Password</label>
                      <input
                        type="password"
                        className={`form-control ${
                          passwordErrors.currentPassword ? 'is-invalid' : ''
                        }`}
                        value={passwordForm.currentPassword}
                        onChange={(e) =>
                          setPasswordForm({
                            ...passwordForm,
                            currentPassword: e.target.value,
                          })
                        }
                        required
                      />
                      {passwordErrors.currentPassword && (
                        <div className="invalid-feedback">
                          {passwordErrors.currentPassword}
                        </div>
                      )}
                    </div>
                    <div className="mb-3">
                      <label className="form-label">New Password</label>
                      <input
                        type="password"
                        className={`form-control ${
                          passwordErrors.newPassword ? 'is-invalid' : ''
                        }`}
                        value={passwordForm.newPassword}
                        onChange={(e) =>
                          setPasswordForm({
                            ...passwordForm,
                            newPassword: e.target.value,
                          })
                        }
                        minLength="8"
                        required
                      />
                      {passwordErrors.newPassword && (
                        <div className="invalid-feedback">
                          {passwordErrors.newPassword}
                        </div>
                      )}
                      <small className="text-muted">
                        Must contain at least 8 characters with uppercase,
                        lowercase, and number
                      </small>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Confirm New Password</label>
                      <input
                        type="password"
                        className={`form-control ${
                          passwordErrors.confirmPassword ? 'is-invalid' : ''
                        }`}
                        value={passwordForm.confirmPassword}
                        onChange={(e) =>
                          setPasswordForm({
                            ...passwordForm,
                            confirmPassword: e.target.value,
                          })
                        }
                        required
                      />
                      {passwordErrors.confirmPassword && (
                        <div className="invalid-feedback">
                          {passwordErrors.confirmPassword}
                        </div>
                      )}
                    </div>
                    <div className="d-flex gap-2">
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={updating}
                      >
                        {updating ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Updating...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-save me-2"></i>
                            Change Password
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setIsChangingPassword(false);
                          setPasswordForm({
                            currentPassword: '',
                            newPassword: '',
                            confirmPassword: '',
                          });
                          setPasswordErrors({});
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {!isChangingPassword && (
                <div className="card-body">
                  <div className="alert alert-info">
                    <i className="fas fa-info-circle me-2"></i>
                    <strong>Security Tips:</strong>
                    <ul className="mb-0 mt-2">
                      <li>Use a strong password with at least 8 characters</li>
                      <li>
                        Include uppercase letters, lowercase letters, and
                        numbers
                      </li>
                      <li>Don't share your admin credentials with anyone</li>
                      <li>Change your password regularly</li>
                    </ul>
                  </div>
                  <p className="text-muted mb-0">
                    <i className="fas fa-shield-alt me-2 text-success"></i>
                    Your admin password is secure. Last changed:{' '}
                    {adminUser?.passwordChangedAt
                      ? new Date(
                          adminUser.passwordChangedAt
                        ).toLocaleDateString()
                      : 'Unknown'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminSettings() {
  return (
    <AdminProtectedRoute
      requireAuth={true}
      allowedRoles={['admin', 'superadmin']}
    >
      <AdminSettingsContent />
    </AdminProtectedRoute>
  );
}
