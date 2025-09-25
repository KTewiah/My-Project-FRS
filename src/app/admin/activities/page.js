'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { withAdminAuth } from '../../../components/AdminProtectedRoute';
import { useAdminAuth } from '../../../contexts/AdminAuthContext';

function AdminActivitiesContent() {
  const { adminFetch } = useAdminAuth();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    adminId: 'all',
    action: 'all',
    startDate: '',
    endDate: '',
    sortBy: 'newest',
  });
  const [pagination, setPagination] = useState({
    current: 1,
    limit: 50,
    total: 0,
    totalActivities: 0,
  });
  const [stats, setStats] = useState({
    totalActivities: 0,
    todayActivities: 0,
    thisWeekActivities: 0,
    userManagementActions: 0,
    reportActions: 0,
  });

  // Load activities from API
  useEffect(() => {
    fetchActivities();
  }, [filters, pagination.current]);

  const fetchActivities = async () => {
    try {
      setLoading(true);

      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', pagination.current);
      params.append('limit', pagination.limit);
      if (filters.adminId !== 'all') params.append('adminId', filters.adminId);
      if (filters.action !== 'all') params.append('action', filters.action);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      params.append('sortBy', filters.sortBy);

      const response = await adminFetch(`/api/admin/activities?${params}`);

      if (response.ok) {
        const data = await response.json();
        setActivities(data.data.activities);
        setPagination((prev) => ({
          ...prev,
          total: data.data.pagination.total,
          totalActivities: data.data.pagination.totalActivities,
        }));
        setStats(data.data.stats);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch activities');
      }
    } catch (err) {
      console.error('Error fetching activities:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Helper functions
  const getActionIcon = (action) => {
    if (action.includes('user')) return 'fas fa-users';
    if (action.includes('report')) return 'fas fa-file-alt';
    if (action.includes('login')) return 'fas fa-sign-in-alt';
    if (action.includes('delete')) return 'fas fa-trash';
    if (action.includes('activate')) return 'fas fa-user-check';
    if (action.includes('deactivate')) return 'fas fa-user-times';
    if (action.includes('role')) return 'fas fa-user-shield';
    return 'fas fa-cog';
  };

  const getActionBadgeClass = (action) => {
    if (action.includes('delete')) return 'bg-danger';
    if (action.includes('activate')) return 'bg-success';
    if (action.includes('deactivate')) return 'bg-warning';
    if (action.includes('role')) return 'bg-info';
    if (action.includes('view')) return 'bg-secondary';
    return 'bg-primary';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatAction = (action) => {
    return action.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, current: 1 })); // Reset to first page
  };

  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, current: newPage }));
  };

  return (
    <div
      className="container-fluid bg-light min-vh-100"
      style={{ marginTop: '85px', paddingTop: '2rem', paddingBottom: '2rem' }}
    >
      <div className="container-xxl">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1 className="display-5 fw-bold text-dark">
            <i className="fas fa-history text-success me-3"></i>
            Admin Activities
          </h1>
          <Link href="/admin" className="btn btn-outline-secondary">
            <i className="fas fa-arrow-left me-2"></i>
            Back to Dashboard
          </Link>
        </div>

        {/* Statistics Cards */}
        <div className="row mb-4">
          <div className="col-lg-3 col-md-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body text-center">
                <div className="text-primary mb-2">
                  <i className="fas fa-history fa-2x"></i>
                </div>
                <h3 className="fw-bold text-dark">
                  {stats.totalActivities.toLocaleString()}
                </h3>
                <p className="text-muted mb-0 small">Total Activities</p>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body text-center">
                <div className="text-success mb-2">
                  <i className="fas fa-calendar-day fa-2x"></i>
                </div>
                <h3 className="fw-bold text-dark">
                  {stats.todayActivities.toLocaleString()}
                </h3>
                <p className="text-muted mb-0 small">Today's Activities</p>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body text-center">
                <div className="text-info mb-2">
                  <i className="fas fa-users fa-2x"></i>
                </div>
                <h3 className="fw-bold text-dark">
                  {stats.userManagementActions.toLocaleString()}
                </h3>
                <p className="text-muted mb-0 small">User Actions</p>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body text-center">
                <div className="text-warning mb-2">
                  <i className="fas fa-file-alt fa-2x"></i>
                </div>
                <h3 className="fw-bold text-dark">
                  {stats.reportActions.toLocaleString()}
                </h3>
                <p className="text-muted mb-0 small">Report Actions</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-3">
                <label className="form-label small">Action Type</label>
                <select
                  className="form-select"
                  value={filters.action}
                  onChange={(e) => handleFilterChange('action', e.target.value)}
                >
                  <option value="all">All Actions</option>
                  <option value="user">User Management</option>
                  <option value="report">Report Management</option>
                  <option value="login">Login Activities</option>
                  <option value="delete">Delete Actions</option>
                  <option value="activate">Activate Actions</option>
                  <option value="deactivate">Deactivate Actions</option>
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label small">Start Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={filters.startDate}
                  onChange={(e) =>
                    handleFilterChange('startDate', e.target.value)
                  }
                />
              </div>
              <div className="col-md-2">
                <label className="form-label small">End Date</label>
                <input
                  type="date"
                  className="form-control"
                  value={filters.endDate}
                  onChange={(e) =>
                    handleFilterChange('endDate', e.target.value)
                  }
                />
              </div>
              <div className="col-md-3">
                <label className="form-label small">Sort By</label>
                <select
                  className="form-select"
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="action">By Action Type</option>
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label small">&nbsp;</label>
                <button
                  className="btn btn-outline-secondary w-100 d-block"
                  onClick={fetchActivities}
                >
                  <i className="fas fa-sync-alt me-2"></i>
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Activities List */}
        <div className="card border-0 shadow-sm">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="text-muted mt-2">Loading activities...</p>
              </div>
            ) : error ? (
              <div className="text-center py-5">
                <div className="text-danger mb-3">
                  <i className="fas fa-exclamation-triangle fa-3x"></i>
                </div>
                <h5 className="text-danger">Error Loading Activities</h5>
                <p className="text-muted">{error}</p>
                <button className="btn btn-primary" onClick={fetchActivities}>
                  <i className="fas fa-retry me-2"></i>
                  Try Again
                </button>
              </div>
            ) : activities.length === 0 ? (
              <div className="text-center py-5">
                <div className="text-muted mb-3">
                  <i className="fas fa-history fa-3x"></i>
                </div>
                <h5 className="text-muted">No Activities Found</h5>
                <p className="text-muted">Try adjusting your filter criteria</p>
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {activities.map((activity, index) => (
                  <div key={activity._id || index} className="list-group-item">
                    <div className="d-flex align-items-start">
                      <div className="flex-shrink-0 me-3">
                        <div
                          className="bg-light rounded-circle text-center"
                          style={{
                            width: '48px',
                            height: '48px',
                            lineHeight: '48px',
                          }}
                        >
                          <i
                            className={`${getActionIcon(
                              activity.action
                            )} text-primary`}
                          ></i>
                        </div>
                      </div>
                      <div className="flex-grow-1">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <div>
                            <h6 className="mb-1 fw-bold">
                              {activity.adminDetails
                                ? `${activity.adminDetails.firstName} ${activity.adminDetails.lastName}`
                                : 'Unknown Admin'}
                            </h6>
                            <small className="text-muted">
                              {activity.adminDetails?.email}
                            </small>
                          </div>
                          <div className="text-end">
                            <span
                              className={`badge ${getActionBadgeClass(
                                activity.action
                              )} mb-1`}
                            >
                              {formatAction(activity.action)}
                            </span>
                            <br />
                            <small className="text-muted">
                              {formatDate(activity.timestamp)}
                            </small>
                          </div>
                        </div>

                        {/* Activity Details */}
                        {activity.details &&
                          Object.keys(activity.details).length > 0 && (
                            <div className="mt-2">
                              <small className="text-muted">
                                {activity.details.count && (
                                  <span className="me-3">
                                    <i className="fas fa-hashtag me-1"></i>
                                    Count: {activity.details.count}
                                  </span>
                                )}
                                {activity.details.resultsCount && (
                                  <span className="me-3">
                                    <i className="fas fa-list me-1"></i>
                                    Results: {activity.details.resultsCount}
                                  </span>
                                )}
                                {activity.details.newRole && (
                                  <span className="me-3">
                                    <i className="fas fa-user-tag me-1"></i>
                                    New Role: {activity.details.newRole}
                                  </span>
                                )}
                                {activity.details.permanent !== undefined && (
                                  <span className="me-3">
                                    <i className="fas fa-exclamation-triangle me-1"></i>
                                    {activity.details.permanent
                                      ? 'Permanent'
                                      : 'Soft Delete'}
                                  </span>
                                )}
                              </small>
                            </div>
                          )}

                        {/* IP and User Agent */}
                        <div className="mt-2">
                          <small className="text-muted">
                            <i className="fas fa-globe me-1"></i>
                            IP: {activity.ipAddress || 'unknown'}
                            {activity.userAgent &&
                              activity.userAgent !== 'unknown' && (
                                <span className="ms-3">
                                  <i className="fas fa-desktop me-1"></i>
                                  {activity.userAgent.substring(0, 50)}...
                                </span>
                              )}
                          </small>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pagination */}
          {pagination.total > 1 && (
            <div className="card-footer bg-light">
              <div className="d-flex justify-content-between align-items-center">
                <small className="text-muted">
                  Showing {(pagination.current - 1) * pagination.limit + 1} to{' '}
                  {Math.min(
                    pagination.current * pagination.limit,
                    pagination.totalActivities
                  )}{' '}
                  of {pagination.totalActivities} activities
                </small>
                <nav>
                  <ul className="pagination pagination-sm mb-0">
                    <li
                      className={`page-item ${
                        pagination.current === 1 ? 'disabled' : ''
                      }`}
                    >
                      <button
                        className="page-link"
                        onClick={() => handlePageChange(pagination.current - 1)}
                        disabled={pagination.current === 1}
                      >
                        Previous
                      </button>
                    </li>
                    {[...Array(Math.min(5, pagination.total))].map((_, i) => {
                      const page = i + 1;
                      return (
                        <li
                          key={page}
                          className={`page-item ${
                            pagination.current === page ? 'active' : ''
                          }`}
                        >
                          <button
                            className="page-link"
                            onClick={() => handlePageChange(page)}
                          >
                            {page}
                          </button>
                        </li>
                      );
                    })}
                    <li
                      className={`page-item ${
                        pagination.current === pagination.total
                          ? 'disabled'
                          : ''
                      }`}
                    >
                      <button
                        className="page-link"
                        onClick={() => handlePageChange(pagination.current + 1)}
                        disabled={pagination.current === pagination.total}
                      >
                        Next
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Export the component wrapped with admin authentication
export default withAdminAuth(AdminActivitiesContent);
