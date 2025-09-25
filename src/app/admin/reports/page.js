'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { withAdminAuth } from '../../../components/AdminProtectedRoute';
import { useAdminAuth } from '../../../contexts/AdminAuthContext';

function AdminReportsContent() {
  const { adminFetch } = useAdminAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null); // Track which dropdown is open
  const [filters, setFilters] = useState({
    status: 'all',
    fraudType: 'all',
    region: 'all',
    priority: 'all',
    sortBy: 'newest',
  });
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
    highPriority: 0,
    mediumPriority: 0,
    lowPriority: 0,
  });

  console.log(
    '🚀 AdminReportsContent component loaded with adminFetch:',
    !!adminFetch
  );

  // Load reports from API
  useEffect(() => {
    fetchReports();
  }, [filters]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openDropdown && !event.target.closest('.dropdown')) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openDropdown]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔄 Fetching reports with filters:', filters);

      // Build query parameters
      const params = new URLSearchParams();
      if (filters.status !== 'all') params.append('status', filters.status);
      if (filters.fraudType !== 'all')
        params.append('fraudType', filters.fraudType);
      if (filters.region !== 'all') params.append('region', filters.region);
      if (filters.priority !== 'all')
        params.append('priority', filters.priority);
      params.append('sortBy', filters.sortBy);
      params.append('limit', '50'); // Get more reports for admin view

      const url = `/api/reports?${params.toString()}`;
      console.log('🔗 Making request to:', url);

      const response = await adminFetch(url);

      console.log('📡 Response status:', response.status);
      console.log('📡 Response ok:', response.ok);

      let result;
      if (!response.ok) {
        try {
          result = await response.json();
          throw new Error(result.message || `HTTP error! status: ${response.status} - ${response.statusText}`);
        } catch (e) {
          throw new Error(`HTTP error! status: ${response.status} - ${response.statusText}`);
        }
      } else {
        result = await response.json();
      }
      console.log('📊 API Response:', result);
      console.log('📊 API Response Success:', result.success);
      console.log('📊 API Response Data:', result.data);
      console.log(
        '📊 API Response Data Length:',
        result.data ? result.data.length : 'null/undefined'
      );
      console.log('📊 API Response Data Type:', typeof result.data);

      if (result.success) {
        setReports(result.data || []);
        calculateStats(result.data || []);
        console.log(
          'Successfully loaded',
          (result.data || []).length,
          'reports from database'
        );
      } else {
        throw new Error(result.message || 'Failed to fetch reports');
      }
    } catch (err) {
      console.error('Error fetching reports:', err);
      setError(`Failed to load reports: ${err.message}`);

      // Only use fallback if it's a development environment and explicitly enabled
      if (
        process.env.NODE_ENV === 'development' &&
        process.env.NEXT_PUBLIC_USE_FALLBACK_DATA === 'true'
      ) {
        console.warn('Using fallback data due to error:', err.message);
        const fallbackReports = getFallbackReports();
        setReports(fallbackReports);
        calculateStats(fallbackReports);
      } else {
        console.log('❌ No fallback data used, showing empty state');
        setReports([]);
        calculateStats([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (reportsData) => {
    const stats = {
      total: reportsData.length,
      pending: reportsData.filter((r) => r.status === 'pending').length,
      verified: reportsData.filter((r) => r.status === 'verified').length,
      rejected: reportsData.filter((r) => r.status === 'rejected').length,
      highPriority: reportsData.filter((r) => r.priority === 'high').length,
      mediumPriority: reportsData.filter((r) => r.priority === 'medium').length,
      lowPriority: reportsData.filter((r) => r.priority === 'low').length,
    };
    setStats(stats);
  };

  const getFallbackReports = () => [
    {
      _id: '1',
      reporterName: 'John Doe',
      reporterEmail: 'john@example.com',
      reporterPhone: '+233123456789',
      fraudType: 'Mobile Money Fraud',
      title: 'Mobile Money Fraud Report',
      description: 'I was scammed through mobile money transfer...',
      region: 'Greater Accra',
      amountLost: 500,
      status: 'pending',
      createdAt: new Date('2025-08-01'),
      incidentDate: new Date('2025-07-30'),
      priority: 'medium',
      fraudSpecificData: {
        mobileMoneyProvider: 'MTN',
        amount: 500,
      },
      evidenceFiles: [
        {
          id: 'file1',
          originalName: 'scammer_screenshot.jpg',
          name: 'scammer_screenshot.jpg',
          mimetype: 'image/jpeg',
          size: 245760,
          uploadDate: new Date('2025-07-30').toISOString(),
        },
        {
          id: 'file2',
          originalName: 'transaction_receipt.pdf',
          name: 'transaction_receipt.pdf',
          mimetype: 'application/pdf',
          size: 87432,
          uploadDate: new Date('2025-07-30').toISOString(),
        },
      ],
    },
    {
      _id: '2',
      reporterName: 'Jane Smith',
      reporterEmail: 'jane@example.com',
      reporterPhone: '+233987654321',
      fraudType: 'Online Shopping Scam',
      title: 'Fake Online Store Scam',
      description: 'Ordered items that never arrived from fake website...',
      region: 'Ashanti',
      amountLost: 200,
      status: 'pending',
      createdAt: new Date('2025-07-31'),
      incidentDate: new Date('2025-07-28'),
      priority: 'low',
      fraudSpecificData: {
        website: 'fake-store.com',
        productOrdered: 'Electronics',
      },
      evidenceFiles: [
        {
          id: 'file3',
          originalName: 'fake_website_screenshot.png',
          name: 'fake_website_screenshot.png',
          mimetype: 'image/png',
          size: 512000,
          uploadDate: new Date('2025-07-28').toISOString(),
        },
      ],
    },
  ];

  const handleStatusUpdate = async (reportId, newStatus) => {
    try {
      const response = await adminFetch(`/api/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        // Update the report in the local state
        setReports((prev) =>
          prev.map((report) =>
            report._id === reportId ? { ...report, status: newStatus } : report
          )
        );

        // Update selected report if it's the one being updated
        if (selectedReport?._id === reportId) {
          setSelectedReport((prev) => ({ ...prev, status: newStatus }));
        }

        // Recalculate stats
        const updatedReports = reports.map((report) =>
          report._id === reportId ? { ...report, status: newStatus } : report
        );
        calculateStats(updatedReports);

        alert(`Report status updated to ${newStatus}`);
      } else {
        let errorData;
        try {
          errorData = await response.json();
          throw new Error(errorData.message || 'Failed to update report status');
        } catch (e) {
          throw new Error('Failed to update report status');
        }
      }
    } catch (err) {
      console.error('Error updating status:', err);
      alert(`Error updating report status: ${err.message}`);
    }
  };

  // Toggle dropdown visibility
  const toggleDropdown = (reportId) => {
    setOpenDropdown(openDropdown === reportId ? null : reportId);
  };

  // STUDY NOTE: Handle priority updates
  const handlePriorityUpdate = async (reportId, newPriority) => {
    console.log('Priority update called:', { reportId, newPriority });

    try {
      console.log('Making API request to update priority...');
      const response = await adminFetch(`/api/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ priority: newPriority }),
      });

      console.log('API response status:', response.status);

      if (response.ok) {
        let responseData;
        try {
          responseData = await response.json();
        } catch (e) {
          responseData = {};
        }
        console.log('Priority update successful:', responseData);

        // Update the report in the local state
        setReports((prev) =>
          prev.map((report) =>
            report._id === reportId
              ? { ...report, priority: newPriority }
              : report
          )
        );

        // Update selected report if it's the one being updated
        if (selectedReport?._id === reportId) {
          setSelectedReport((prev) => ({ ...prev, priority: newPriority }));
        }

        // Refresh reports to get updated data
        fetchReports();

        alert(`Report priority updated to ${newPriority}`);
      } else {
        let errorData;
        try {
          errorData = await response.json();
          console.error('API error response:', errorData);
          throw new Error(errorData.message || 'Failed to update report priority');
        } catch (e) {
          throw new Error('Failed to update report priority');
        }
      }
    } catch (err) {
      console.error('Error updating priority:', err);
      alert(`Error updating report priority: ${err.message}`);
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-warning text-dark';
      case 'verified':
        return 'bg-success';
      case 'rejected':
        return 'bg-danger';
      default:
        return 'bg-secondary';
    }
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-danger';
      case 'medium':
        return 'bg-warning text-dark';
      case 'low':
        return 'bg-info';
      default:
        return 'bg-secondary';
    }
  };

  const openReportModal = (report) => {
    setSelectedReport(report);
    setShowReportModal(true);
  };

  // STUDY NOTE: Format file size for display
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // STUDY NOTE: Download evidence file with security checks
  const downloadFile = async (file, reportId) => {
    try {
      const response = await adminFetch(
        `/api/files/evidence?fileId=${file.id}&reportId=${reportId}`,
        {
          method: 'GET',
        }
      );

      if (!response.ok) {
        let error;
        try {
          error = await response.json();
          throw new Error(error.message || 'Download failed');
        } catch (e) {
          throw new Error('Download failed');
        }
      }

      // Create blob from response
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = file.originalName || file.name || 'evidence-file';
      document.body.appendChild(link);
      link.click();

      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);

      alert('File downloaded successfully');
    } catch (error) {
      console.error('Download error:', error);
      alert(`Download failed: ${error.message}`);
    }
  };

  // STUDY NOTE: Preview image files in modal
  const previewFile = async (file, reportId) => {
    try {
      const response = await adminFetch(
        `/api/files/evidence?fileId=${file.id}&reportId=${reportId}`,
        {
          method: 'GET',
        }
      );

      if (!response.ok) {
        throw new Error('Preview failed');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      // Open image in new window for preview
      const previewWindow = window.open('', '_blank');
      previewWindow.document.write(`
        <html>
          <head>
            <title>Preview: ${file.originalName || file.name}</title>
            <style>
              body { margin: 0; padding: 20px; background: #f5f5f5; text-align: center; }
              img { max-width: 100%; max-height: 90vh; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); }
              .info { margin-bottom: 20px; padding: 10px; background: white; border-radius: 5px; display: inline-block; }
            </style>
          </head>
          <body>
            <div class="info">
              <h3>${file.originalName || file.name}</h3>
              <p>Size: ${formatFileSize(file.size)} | Type: ${file.mimetype}</p>
            </div>
            <br>
            <img src="${url}" alt="${file.originalName || file.name}">
          </body>
        </html>
      `);

      // Cleanup URL after a delay
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 10000);
    } catch (error) {
      console.error('Preview error:', error);
      alert(`Preview failed: ${error.message}`);
    }
  };

  if (loading) {
    return (
      <div
        className="container-fluid bg-light min-vh-100"
        style={{ paddingTop: '120px', paddingBottom: '2rem' }}
      >
        <div className="container">
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading reports...</span>
            </div>
            <p className="mt-3 text-muted">Loading fraud reports...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="container-fluid bg-light min-vh-100"
      style={{ paddingTop: '120px', paddingBottom: '2rem' }}
    >
      <div className="container">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1 className="display-5 fw-bold text-dark">
            <i className="fas fa-clipboard-list text-primary me-3"></i>
            Review Reports
          </h1>
          <Link href="/admin" className="btn btn-outline-secondary">
            <i className="fas fa-arrow-left me-2"></i>
            Back to Dashboard
          </Link>
        </div>

        {/* Error Display */}
        {error && (
          <div className="alert alert-danger mb-4" role="alert">
            <i className="fas fa-exclamation-triangle me-2"></i>
            <strong>Error:</strong> {error}
            <button
              type="button"
              className="btn btn-outline-danger btn-sm ms-3"
              onClick={() => fetchReports()}
            >
              <i className="fas fa-redo me-1"></i>
              Retry
            </button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="row mb-4">
          <div className="col-md-2 mb-3">
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-primary">{stats.total}</h5>
                <p className="card-text text-muted">Total Reports</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-warning">{stats.pending}</h5>
                <p className="card-text text-muted">Pending Review</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-success">{stats.verified}</h5>
                <p className="card-text text-muted">Verified</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-danger">{stats.rejected}</h5>
                <p className="card-text text-muted">Rejected</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-danger">{stats.highPriority}</h5>
                <p className="card-text text-muted">High Priority</p>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card border-0 shadow-sm">
              <div className="card-body text-center">
                <h5 className="card-title text-warning">
                  {stats.mediumPriority}
                </h5>
                <p className="card-text text-muted">Medium Priority</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <h6 className="card-title">
              <i className="fas fa-filter me-2"></i>
              Filters
            </h6>
            <div className="row">
              <div className="col-md-2 mb-3">
                <select
                  className="form-select"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, status: e.target.value }))
                  }
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div className="col-md-3 mb-3">
                <select
                  className="form-select"
                  value={filters.fraudType}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      fraudType: e.target.value,
                    }))
                  }
                >
                  <option value="all">All Fraud Types</option>
                  <option value="Mobile Money Fraud">Mobile Money Fraud</option>
                  <option value="Online Shopping Scam">
                    Online Shopping Scam
                  </option>
                  <option value="Banking Fraud">Banking Fraud</option>
                  <option value="Social Media Scam">Social Media Scam</option>
                </select>
              </div>
              <div className="col-md-2 mb-3">
                <select
                  className="form-select"
                  value={filters.region}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, region: e.target.value }))
                  }
                >
                  <option value="all">All Regions</option>
                  <option value="Greater Accra">Greater Accra</option>
                  <option value="Ashanti">Ashanti</option>
                  <option value="Western">Western</option>
                  <option value="Eastern">Eastern</option>
                  <option value="Northern">Northern</option>
                </select>
              </div>
              <div className="col-md-2 mb-3">
                <select
                  className="form-select"
                  value={filters.priority}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      priority: e.target.value,
                    }))
                  }
                >
                  <option value="all">All Priorities</option>
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
              </div>
              <div className="col-md-3 mb-3">
                <select
                  className="form-select"
                  value={filters.sortBy}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, sortBy: e.target.value }))
                  }
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="amount">Highest Amount</option>
                  <option value="priority">High Priority</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Reports Table */}
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover">
                <thead className="table-light">
                  <tr>
                    <th>Date</th>
                    <th>Reporter</th>
                    <th>Fraud Type</th>
                    <th>Region</th>
                    <th>Amount Lost</th>
                    <th>Evidence</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report._id}>
                      <td>
                        <small className="text-muted">
                          {new Date(report.createdAt).toLocaleDateString()}
                        </small>
                      </td>
                      <td>
                        <div>
                          <strong>{report.reporterName}</strong>
                          <br />
                          <small className="text-muted">
                            {report.reporterEmail}
                          </small>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-secondary">
                          {report.fraudType}
                        </span>
                      </td>
                      <td>{report.region}</td>
                      <td>
                        <strong>
                          GHS {report.amountLost?.toLocaleString() || '0'}
                        </strong>
                      </td>
                      <td>
                        {report.evidenceFiles &&
                        report.evidenceFiles.length > 0 ? (
                          <span className="badge bg-info">
                            <i className="fas fa-paperclip me-1"></i>
                            {report.evidenceFiles.length} file
                            {report.evidenceFiles.length !== 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span className="text-muted small">
                            <i className="fas fa-minus"></i>
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${getStatusBadgeClass(
                            report.status
                          )}`}
                        >
                          {report.status}
                        </span>
                      </td>
                      <td>
                        <div className="dropdown position-relative">
                          <span
                            className={`badge ${getPriorityBadgeClass(
                              report.priority
                            )}`}
                            style={{ cursor: 'pointer' }}
                            onClick={() => toggleDropdown(report._id)}
                            title="Click to change priority"
                          >
                            {report.priority}{' '}
                            <i className="fas fa-caret-down ms-1"></i>
                          </span>
                          {openDropdown === report._id && (
                            <div
                              className="dropdown-menu show position-absolute"
                              style={{ top: '100%', left: 0, zIndex: 1000 }}
                            >
                              <button
                                className="dropdown-item"
                                onClick={() => {
                                  handlePriorityUpdate(report._id, 'high');
                                  setOpenDropdown(null);
                                }}
                                disabled={report.priority === 'high'}
                              >
                                <i className="fas fa-exclamation-triangle text-danger me-2"></i>
                                High Priority
                              </button>
                              <button
                                className="dropdown-item"
                                onClick={() => {
                                  handlePriorityUpdate(report._id, 'medium');
                                  setOpenDropdown(null);
                                }}
                                disabled={report.priority === 'medium'}
                              >
                                <i className="fas fa-exclamation-circle text-warning me-2"></i>
                                Medium Priority
                              </button>
                              <button
                                className="dropdown-item"
                                onClick={() => {
                                  handlePriorityUpdate(report._id, 'low');
                                  setOpenDropdown(null);
                                }}
                                disabled={report.priority === 'low'}
                              >
                                <i className="fas fa-info-circle text-info me-2"></i>
                                Low Priority
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="btn-group btn-group-sm">
                          <button
                            className="btn btn-outline-primary"
                            onClick={() => openReportModal(report)}
                          >
                            <i className="fas fa-eye"></i>
                          </button>
                          {report.status === 'pending' && (
                            <>
                              <button
                                className="btn btn-outline-success"
                                onClick={() =>
                                  handleStatusUpdate(report._id, 'verified')
                                }
                                title="Verify Report"
                              >
                                <i className="fas fa-check"></i>
                              </button>
                              <button
                                className="btn btn-outline-danger"
                                onClick={() =>
                                  handleStatusUpdate(report._id, 'rejected')
                                }
                                title="Reject Report"
                              >
                                <i className="fas fa-times"></i>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {reports.length === 0 && (
                <div className="text-center py-4">
                  <i className="fas fa-inbox fa-3x text-muted mb-3"></i>
                  <p className="text-muted">
                    No reports found matching your criteria.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Report Detail Modal */}
        {showReportModal && selectedReport && (
          <div
            className="modal fade show d-block"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          >
            <div className="modal-dialog modal-xl">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">
                    <i className="fas fa-file-alt me-2"></i>
                    Report Details
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowReportModal(false)}
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6">
                      <h6>Reporter Information</h6>
                      <p>
                        <strong>Name:</strong> {selectedReport.reporterName}
                      </p>
                      <p>
                        <strong>Email:</strong> {selectedReport.reporterEmail}
                      </p>
                      <p>
                        <strong>Phone:</strong> {selectedReport.reporterPhone}
                      </p>
                    </div>
                    <div className="col-md-6">
                      <h6>Report Information</h6>
                      <p>
                        <strong>Type:</strong> {selectedReport.fraudType}
                      </p>
                      <p>
                        <strong>Region:</strong> {selectedReport.region}
                      </p>
                      <p>
                        <strong>Amount Lost:</strong> GHS{' '}
                        {selectedReport.amountLost?.toLocaleString() || '0'}
                      </p>
                      <p>
                        <strong>Incident Date:</strong>{' '}
                        {new Date(
                          selectedReport.incidentDate
                        ).toLocaleDateString()}
                      </p>
                      <p>
                        <strong>Priority:</strong>{' '}
                        <div className="dropdown d-inline-block position-relative">
                          <span
                            className={`badge ${getPriorityBadgeClass(
                              selectedReport.priority
                            )}`}
                            style={{ cursor: 'pointer' }}
                            onClick={() => toggleDropdown('modal')}
                            title="Click to change priority"
                          >
                            {selectedReport.priority}{' '}
                            <i className="fas fa-caret-down ms-1"></i>
                          </span>
                          {openDropdown === 'modal' && (
                            <div
                              className="dropdown-menu show position-absolute"
                              style={{ top: '100%', left: 0, zIndex: 1000 }}
                            >
                              <button
                                className="dropdown-item"
                                onClick={() => {
                                  handlePriorityUpdate(
                                    selectedReport._id,
                                    'high'
                                  );
                                  setOpenDropdown(null);
                                }}
                                disabled={selectedReport.priority === 'high'}
                              >
                                <i className="fas fa-exclamation-triangle text-danger me-2"></i>
                                High Priority
                              </button>
                              <button
                                className="dropdown-item"
                                onClick={() => {
                                  handlePriorityUpdate(
                                    selectedReport._id,
                                    'medium'
                                  );
                                  setOpenDropdown(null);
                                }}
                                disabled={selectedReport.priority === 'medium'}
                              >
                                <i className="fas fa-exclamation-circle text-warning me-2"></i>
                                Medium Priority
                              </button>
                              <button
                                className="dropdown-item"
                                onClick={() => {
                                  handlePriorityUpdate(
                                    selectedReport._id,
                                    'low'
                                  );
                                  setOpenDropdown(null);
                                }}
                                disabled={selectedReport.priority === 'low'}
                              >
                                <i className="fas fa-info-circle text-info me-2"></i>
                                Low Priority
                              </button>
                            </div>
                          )}
                        </div>
                      </p>
                    </div>
                  </div>

                  <hr />

                  <h6>Description</h6>
                  <p>{selectedReport.description}</p>

                  {/* Evidence Files Section */}
                  {selectedReport.evidenceFiles &&
                    selectedReport.evidenceFiles.length > 0 && (
                      <>
                        <hr />
                        <h6>
                          <i className="fas fa-paperclip me-2"></i>
                          Evidence Files ({selectedReport.evidenceFiles.length})
                        </h6>
                        <div className="row">
                          {selectedReport.evidenceFiles.map((file, index) => (
                            <div
                              key={file.id || index}
                              className="col-md-6 col-lg-4 mb-3"
                            >
                              <div className="card h-100 border-light">
                                <div className="card-body p-3">
                                  <div className="d-flex align-items-start">
                                    <div className="me-3">
                                      {file.mimetype?.startsWith('image/') ? (
                                        <i className="fas fa-image fa-2x text-primary"></i>
                                      ) : file.mimetype?.includes('pdf') ? (
                                        <i className="fas fa-file-pdf fa-2x text-danger"></i>
                                      ) : file.mimetype?.startsWith(
                                          'video/'
                                        ) ? (
                                        <i className="fas fa-video fa-2x text-info"></i>
                                      ) : (
                                        <i className="fas fa-file fa-2x text-secondary"></i>
                                      )}
                                    </div>
                                    <div className="flex-grow-1">
                                      <h6
                                        className="card-title text-truncate mb-1"
                                        title={file.originalName}
                                      >
                                        {file.originalName || file.name}
                                      </h6>
                                      <p className="card-text small text-muted mb-2">
                                        <i className="fas fa-hdd me-1"></i>
                                        {formatFileSize(file.size)}
                                        <br />
                                        <i className="fas fa-calendar me-1"></i>
                                        {new Date(
                                          file.uploadDate || file.lastModified
                                        ).toLocaleDateString()}
                                      </p>
                                      <div className="d-flex gap-2">
                                        <button
                                          className="btn btn-sm btn-outline-primary"
                                          onClick={() =>
                                            downloadFile(
                                              file,
                                              selectedReport._id
                                            )
                                          }
                                          title="Download file"
                                        >
                                          <i className="fas fa-download me-1"></i>
                                          Download
                                        </button>
                                        {file.mimetype?.startsWith(
                                          'image/'
                                        ) && (
                                          <button
                                            className="btn btn-sm btn-outline-info"
                                            onClick={() =>
                                              previewFile(
                                                file,
                                                selectedReport._id
                                              )
                                            }
                                            title="Preview image"
                                          >
                                            <i className="fas fa-eye me-1"></i>
                                            Preview
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                  {selectedReport.fraudSpecificData &&
                    Object.keys(selectedReport.fraudSpecificData).length >
                      0 && (
                      <>
                        <hr />
                        <h6>Additional Details</h6>
                        {Object.entries(selectedReport.fraudSpecificData).map(
                          ([key, value]) => (
                            <p key={key}>
                              <strong>
                                {key.charAt(0).toUpperCase() + key.slice(1)}:
                              </strong>{' '}
                              {value}
                            </p>
                          )
                        )}
                      </>
                    )}
                </div>
                <div className="modal-footer">
                  {selectedReport.status === 'pending' && (
                    <>
                      <button
                        className="btn btn-success"
                        onClick={() => {
                          handleStatusUpdate(selectedReport._id, 'verified');
                          setShowReportModal(false);
                        }}
                      >
                        <i className="fas fa-check me-2"></i>
                        Verify Report
                      </button>
                      <button
                        className="btn btn-danger"
                        onClick={() => {
                          handleStatusUpdate(selectedReport._id, 'rejected');
                          setShowReportModal(false);
                        }}
                      >
                        <i className="fas fa-times me-2"></i>
                        Reject Report
                      </button>
                    </>
                  )}
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowReportModal(false)}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Export the component wrapped with admin authentication
export default withAdminAuth(AdminReportsContent);
