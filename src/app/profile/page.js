'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useUserAuth } from '../../contexts/UserAuthContext';
import { ProtectedRoute } from '../../components/ProtectedRoute';

function ProfileContent() {
  const { user, logout, isAdmin, isSuperAdmin, getToken } = useUserAuth();
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [updating, setUpdating] = useState(false);

  // Helper function for authenticated API calls
  const userFetch = async (url, options = {}) => {
    const token = getToken();

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return fetch(url, {
      ...options,
      headers,
    });
  };

  const handleLogout = () => {
    if (confirm('Are you sure you want to logout?')) {
      logout();
    }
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

      const response = await userFetch('/api/user/change-password', {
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
    <div className="container mt-5 pt-5">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h3 className="mb-0">
                <i className="fas fa-user me-2"></i>
                User Profile
              </h3>
            </div>
            <div className="card-body">
              <div className="row">
                <div className="col-md-6">
                  <h5>Personal Information</h5>
                  <table className="table table-borderless">
                    <tbody>
                      <tr>
                        <td>
                          <strong>Name:</strong>
                        </td>
                        <td>
                          {user?.firstName} {user?.lastName}
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Email:</strong>
                        </td>
                        <td>{user?.email}</td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Role:</strong>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              isSuperAdmin()
                                ? 'bg-danger'
                                : isAdmin()
                                ? 'bg-warning'
                                : 'bg-primary'
                            }`}
                          >
                            {user?.role || 'user'}
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Phone:</strong>
                        </td>
                        <td>{user?.phone || 'Not provided'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="col-md-6">
                  <h5>Account Actions</h5>
                  <div className="d-grid gap-2">
                    {(isAdmin() || isSuperAdmin()) && (
                      <a href="/admin" className="btn btn-success">
                        <i className="fas fa-tachometer-alt me-2"></i>
                        Go to Admin Dashboard
                      </a>
                    )}

                    {user?.role === 'investigator' && (
                      <a href="/investigator" className="btn btn-info">
                        <i className="fas fa-search me-2"></i>
                        Go to Investigator Dashboard
                      </a>
                    )}

                    {/* Regular user actions */}
                    {user?.role === 'user' && (
                      <a href="/user/my-reports" className="btn btn-warning">
                        <i className="fas fa-file-alt me-2"></i>
                        View My Reports
                      </a>
                    )}

                    <Link href="/report" className="btn btn-primary">
                      <i className="fas fa-exclamation-triangle me-2"></i>
                      Report Fraud
                    </Link>

                    <a href="/trends" className="btn btn-info text-white">
                      <i className="fas fa-chart-line me-2"></i>
                      View Trends
                    </a>

                    <button onClick={handleLogout} className="btn btn-danger">
                      <i className="fas fa-sign-out-alt me-2"></i>
                      Logout
                    </button>
                  </div>
                </div>
              </div>

              <hr />

              {/* Security Settings */}
              <div className="row">
                <div className="col-12">
                  <div className="card">
                    <div className="card-header bg-white">
                      <div className="d-flex justify-content-between align-items-center">
                        <h5 className="mb-0">
                          <i className="fas fa-lock text-primary me-2"></i>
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
                            <label className="form-label">
                              Current Password
                            </label>
                            <input
                              type="password"
                              className={`form-control ${
                                passwordErrors.currentPassword
                                  ? 'is-invalid'
                                  : ''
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
                            <label className="form-label">
                              Confirm New Password
                            </label>
                            <input
                              type="password"
                              className={`form-control ${
                                passwordErrors.confirmPassword
                                  ? 'is-invalid'
                                  : ''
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
                        <p className="text-muted mb-0">
                          <i className="fas fa-shield-alt me-2 text-success"></i>
                          Your password is secure. Last changed:{' '}
                          {user?.passwordChangedAt
                            ? new Date(
                                user.passwordChangedAt
                              ).toLocaleDateString()
                            : 'Never'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <hr />

              <div className="alert alert-info">
                <h6>
                  <i className="fas fa-info-circle me-2"></i>Navigation Based on
                  Your Role:
                </h6>
                {isSuperAdmin() ? (
                  <p className="mb-0">
                    As a <strong>Super Administrator</strong>, you have access
                    to all system features including user management, report
                    management, and system analytics.
                  </p>
                ) : isAdmin() ? (
                  <p className="mb-0">
                    As an <strong>Administrator</strong>, you have access to the
                    admin dashboard, report management, and user oversight
                    features.
                  </p>
                ) : user?.role === 'investigator' ? (
                  <p className="mb-0">
                    As an <strong>Investigator</strong>, you have access to the
                    investigator dashboard, assigned cases, evidence review, and
                    investigation tools.
                  </p>
                ) : (
                  <p className="mb-0">
                    As a <strong>User</strong>, you can report fraud, view
                    trends, track your submitted reports, and access safety
                    tips. Your reports help keep our community safe.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute requireAuth={true}>
      <ProfileContent />
    </ProtectedRoute>
  );
}
