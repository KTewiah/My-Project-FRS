'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useUserAuth } from '../../contexts/UserAuthContext';
import { ProtectedRoute } from '../../components/ProtectedRoute';
import { Dropdown, DropdownButton } from 'react-bootstrap';

function InvestigatorDashboardContent() {
  const { user, getToken } = useUserAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Helper function to make authenticated API calls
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

  // Load dashboard data
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setError(null);
        setLoading(true);

        const [reportsResponse, statsResponse] = await Promise.allSettled([
          investigatorFetch('/api/investigator/reports'),
          investigatorFetch('/api/investigator/stats'),
        ]);

        const data = {};

        // Handle reports
        if (reportsResponse.status === 'fulfilled') {
          if (!reportsResponse.value.ok) {
            console.warn('Failed to load reports data');
            data.reports = [];
          } else {
            let reportsData;
            try {
              reportsData = await reportsResponse.value.json();
              data.reports = reportsData.data || [];
              data.pagination = reportsData.pagination || {};
            } catch (e) {
              console.error('Response was not valid JSON', e);
              data.reports = [];
            }
          }
        } else {
          console.warn('Failed to load reports data');
          data.reports = [];
        }

        // Handle stats
        if (statsResponse.status === 'fulfilled' && statsResponse.value.ok) {
          const statsData = await statsResponse.value.json();
          data.stats = statsData.data || {};
        } else {
          console.warn('Failed to load stats data');
          data.stats = {};
        }

        setDashboardData(data);
      } catch (err) {
        console.error('Dashboard data loading error:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    if (user && user.role === 'investigator') {
      loadDashboardData();
    }
  }, [user]);

  const handleStatusUpdate = async (reportId, newStatus) => {
    try {
      const response = await investigatorFetch(
        `/api/investigator/reports/${reportId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus }),
        }
      );
      if (!response.ok) throw new Error('Failed to update status');
      window.location.reload();
    } catch (err) {
      alert('Error updating status: ' + err.message);
    }
  };

  // Loading state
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
          <h5 className="text-muted">Loading Investigator Dashboard...</h5>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="container-fluid bg-light min-vh-100">
        <div className="container py-5">
          <div className="row justify-content-center">
            <div className="col-md-6">
              <div className="card border-danger">
                <div className="card-body text-center">
                  <i className="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                  <h4 className="text-danger">Error Loading Dashboard</h4>
                  <p className="text-muted">{error}</p>
                  <button
                    className="btn btn-primary"
                    onClick={() => window.location.reload()}
                  >
                    <i className="fas fa-refresh me-2"></i>
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const stats = dashboardData?.stats || {};
  const reports = dashboardData?.reports || [];

  return (
    <div className="container-fluid bg-light min-vh-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-bottom">
        <div className="container-fluid px-4 py-3">
          <div className="row align-items-center">
            <div className="col">
              <h1 className="h3 mb-0 text-dark">
                <i className="fas fa-search text-primary me-3"></i>
                Investigator Dashboard
              </h1>
              <p className="text-muted mb-0">
                Welcome back, {user?.firstName} {user?.lastName}
              </p>
            </div>
            <div className="col-auto">
              <Link
                href="/investigator/profile"
                className="btn btn-outline-secondary"
              >
                <i className="fas fa-user me-2"></i>
                Profile
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid px-4 py-4">
        {/* Overview Statistics */}
        <div className="row mb-4 justify-content-center">
          <div className="col-12 text-center">
            <h4 className="mb-3">
              <i className="fas fa-chart-bar text-primary me-2"></i>
              Overview & Analytics
            </h4>
          </div>

          {/* Removed Total Assigned card */}

          <div className="col-lg-3 col-md-6 mb-3 d-flex justify-content-center">
            <div
              className="card bg-warning text-white h-100"
              style={{ minWidth: '220px' }}
            >
              <div className="card-body">
                <div className="d-flex justify-content-between">
                  <div>
                    <h6 className="card-title opacity-75">
                      Under Investigation
                    </h6>
                    <h2 className="mb-0">{stats.investigating || 0}</h2>
                  </div>
                  <div className="align-self-center">
                    <i className="fas fa-user-secret fa-2x opacity-75"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-3 col-md-6 mb-3 d-flex justify-content-center">
            <div
              className="card bg-success text-white h-100"
              style={{ minWidth: '220px' }}
            >
              <div className="card-body">
                <div className="d-flex justify-content-between">
                  <div>
                    <h6 className="card-title opacity-75">Completed</h6>
                    <h2 className="mb-0">{stats.completed || 0}</h2>
                  </div>
                  <div className="align-self-center">
                    <i className="fas fa-check-circle fa-2x opacity-75"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Reports Table */}
        <div className="row">
          <div className="col-12 col-lg-8 mb-4">
            <div
              className="card"
              style={{
                width: '98vw',
                // maxWidth: '100%',
                border: 'none',
                marginLeft: ' -2vw',
                marginRight: '-2vw',
              }}
            >
              <div
                className="card-header bg-white w-100"
                style={{ paddingLeft: '5px', paddingRight: '5px' }}
              >
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="fas fa-clock text-primary me-2"></i>
                    Recent Reports
                  </h5>
                  <Link
                    href="/investigator/reports"
                    className="btn btn-sm btn-outline-primary"
                  >
                    View All
                  </Link>
                </div>
              </div>
              <div
                className="table-responsive"
                style={{ width: '100%', paddingLeft: '0', paddingRight: '0' }}
              >
                <table
                  className="table table-striped table-hover table-bordered rounded mb-0"
                  style={{
                    width: '100%',
                    minWidth: '100%',
                    overflow: 'hidden',
                  }}
                >
                  <thead className="table-light">
                    <tr>
                      <th className="text-center">Report ID</th>
                      <th className="text-center">Fraud Type</th>
                      <th className="text-center">Status</th>
                      <th className="text-center">Priority</th>
                      <th className="text-center">Assigned Date</th>
                      <th className="text-center">Actions</th>
                      <th className="text-center">Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.slice(0, 10).map((report) => (
                      <tr key={report._id} className="align-middle">
                        <td className="text-center">
                          <span className="badge bg-secondary px-2 py-1 rounded-pill">
                            {report.reportNumber}
                          </span>
                        </td>
                        <td className="text-center">{report.fraudType}</td>
                        <td className="text-center">
                          <span
                            className={`badge px-2 py-1 rounded-pill ${
                              report.status === 'completed'
                                ? 'bg-success'
                                : report.status === 'under_review'
                                ? 'bg-info'
                                : report.status === 'assigned'
                                ? 'bg-warning'
                                : 'bg-secondary'
                            }`}
                          >
                            {report.status === 'assigned'
                              ? 'INVESTIGATING'
                              : report.status?.replace('_', ' ').toUpperCase()}
                          </span>
                          {/* Progress marker */}
                          {report.status === 'completed' && (
                            <span className="ms-2 text-success">
                              <i
                                className="fas fa-check-circle"
                                title="Completed"
                              ></i>
                            </span>
                          )}
                          {report.status === 'under_review' && (
                            <span className="ms-2 text-info">
                              <i
                                className="fas fa-search"
                                title="Under Review"
                              ></i>
                            </span>
                          )}
                          {report.status === 'assigned' && (
                            <span className="ms-2 text-warning">
                              <i
                                className="fas fa-hourglass-half"
                                title="Investigating"
                              ></i>
                            </span>
                          )}
                        </td>
                        <td className="text-center">
                          <span
                            className={`badge px-2 py-1 rounded-pill ${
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
                        <td className="text-center">
                          {new Date(
                            report.assignedAt || report.createdAt
                          ).toLocaleDateString()}
                        </td>
                        <td className="text-center">
                          <Link
                            href={`/investigator/reports/${report._id}`}
                            className="btn btn-sm btn-outline-primary rounded-pill px-3"
                          >
                            <i className="fas fa-eye me-1"></i>
                            View
                          </Link>
                        </td>
                        <td className="text-center">
                          <DropdownButton
                            id={`dropdown-status-${report._id}`}
                            title="Update Status"
                            variant="outline-primary"
                            size="sm"
                          >
                            <Dropdown.Item
                              onClick={() =>
                                handleStatusUpdate(report._id, 'investigating')
                              }
                            >
                              Mark as Investigating
                            </Dropdown.Item>
                            <Dropdown.Item
                              onClick={() =>
                                handleStatusUpdate(report._id, 'completed')
                              }
                            >
                              Mark as Completed
                            </Dropdown.Item>
                          </DropdownButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function InvestigatorDashboard() {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['investigator']}>
      <InvestigatorDashboardContent />
    </ProtectedRoute>
  );
}
