'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useUserAuth } from '../../../contexts/UserAuthContext';
import { ProtectedRoute } from '../../../components/ProtectedRoute';

function InvestigatorProfileContent() {
  const { user, getToken, setUserData } = useUserAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState(null);

  // Form states
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [profileForm, setProfileForm] = useState({});
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});

  // Helper function for authenticated API calls
  const investigatorFetch = async (url, options = {}) => {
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

  // Load profile and statistics
  useEffect(() => {
    const loadProfileData = async () => {
      try {
        setError(null);
        setLoading(true);

        const [profileResponse, statsResponse] = await Promise.allSettled([
          investigatorFetch('/api/investigator/profile'),
          investigatorFetch('/api/investigator/stats'),
        ]);

        // Handle profile data
        if (
          profileResponse.status === 'fulfilled' &&
          profileResponse.value.ok
        ) {
          const profileData = await profileResponse.value.json();
          setProfile(profileData.data);
          setProfileForm(profileData.data);
        } else {
          // Fallback to user context data
          setProfile(user);
          setProfileForm(user);
        }

        // Handle stats data
        if (statsResponse.status === 'fulfilled' && statsResponse.value.ok) {
          const statsData = await statsResponse.value.json();
          setStats(statsData.data);
        } else {
          setStats({
            totalAssigned: 0,
            completed: 0,
            pending: 0,
            averageCompletionTime: 0,
          });
        }
      } catch (err) {
        console.error('Error loading profile:', err);
        setError('Failed to load profile data');
      } finally {
        setLoading(false);
      }
    };

    if (user && user.role === 'investigator') {
      loadProfileData();
    }
  }, [user]);

  // Update profile
  const updateProfile = async () => {
    try {
      setUpdating(true);

      const response = await investigatorFetch('/api/investigator/profile', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });

      if (!response.ok) {
        throw new Error('Failed to update profile');
      }

      const data = await response.json();
      setProfile(data.data);
      setIsEditingProfile(false);

      // Update user context if necessary
      if (setUserData) {
        setUserData(data.data, getToken());
      }

      alert('Profile updated successfully!');
    } catch (err) {
      console.error('Error updating profile:', err);
      alert('Failed to update profile: ' + err.message);
    } finally {
      setUpdating(false);
    }
  };

  // Validate password form
  const validatePasswordForm = () => {
    const errors = {};

    if (!passwordForm.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }

    if (!passwordForm.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (passwordForm.newPassword.length < 8) {
      errors.newPassword = 'New password must be at least 8 characters';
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

      const response = await investigatorFetch(
        '/api/investigator/change-password',
        {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: passwordForm.currentPassword,
            newPassword: passwordForm.newPassword,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to change password');
      }

      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setIsChangingPassword(false);
      alert('Password changed successfully!');
    } catch (err) {
      console.error('Error changing password:', err);
      alert('Failed to change password: ' + err.message);
    } finally {
      setUpdating(false);
    }
  };

  if (!user || user.role !== 'investigator') {
    return <div>Access denied</div>;
  }

  if (loading) {
    return (
      <div className="container-fluid bg-light min-vh-100 d-flex justify-content-center align-items-center">
        <div className="text-center">
          <div
            className="spinner-border text-primary mb-3"
            style={{ width: '3rem', height: '3rem' }}
          >
            <span className="visually-hidden">Loading...</span>
          </div>
          <h5 className="text-muted">Loading Profile...</h5>
        </div>
      </div>
    );
  }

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
                    <Link href="/investigator" className="text-decoration-none">
                      Dashboard
                    </Link>
                  </li>
                  <li className="breadcrumb-item active">Profile</li>
                </ol>
              </nav>
              <h1 className="h3 mb-0 text-dark">
                <i className="fas fa-user text-primary me-3"></i>
                Investigator Profile
              </h1>
            </div>
            <div className="col-auto">
              <Link href="/investigator" className="btn btn-outline-secondary">
                <i className="fas fa-arrow-left me-2"></i>
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid px-4 py-4">
        <div className="row">
          {/* Profile Information */}
          <div className="col-lg-8">
            <div className="card mb-4">
              <div className="card-header bg-white">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="fas fa-id-card text-primary me-2"></i>
                    Personal Information
                  </h5>
                  {!isEditingProfile && (
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => setIsEditingProfile(true)}
                    >
                      <i className="fas fa-edit me-2"></i>
                      Edit Profile
                    </button>
                  )}
                </div>
              </div>
              <div className="card-body">
                {isEditingProfile ? (
                  // Edit Form
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateProfile();
                    }}
                  >
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <label className="form-label">First Name</label>
                        <input
                          type="text"
                          className="form-control"
                          value={profileForm.firstName || ''}
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              firstName: e.target.value,
                            })
                          }
                          required
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label">Last Name</label>
                        <input
                          type="text"
                          className="form-control"
                          value={profileForm.lastName || ''}
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              lastName: e.target.value,
                            })
                          }
                          required
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label">Email Address</label>
                        <input
                          type="email"
                          className="form-control"
                          value={profileForm.email || ''}
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              email: e.target.value,
                            })
                          }
                          required
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label">Phone Number</label>
                        <input
                          type="tel"
                          className="form-control"
                          value={profileForm.phoneNumber || ''}
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              phoneNumber: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label">Department</label>
                        <input
                          type="text"
                          className="form-control"
                          value={profileForm.department || 'Investigation'}
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              department: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label">Specialization</label>
                        <input
                          type="text"
                          className="form-control"
                          value={
                            profileForm.specialization || 'Fraud Investigation'
                          }
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              specialization: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="d-flex gap-2">
                      <button
                        type="submit"
                        className="btn btn-success"
                        disabled={updating}
                      >
                        {updating ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" />
                            Updating...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-save me-2"></i>
                            Save Changes
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => {
                          setIsEditingProfile(false);
                          setProfileForm(profile);
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  // Display Form
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Name:</label>
                      <p className="mb-0">
                        {profile?.firstName} {profile?.lastName}
                      </p>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Email:</label>
                      <p className="mb-0">{profile?.email}</p>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Phone:</label>
                      <p className="mb-0">
                        {profile?.phoneNumber || 'Not provided'}
                      </p>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Role:</label>
                      <p className="mb-0">
                        <span className="badge bg-info">INVESTIGATOR</span>
                      </p>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Department:</label>
                      <p className="mb-0">
                        {profile?.department || 'Investigation'}
                      </p>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">
                        Specialization:
                      </label>
                      <p className="mb-0">
                        {profile?.specialization || 'Fraud Investigation'}
                      </p>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">
                        Member Since:
                      </label>
                      <p className="mb-0">
                        {profile?.createdAt
                          ? new Date(profile.createdAt).toLocaleDateString()
                          : 'Not available'}
                      </p>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Last Login:</label>
                      <p className="mb-0">
                        {profile?.lastLogin
                          ? new Date(profile.lastLogin).toLocaleString()
                          : 'Not available'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Change Password */}
            <div className="card mb-4">
              <div className="card-header bg-white">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="fas fa-lock text-primary me-2"></i>
                    Security Settings
                  </h5>
                  {!isChangingPassword && (
                    <button
                      className="btn btn-sm btn-outline-danger"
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
                        className="btn btn-danger"
                        disabled={updating}
                      >
                        {updating ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" />
                            Changing...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-lock me-2"></i>
                            Change Password
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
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
            </div>
          </div>

          {/* Performance Statistics */}
          <div className="col-lg-4">
            <div className="card mb-4">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-chart-bar text-primary me-2"></i>
                  Performance Statistics
                </h5>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-6">
                    <div className="text-center">
                      <h3 className="text-primary mb-1">
                        {stats?.totalAssigned || 0}
                      </h3>
                      <small className="text-muted">Total Cases</small>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="text-center">
                      <h3 className="text-success mb-1">
                        {stats?.completed || 0}
                      </h3>
                      <small className="text-muted">Completed</small>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="text-center">
                      <h3 className="text-warning mb-1">
                        {stats?.pending || 0}
                      </h3>
                      <small className="text-muted">Pending</small>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="text-center">
                      <h3 className="text-info mb-1">
                        {stats?.totalAssigned > 0
                          ? Math.round(
                              (stats.completed / stats.totalAssigned) * 100
                            )
                          : 0}
                        %
                      </h3>
                      <small className="text-muted">Success Rate</small>
                    </div>
                  </div>
                </div>

                <hr />

                <div className="text-center">
                  <h6 className="fw-bold">Average Completion Time</h6>
                  <p className="text-muted mb-0">
                    {stats?.averageCompletionTime || 0} days
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-bolt text-warning me-2"></i>
                  Quick Actions
                </h5>
              </div>
              <div className="card-body">
                <div className="d-grid gap-2">
                  <Link
                    href="/investigator/reports"
                    className="btn btn-primary"
                  >
                    <i className="fas fa-file-alt me-2"></i>
                    View My Reports
                  </Link>
                  <Link
                    href="/investigator/reports?status=pending"
                    className="btn btn-warning"
                  >
                    <i className="fas fa-clock me-2"></i>
                    Pending Cases
                  </Link>
                  <Link href="/investigator/search" className="btn btn-info">
                    <i className="fas fa-search me-2"></i>
                    Advanced Search
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InvestigatorProfile() {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['investigator']}>
      <InvestigatorProfileContent />
    </ProtectedRoute>
  );
}
