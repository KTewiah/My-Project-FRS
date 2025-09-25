'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUserAuth } from '../../../contexts/UserAuthContext';
import { ProtectedRoute } from '../../../components/ProtectedRoute';

function InvestigatorReportsContent() {
  const { user, getToken } = useUserAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  // State management
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({});

  // Filter states
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || 'all',
    fraudType: searchParams.get('fraudType') || 'all',
    priority: searchParams.get('priority') || 'all',
    dateRange: searchParams.get('dateRange') || 'all',
    sortBy: searchParams.get('sortBy') || 'newest',
    page: parseInt(searchParams.get('page')) || 1,
    limit: parseInt(searchParams.get('limit')) || 20,
  });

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

  // Load reports based on current filters
  const loadReports = async () => {
    try {
      setError(null);
      setLoading(true);

      // Build query string
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all') {
          queryParams.set(key, value.toString());
        }
      });

      const response = await investigatorFetch(
        `/api/investigator/reports?${queryParams.toString()}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch reports');
      }

      const data = await response.json();

      setReports(data.data || []);
      setPagination(data.pagination || {});

      // Update URL
      const newUrl = `${window.location.pathname}?${queryParams.toString()}`;
      window.history.replaceState(null, '', newUrl);
    } catch (err) {
      console.error('Error loading reports:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Update filters
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1, // Reset to first page when filtering
    }));
  };

  // Handle page change
  const handlePageChange = (newPage) => {
    setFilters((prev) => ({
      ...prev,
      page: newPage,
    }));
  };

  // Load reports when filters change
  useEffect(() => {
    if (user && user.role === 'investigator') {
      loadReports();
    }
  }, [user, filters]);

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      search: '',
      status: 'all',
      fraudType: 'all',
      priority: 'all',
      dateRange: 'all',
      sortBy: 'newest',
      page: 1,
      limit: 20,
    });
  };

  // Status update function
  const updateReportStatus = async (reportId, newStatus, notes = '') => {
    try {
      const response = await investigatorFetch(
        `/api/investigator/reports/${reportId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: newStatus,
            investigationNotes: notes,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to update report status');
      }

      // Reload reports to get updated data
      await loadReports();

      alert(`Report status updated to ${newStatus.replace('_', ' ')}`);
    } catch (err) {
      console.error('Error updating report status:', err);
      alert('Failed to update report status');
    }
  };

  if (!user || user.role !== 'investigator') {
    return <div>Access denied</div>;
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
                  <li className="breadcrumb-item active">Reports</li>
                </ol>
              </nav>
              <h1 className="h3 mb-0 text-dark">
                <i className="fas fa-file-alt text-primary me-3"></i>
                Assigned Reports
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid px-4 py-4">
        {/* Filters Section */}
        <div className="card mb-4">
          <div className="card-header bg-white">
            <h5 className="mb-0">
              <i className="fas fa-filter text-primary me-2"></i>
              Filters & Search
            </h5>
          </div>
          <div className="card-body">
            <div className="row g-3">
              {/* Search */}
              <div className="col-md-4">
                <label className="form-label small fw-bold">Search</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search reports..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                />
              </div>

              {/* Status Filter */}
              <div className="col-md-2">
                <label className="form-label small fw-bold">Status</label>
                <select
                  className="form-select"
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="assigned">Assigned</option>
                  <option value="under_review">Under Review</option>
                  <option value="completed">Completed</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              {/* Priority Filter */}
              <div className="col-md-2">
                <label className="form-label small fw-bold">Priority</label>
                <select
                  className="form-select"
                  value={filters.priority}
                  onChange={(e) =>
                    handleFilterChange('priority', e.target.value)
                  }
                >
                  <option value="all">All Priorities</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              {/* Fraud Type Filter */}
              <div className="col-md-2">
                <label className="form-label small fw-bold">Fraud Type</label>
                <select
                  className="form-select"
                  value={filters.fraudType}
                  onChange={(e) =>
                    handleFilterChange('fraudType', e.target.value)
                  }
                >
                  <option value="all">All Types</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="banking">Banking</option>
                  <option value="online_shopping">Online Shopping</option>
                  <option value="social_media">Social Media</option>
                  <option value="job_scholarship">Job/Scholarship</option>
                  <option value="investment_ponzi">Investment/Ponzi</option>
                  <option value="impersonation">Impersonation</option>
                  <option value="lottery_promo">Lottery/Promo</option>
                </select>
              </div>

              {/* Sort */}
              <div className="col-md-2">
                <label className="form-label small fw-bold">Sort By</label>
                <select
                  className="form-select"
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="priority">By Priority</option>
                  <option value="status">By Status</option>
                  <option value="assignedDate">By Assigned Date</option>
                </select>
              </div>
            </div>

            <div className="row mt-3">
              <div className="col-12">
                <button
                  className="btn btn-outline-secondary me-2"
                  onClick={clearFilters}
                >
                  <i className="fas fa-times me-1"></i>
                  Clear Filters
                </button>
                <span className="text-muted small">
                  {reports.length} report(s) found
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Reports Table */}
        <div className="card">
          <div className="card-header bg-white">
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">
                <i className="fas fa-list text-primary me-2"></i>
                Reports ({pagination.totalReports || 0})
              </h5>
              <div>
                <select
                  className="form-select form-select-sm"
                  value={filters.limit}
                  onChange={(e) =>
                    handleFilterChange('limit', parseInt(e.target.value))
                  }
                >
                  <option value={10}>10 per page</option>
                  <option value={20}>20 per page</option>
                  <option value={50}>50 per page</option>
                </select>
              </div>
            </div>
          </div>
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2 text-muted">Loading reports...</p>
              </div>
            ) : error ? (
              <div className="text-center py-5">
                <i className="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                <h6 className="text-danger">Error Loading Reports</h6>
                <p className="text-muted">{error}</p>
                <button className="btn btn-primary" onClick={loadReports}>
                  <i className="fas fa-refresh me-2"></i>
                  Try Again
                </button>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-5">
                <i className="fas fa-inbox fa-3x text-muted mb-3"></i>
                <h6 className="text-muted">No Reports Found</h6>
                <p className="text-muted small">
                  {Object.values(filters).some(
                    (v) => v && v !== 'all' && v !== 1 && v !== 20
                  )
                    ? 'Try adjusting your filters'
                    : 'No reports have been assigned to you yet'}
                </p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Report ID</th>
                      <th>Fraud Type</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Assigned Date</th>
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
                          <span className="badge bg-light text-dark">
                            {report.fraudType?.replace('_', ' ')}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              report.status === 'assigned'
                                ? 'bg-warning'
                                : report.status === 'under_review'
                                ? 'bg-info'
                                : report.status === 'completed'
                                ? 'bg-success'
                                : report.status === 'closed'
                                ? 'bg-secondary'
                                : 'bg-primary'
                            }`}
                          >
                            {report.status?.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              report.priority === 'high'
                                ? 'bg-danger'
                                : report.priority === 'medium'
                                ? 'bg-warning'
                                : 'bg-info'
                            }`}
                          >
                            {report.priority?.toUpperCase() || 'NORMAL'}
                          </span>
                        </td>
                        <td>
                          <small>
                            {new Date(
                              report.assignedAt || report.createdAt
                            ).toLocaleDateString()}
                          </small>
                        </td>
                        <td>
                          <small>
                            {new Date(
                              report.updatedAt || report.createdAt
                            ).toLocaleDateString()}
                          </small>
                        </td>
                        <td>
                          <div className="btn-group btn-group-sm">
                            <Link
                              href={`/investigator/reports/${report._id}`}
                              className="btn btn-outline-primary"
                              title="View Details"
                            >
                              <i className="fas fa-eye"></i>
                            </Link>

                            {/* Quick Status Update Dropdown */}
                            <div className="btn-group" role="group">
                              <button
                                type="button"
                                className="btn btn-outline-secondary dropdown-toggle"
                                data-bs-toggle="dropdown"
                                title="Update Status"
                              >
                                <i className="fas fa-edit"></i>
                              </button>
                              <ul className="dropdown-menu">
                                {report.status !== 'under_review' && (
                                  <li>
                                    <button
                                      className="dropdown-item"
                                      onClick={() =>
                                        updateReportStatus(
                                          report._id,
                                          'under_review'
                                        )
                                      }
                                    >
                                      <i className="fas fa-search text-info me-2"></i>
                                      Mark as Under Review
                                    </button>
                                  </li>
                                )}
                                {report.status !== 'completed' && (
                                  <li>
                                    <button
                                      className="dropdown-item"
                                      onClick={() =>
                                        updateReportStatus(
                                          report._id,
                                          'completed'
                                        )
                                      }
                                    >
                                      <i className="fas fa-check text-success me-2"></i>
                                      Mark as Completed
                                    </button>
                                  </li>
                                )}
                                <li>
                                  <hr className="dropdown-divider" />
                                </li>
                                <li>
                                  <Link
                                    href={`/investigator/reports/${report._id}?action=update`}
                                    className="dropdown-item"
                                  >
                                    <i className="fas fa-edit text-primary me-2"></i>
                                    Full Update
                                  </Link>
                                </li>
                              </ul>
                            </div>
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
          {pagination.totalPages > 1 && (
            <div className="card-footer bg-white">
              <div className="d-flex justify-content-between align-items-center">
                <div className="text-muted small">
                  Showing {(pagination.current - 1) * pagination.limit + 1} to{' '}
                  {Math.min(
                    pagination.current * pagination.limit,
                    pagination.totalReports
                  )}{' '}
                  of {pagination.totalReports} reports
                </div>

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

                    {Array.from(
                      { length: Math.min(5, pagination.totalPages) },
                      (_, i) => {
                        const pageNum = Math.max(
                          1,
                          Math.min(
                            pagination.current - 2 + i,
                            pagination.totalPages - 4 + i
                          )
                        );
                        return (
                          <li
                            key={pageNum}
                            className={`page-item ${
                              pagination.current === pageNum ? 'active' : ''
                            }`}
                          >
                            <button
                              className="page-link"
                              onClick={() => handlePageChange(pageNum)}
                            >
                              {pageNum}
                            </button>
                          </li>
                        );
                      }
                    )}

                    <li
                      className={`page-item ${
                        pagination.current === pagination.totalPages
                          ? 'disabled'
                          : ''
                      }`}
                    >
                      <button
                        className="page-link"
                        onClick={() => handlePageChange(pagination.current + 1)}
                        disabled={pagination.current === pagination.totalPages}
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

export default function InvestigatorReports() {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['investigator']}>
      <InvestigatorReportsContent />
    </ProtectedRoute>
  );
}
