'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useUserAuth } from '../../../contexts/UserAuthContext';
import { ProtectedRoute } from '../../../components/ProtectedRoute';

function UserReportsContent() {
  const { user, getToken } = useUserAuth();
  const searchParams = useSearchParams();
  const [reports, setReports] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    status: searchParams.get('status') || 'all',
    sortBy: searchParams.get('sortBy') || 'newest',
    page: parseInt(searchParams.get('page') || '1'),
    limit: 20,
  });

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

  // Load user reports
  const loadReports = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        status: filters.status,
        sortBy: filters.sortBy,
        page: filters.page.toString(),
        limit: filters.limit.toString(),
      });

      const response = await userFetch(`/api/user/my-reports?${params}`);

      if (!response.ok) {
        throw new Error('Failed to load reports');
      }

      const data = await response.json();

      if (data.success) {
        setReports(data.data || []);
        setSummary(data.summary || {});
        setPagination(data.pagination || {});
      } else {
        throw new Error(data.message || 'Failed to load reports');
      }
    } catch (err) {
      console.error('Error loading reports:', err);
      setError('Failed to load your reports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [user, filters]);

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key !== 'page' ? 1 : value, // Reset to page 1 when changing filters
    }));
  };

  // Get status badge class
  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-secondary';
      case 'assigned':
        return 'bg-warning';
      case 'under_review':
        return 'bg-info';
      case 'completed':
        return 'bg-success';
      case 'verified':
        return 'bg-success';
      case 'closed':
        return 'bg-dark';
      case 'rejected':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  };

  // Get priority badge class
  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-danger';
      case 'medium':
        return 'bg-warning';
      case 'low':
        return 'bg-info';
      default:
        return 'bg-secondary';
    }
  };

  // Format currency amount
  const formatAmount = (amount, currency = 'GHS') => {
    if (!amount || amount === 0) return 'Not specified';
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  if (!user) {
    return <div>Loading...</div>;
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
                    <Link href="/profile" className="text-decoration-none">
                      Profile
                    </Link>
                  </li>
                  <li className="breadcrumb-item active">My Reports</li>
                </ol>
              </nav>
              <h1 className="h3 mb-0 text-dark">
                <i className="fas fa-file-alt text-primary me-3"></i>
                My Fraud Reports
              </h1>
              <p className="text-muted mb-0">
                Track the progress of your submitted fraud reports
              </p>
            </div>
            <div className="col-auto">
              <Link href="/report" className="btn btn-primary">
                <i className="fas fa-plus me-2"></i>
                New Report
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid px-4 py-4">
        {/* Summary Statistics */}
        <div className="row mb-4">
          <div className="col-12">
            <h5 className="mb-3">
              <i className="fas fa-chart-bar text-primary me-2"></i>
              Report Summary
            </h5>
          </div>

          <div className="col-lg-2 col-md-4 col-sm-6 mb-3">
            <div className="card bg-primary text-white h-100">
              <div className="card-body text-center">
                <h4 className="mb-1">{summary.total || 0}</h4>
                <small>Total Reports</small>
              </div>
            </div>
          </div>

          <div className="col-lg-2 col-md-4 col-sm-6 mb-3">
            <div className="card bg-secondary text-white h-100">
              <div className="card-body text-center">
                <h4 className="mb-1">{summary.pending || 0}</h4>
                <small>Pending Review</small>
              </div>
            </div>
          </div>

          <div className="col-lg-2 col-md-4 col-sm-6 mb-3">
            <div className="card bg-warning text-white h-100">
              <div className="card-body text-center">
                <h4 className="mb-1">{summary.assigned || 0}</h4>
                <small>Assigned</small>
              </div>
            </div>
          </div>

          <div className="col-lg-2 col-md-4 col-sm-6 mb-3">
            <div className="card bg-info text-white h-100">
              <div className="card-body text-center">
                <h4 className="mb-1">{summary.underReview || 0}</h4>
                <small>Under Review</small>
              </div>
            </div>
          </div>

          <div className="col-lg-2 col-md-4 col-sm-6 mb-3">
            <div className="card bg-success text-white h-100">
              <div className="card-body text-center">
                <h4 className="mb-1">{summary.completed || 0}</h4>
                <small>Completed</small>
              </div>
            </div>
          </div>

          <div className="col-lg-2 col-md-4 col-sm-6 mb-3">
            <div className="card bg-success text-white h-100">
              <div className="card-body text-center">
                <h4 className="mb-1">{summary.verified || 0}</h4>
                <small>Verified</small>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="row mb-4">
          <div className="col-md-6 col-lg-4 mb-3">
            <label className="form-label small text-muted">
              Filter by Status
            </label>
            <select
              className="form-select"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Review</option>
              <option value="assigned">Assigned to Investigator</option>
              <option value="under_review">Under Review</option>
              <option value="completed">Completed</option>
              <option value="verified">Verified</option>
              <option value="closed">Closed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="col-md-6 col-lg-4 mb-3">
            <label className="form-label small text-muted">Sort by</label>
            <select
              className="form-select"
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="status">Status</option>
              <option value="priority">Priority</option>
            </select>
          </div>

          <div className="col-md-6 col-lg-4 mb-3 d-flex align-items-end">
            <button
              className="btn btn-outline-secondary"
              onClick={() =>
                setFilters({
                  status: 'all',
                  sortBy: 'newest',
                  page: 1,
                  limit: 20,
                })
              }
            >
              <i className="fas fa-undo me-2"></i>
              Clear Filters
            </button>
          </div>
        </div>

        {/* Reports Table */}
        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-header bg-white">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="fas fa-list text-primary me-2"></i>
                    Your Reports
                    {pagination.totalReports > 0 && (
                      <span className="text-muted ms-2">
                        ({pagination.totalReports} total)
                      </span>
                    )}
                  </h5>
                </div>
              </div>

              <div className="card-body p-0">
                {loading ? (
                  <div className="text-center py-5">
                    <div
                      className="spinner-border text-primary mb-3"
                      role="status"
                    >
                      <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="text-muted">Loading your reports...</p>
                  </div>
                ) : error ? (
                  <div className="text-center py-5">
                    <i className="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                    <h6 className="text-danger">Error Loading Reports</h6>
                    <p className="text-muted">{error}</p>
                    <button className="btn btn-primary" onClick={loadReports}>
                      <i className="fas fa-retry me-2"></i>
                      Try Again
                    </button>
                  </div>
                ) : reports.length === 0 ? (
                  <div className="text-center py-5">
                    <i className="fas fa-inbox fa-3x text-muted mb-3"></i>
                    <h6 className="text-muted">No Reports Found</h6>
                    <p className="text-muted small">
                      {filters.status === 'all'
                        ? "You haven't submitted any fraud reports yet"
                        : `No reports found with status: ${filters.status}`}
                    </p>
                    <Link href="/report" className="btn btn-primary">
                      <i className="fas fa-plus me-2"></i>
                      Submit Your First Report
                    </Link>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Report #</th>
                          <th>Type</th>
                          <th>Status</th>
                          <th>Priority</th>
                          <th>Amount Lost</th>
                          <th>Submitted</th>
                          <th>Last Updated</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reports.map((report) => (
                          <tr key={report._id}>
                            <td>
                              <span className="badge bg-secondary">
                                {report.reportNumber}
                              </span>
                            </td>
                            <td>
                              <div>
                                <strong className="d-block">
                                  {report.fraudType}
                                </strong>
                                <small
                                  className="text-muted text-truncate"
                                  style={{ maxWidth: '150px' }}
                                >
                                  {report.title}
                                </small>
                              </div>
                            </td>
                            <td>
                              <span
                                className={`badge ${getStatusBadgeClass(
                                  report.status
                                )}`}
                              >
                                {report.status?.replace('_', ' ').toUpperCase()}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`badge ${getPriorityBadgeClass(
                                  report.priority
                                )}`}
                              >
                                {(report.priority || 'normal').toUpperCase()}
                              </span>
                            </td>
                            <td>
                              {formatAmount(report.amountLost, report.currency)}
                            </td>
                            <td>
                              <small>
                                {new Date(
                                  report.createdAt
                                ).toLocaleDateString()}
                              </small>
                            </td>
                            <td>
                              <small>
                                {new Date(
                                  report.updatedAt
                                ).toLocaleDateString()}
                              </small>
                            </td>
                            <td>
                              <div className="btn-group btn-group-sm">
                                <Link
                                  href={`/user/reports/${report._id}`}
                                  className="btn btn-outline-primary btn-sm"
                                  title="View Details"
                                >
                                  <i className="fas fa-eye"></i>
                                </Link>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Pagination */}
              {pagination.total > 1 && (
                <div className="card-footer bg-light">
                  <div className="d-flex justify-content-between align-items-center">
                    <small className="text-muted">
                      Showing page {pagination.current} of {pagination.total}
                    </small>
                    <div>
                      <button
                        className="btn btn-sm btn-outline-secondary me-2"
                        disabled={pagination.current <= 1}
                        onClick={() =>
                          handleFilterChange('page', pagination.current - 1)
                        }
                      >
                        <i className="fas fa-chevron-left"></i> Previous
                      </button>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        disabled={!pagination.hasMore}
                        onClick={() =>
                          handleFilterChange('page', pagination.current + 1)
                        }
                      >
                        Next <i className="fas fa-chevron-right"></i>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UserReports() {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['user']}>
      <UserReportsContent />
    </ProtectedRoute>
  );
}
