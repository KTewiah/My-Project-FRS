'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUserAuth } from '../../../../../contexts/UserAuthContext';
import { ProtectedRoute } from '../../../../../components/ProtectedRoute';

function UserReportDetailContent() {
  const { reportId } = useParams();
  const router = useRouter();
  const { user, getToken } = useUserAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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

  // Load report details
  const loadReportDetails = async () => {
    if (!user || !reportId) return;

    try {
      setLoading(true);
      setError(null);

      const response = await userFetch(`/api/user/reports/${reportId}`);

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Report not found or access denied');
        }
        throw new Error('Failed to load report details');
      }

      const data = await response.json();

      if (data.success) {
        setReport(data.data);
      } else {
        throw new Error(data.message || 'Failed to load report details');
      }
    } catch (err) {
      console.error('Error loading report details:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportDetails();
  }, [user, reportId]);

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
          <h5 className="text-muted">Loading Report Details...</h5>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-fluid bg-light min-vh-100">
        <div className="container py-5">
          <div className="row justify-content-center">
            <div className="col-md-6">
              <div className="card border-danger">
                <div className="card-body text-center">
                  <i className="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                  <h4 className="text-danger">Error Loading Report</h4>
                  <p className="text-muted">{error}</p>
                  <div>
                    <button
                      className="btn btn-primary me-2"
                      onClick={() => router.back()}
                    >
                      <i className="fas fa-arrow-left me-2"></i>
                      Go Back
                    </button>
                    <button
                      className="btn btn-outline-primary"
                      onClick={loadReportDetails}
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
      </div>
    );
  }

  if (!report) {
    return (
      <div className="container-fluid bg-light min-vh-100">
        <div className="container py-5">
          <div className="row justify-content-center">
            <div className="col-md-6">
              <div className="text-center">
                <i className="fas fa-file-times fa-3x text-muted mb-3"></i>
                <h4 className="text-muted">Report Not Found</h4>
                <p className="text-muted">
                  The report you're looking for doesn't exist or you don't have
                  access to it.
                </p>
                <Link href="/user/my-reports" className="btn btn-primary">
                  <i className="fas fa-arrow-left me-2"></i>
                  Back to My Reports
                </Link>
              </div>
            </div>
          </div>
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
                    <Link href="/profile" className="text-decoration-none">
                      Profile
                    </Link>
                  </li>
                  <li className="breadcrumb-item">
                    <Link
                      href="/user/my-reports"
                      className="text-decoration-none"
                    >
                      My Reports
                    </Link>
                  </li>
                  <li className="breadcrumb-item active">Report Details</li>
                </ol>
              </nav>
              <h1 className="h3 mb-0 text-dark">
                <i className="fas fa-file-alt text-primary me-3"></i>
                Report #{report.reportNumber}
              </h1>
              <p className="text-muted mb-0">
                Submitted on {new Date(report.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="col-auto">
              <Link
                href="/user/my-reports"
                className="btn btn-outline-secondary"
              >
                <i className="fas fa-arrow-left me-2"></i>
                Back to Reports
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid px-4 py-4">
        <div className="row">
          {/* Main Report Details */}
          <div className="col-lg-8 mb-4">
            {/* Report Information */}
            <div className="card mb-4">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-info-circle text-primary me-2"></i>
                  Report Information
                </h5>
              </div>
              <div className="card-body">
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <strong>Fraud Type:</strong>
                    <p className="mb-0 text-muted">{report.fraudType}</p>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Status:</strong>
                    <div>
                      <span
                        className={`badge ${getStatusBadgeClass(
                          report.status
                        )} mt-1`}
                      >
                        {report.status?.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Priority:</strong>
                    <div>
                      <span
                        className={`badge ${getPriorityBadgeClass(
                          report.priority
                        )} mt-1`}
                      >
                        {(report.priority || 'normal').toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Amount Lost:</strong>
                    <p className="mb-0 text-muted">
                      {formatAmount(report.amountLost, report.currency)}
                    </p>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>Region:</strong>
                    <p className="mb-0 text-muted">{report.region}</p>
                  </div>
                  <div className="col-md-6 mb-3">
                    <strong>City:</strong>
                    <p className="mb-0 text-muted">
                      {report.city || 'Not specified'}
                    </p>
                  </div>
                  {report.location && (
                    <div className="col-12 mb-3">
                      <strong>Location Details:</strong>
                      <p className="mb-0 text-muted">{report.location}</p>
                    </div>
                  )}
                  <div className="col-12">
                    <strong>Description:</strong>
                    <div className="mt-2 p-3 bg-light rounded">
                      <p className="mb-0">{report.description}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Evidence Files */}
            {report.evidenceFiles && report.evidenceFiles.length > 0 && (
              <div className="card mb-4">
                <div className="card-header bg-white">
                  <h5 className="mb-0">
                    <i className="fas fa-paperclip text-primary me-2"></i>
                    Evidence Files
                  </h5>
                </div>
                <div className="card-body">
                  <div className="row">
                    {report.evidenceFiles.map((file, index) => (
                      <div key={index} className="col-md-6 mb-3">
                        <div className="card bg-light">
                          <div className="card-body text-center py-3">
                            <i className="fas fa-file fa-2x text-muted mb-2"></i>
                            <h6 className="card-title text-truncate">
                              {file.originalName}
                            </h6>
                            <small className="text-muted">
                              {file.fileType} •{' '}
                              {Math.round(file.fileSize / 1024)} KB
                            </small>
                            <div className="mt-2">
                              <small className="badge bg-info">
                                Evidence #{index + 1}
                              </small>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="alert alert-info mt-3">
                    <i className="fas fa-info-circle me-2"></i>
                    <strong>Note:</strong> Evidence files are securely stored
                    and reviewed by investigators. You cannot download them once
                    submitted for security reasons.
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Status Timeline Sidebar */}
          <div className="col-lg-4 mb-4">
            <div className="card">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-history text-primary me-2"></i>
                  Report Timeline
                </h5>
              </div>
              <div className="card-body">
                {report.statusProgression &&
                report.statusProgression.length > 0 ? (
                  <div className="timeline">
                    {report.statusProgression.map((status, index) => (
                      <div
                        key={index}
                        className="border-start border-3 border-primary ps-3 pb-3"
                      >
                        <div className="d-flex justify-content-between">
                          <strong
                            className={
                              status.status === 'submitted'
                                ? 'text-primary'
                                : status.status === 'assigned'
                                ? 'text-warning'
                                : status.status === 'under_review'
                                ? 'text-info'
                                : status.status === 'completed'
                                ? 'text-success'
                                : status.status === 'verified'
                                ? 'text-success'
                                : 'text-muted'
                            }
                          >
                            {status.status
                              .replace('_', ' ')
                              .charAt(0)
                              .toUpperCase() +
                              status.status.replace('_', ' ').slice(1)}
                          </strong>
                          <small className="text-muted">
                            {new Date(status.timestamp).toLocaleDateString()}
                          </small>
                        </div>
                        <small className="text-muted">
                          {status.description}
                        </small>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">
                    No timeline information available
                  </p>
                )}
              </div>
            </div>

            {/* Report Dates */}
            <div className="card mt-4">
              <div className="card-header bg-white">
                <h6 className="mb-0">
                  <i className="fas fa-calendar text-primary me-2"></i>
                  Important Dates
                </h6>
              </div>
              <div className="card-body">
                <div className="mb-3">
                  <strong>Incident Date:</strong>
                  <div className="text-muted">
                    {new Date(report.incidentDate).toLocaleDateString()}
                  </div>
                </div>
                <div className="mb-3">
                  <strong>Report Submitted:</strong>
                  <div className="text-muted">
                    {new Date(report.createdAt).toLocaleDateString()} at{' '}
                    {new Date(report.createdAt).toLocaleTimeString()}
                  </div>
                </div>
                <div className="mb-3">
                  <strong>Last Updated:</strong>
                  <div className="text-muted">
                    {new Date(report.updatedAt).toLocaleDateString()} at{' '}
                    {new Date(report.updatedAt).toLocaleTimeString()}
                  </div>
                </div>
                {report.assignedAt && (
                  <div className="mb-3">
                    <strong>Assigned to Investigator:</strong>
                    <div className="text-muted">
                      {new Date(report.assignedAt).toLocaleDateString()}
                    </div>
                  </div>
                )}
                {report.completedAt && (
                  <div className="mb-3">
                    <strong>Investigation Completed:</strong>
                    <div className="text-muted">
                      {new Date(report.completedAt).toLocaleDateString()}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UserReportDetail() {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['user']}>
      <UserReportDetailContent />
    </ProtectedRoute>
  );
}
