'use client';
import { useState, useEffect } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { withAdminAuth } from '@/components/AdminProtectedRoute';

function AdminDataView() {
  const { adminFetch } = useAdminAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAllFiles, setShowAllFiles] = useState(false);

  useEffect(() => {
    if (adminFetch) {
      fetchData();
    }
  }, [adminFetch]);

  const fetchData = async () => {
    if (!adminFetch) return;

    try {
      setLoading(true);
      const response = await adminFetch('/api/data/view');
      const result = await response.json();

      console.log('API Response:', result); // Debug log

      if (result.success) {
        setData(result.data);
        console.log('Data set successfully:', result.data); // Debug log
      } else {
        setError(result.message);
      }
    } catch (err) {
      console.error('Fetch error:', err); // Debug log
      setError('Failed to fetch data: ' + err.message);
      {
        currentUser.role !== 'superadmin' && (
          <Button variant="primary" onClick={() => setShowAllFiles(true)}>
            Show All Evidence Files
          </Button>
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // Export function
  const exportData = (type) => {
    if (!data) return;

    let exportData = {};
    let filename = '';

    switch (type) {
      case 'users':
        exportData = { users: data.users };
        filename = 'fraud-reporting-users.json';
        break;
      case 'reports':
        exportData = { reports: data.reports };
        filename = 'fraud-reporting-reports.json';
        break;
      case 'all':
        exportData = data;
        filename = 'fraud-reporting-all-data.json';
        break;
    }

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataUri =
      'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

    const exportFileDefaultName = filename;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // Download individual file function
  const handleDownloadFile = async (file) => {
    try {
      console.log('Attempting to download file:', file); // Debug log
      const fileId = file._id || file.id;
      console.log('Using fileId:', fileId); // Debug log

      const response = await adminFetch(`/api/files/download/${fileId}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          'Download failed with status:',
          response.status,
          'Error:',
          errorText
        );
        throw new Error(
          `Failed to download file: ${response.status} - ${errorText}`
        );
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.filename || file.originalName || 'evidence-file';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download file: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="container mt-5">
        <div className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading database data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mt-5">
        <div className="alert alert-danger">
          <h4>
            <i className="fas fa-exclamation-triangle me-2"></i>Database Error
          </h4>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={fetchData}>
            <i className="fas fa-redo me-2"></i>Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="container-fluid"
      style={{ marginTop: '85px', paddingTop: '2rem', paddingBottom: '2rem' }}
    >
      <div className="row">
        <div className="col-12">
          {/* Admin Header */}
          <div className="mb-4">
            <h1 className="display-5 fw-bold text-primary">
              <i className="fas fa-database me-3"></i>Database Management
            </h1>
            <p className="lead text-muted">
              View and manage system data including users, fraud reports, and
              evidence files.
            </p>
          </div>

          {/* Data Summary Cards */}
          <div className="row mb-5">
            <div className="col-lg-3 col-md-6 mb-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body text-center">
                  <div className="d-flex justify-content-center align-items-center mb-3">
                    <div className="bg-primary bg-opacity-10 rounded-circle p-3">
                      <i className="fas fa-users text-primary fs-3"></i>
                    </div>
                  </div>
                  <h3 className="card-title text-primary fw-bold">
                    {data.users ? data.users.length : 0}
                  </h3>
                  <p className="card-text text-muted">Registered Users</p>
                </div>
              </div>
            </div>

            <div className="col-lg-3 col-md-6 mb-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body text-center">
                  <div className="d-flex justify-content-center align-items-center mb-3">
                    <div className="bg-warning bg-opacity-10 rounded-circle p-3">
                      <i className="fas fa-exclamation-triangle text-warning fs-3"></i>
                    </div>
                  </div>
                  <h3 className="card-title text-warning fw-bold">
                    {data.reports ? data.reports.length : 0}
                  </h3>
                  <p className="card-text text-muted">Fraud Reports</p>
                </div>
              </div>
            </div>

            <div className="col-lg-3 col-md-6 mb-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body text-center">
                  <div className="d-flex justify-content-center align-items-center mb-3">
                    <div className="bg-info bg-opacity-10 rounded-circle p-3">
                      <i className="fas fa-file-alt text-info fs-3"></i>
                    </div>
                  </div>
                  <h3 className="card-title text-info fw-bold">
                    {data.evidenceFiles ? data.evidenceFiles.length : 0}
                  </h3>
                  <p className="card-text text-muted">Evidence Files</p>
                </div>
              </div>
            </div>

            <div className="col-lg-3 col-md-6 mb-4">
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body text-center">
                  <div className="d-flex justify-content-center align-items-center mb-3">
                    <div className="bg-success bg-opacity-10 rounded-circle p-3">
                      <i className="fas fa-chart-line text-success fs-3"></i>
                    </div>
                  </div>
                  <h3 className="card-title text-success fw-bold">
                    {data.tips ? data.tips.length : 0}
                  </h3>
                  <p className="card-text text-muted">Safety Tips</p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Reports Table */}
          {data.reports && data.reports.length > 0 && (
            <div className="card border-0 shadow-sm mb-5">
              <div className="card-header bg-white border-bottom-0 py-3">
                <h3 className="card-title mb-0">
                  <i className="fas fa-list-alt me-2 text-primary"></i>Recent
                  Reports
                </h3>
              </div>
              <div className="card-body p-0">
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="border-0 px-4 py-3">Report ID</th>
                        <th className="border-0 px-4 py-3">Type</th>
                        <th className="border-0 px-4 py-3">Reporter</th>
                        <th className="border-0 px-4 py-3">Date</th>
                        <th className="border-0 px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.reports.slice(0, 10).map((report, index) => (
                        <tr key={report._id || `report-${index}`}>
                          <td className="px-4 py-3">
                            <code className="bg-light px-2 py-1 rounded">
                              {report._id}
                            </code>
                          </td>
                          <td className="px-4 py-3">
                            <span className="badge bg-primary bg-opacity-10 text-primary">
                              {report.fraudType}
                            </span>
                          </td>
                          <td className="px-4 py-3">{report.reporterName}</td>
                          <td className="px-4 py-3">
                            {new Date(report.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`badge ${
                                report.status === 'resolved'
                                  ? 'bg-success'
                                  : report.status === 'in-progress'
                                  ? 'bg-warning'
                                  : 'bg-secondary'
                              }`}
                            >
                              {report.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Evidence Files Section */}
          {data.evidenceFiles && data.evidenceFiles.length > 0 && (
            <div className="card border-0 shadow-sm mb-5">
              <div className="card-header bg-white border-bottom-0 py-3">
                <h3 className="card-title mb-0">
                  <i className="fas fa-folder-open me-2 text-info"></i>Evidence
                  Files
                </h3>
                <p className="mb-0 text-muted small">
                  Click on report numbers to view details
                </p>
              </div>
              <div className="card-body">
                <div className="row">
                  {(showAllFiles
                    ? data.evidenceFiles
                    : data.evidenceFiles.slice(0, 6)
                  ).map((file, index) => (
                    <div
                      key={file._id || `file-${index}`}
                      className="col-lg-4 col-md-6 mb-3"
                    >
                      <div className="card border h-100">
                        <div className="card-body p-3">
                          {/* Report Information Section */}
                          <div className="mb-3 pb-2 border-bottom">
                            <div className="d-flex align-items-center justify-content-between mb-1">
                              <span className="badge bg-primary text-white small fw-semibold">
                                Report #{file.reportNumber || 'Unknown'}
                              </span>
                              {file.reportFraudType && (
                                <span className="badge bg-warning bg-opacity-20 text-warning small">
                                  {file.reportFraudType}
                                </span>
                              )}
                            </div>
                            {file.reportTitle && (
                              <div
                                className="small text-muted mb-1"
                                title={file.reportTitle}
                              >
                                <strong>Case:</strong>{' '}
                                {file.reportTitle.length > 30
                                  ? `${file.reportTitle.substring(0, 30)}...`
                                  : file.reportTitle}
                              </div>
                            )}
                            {file.reporterName && (
                              <div className="small text-muted">
                                <strong>Reporter:</strong> {file.reporterName}
                              </div>
                            )}
                            {file.reportCreatedAt && (
                              <div className="small text-muted">
                                <strong>Reported:</strong>{' '}
                                {new Date(
                                  file.reportCreatedAt
                                ).toLocaleDateString()}
                              </div>
                            )}
                          </div>

                          {/* File Information Section */}
                          <div className="d-flex align-items-center mb-2">
                            <i className="fas fa-file text-info me-2"></i>
                            <span
                              className="text-truncate fw-medium"
                              title={file.filename || file.originalName}
                            >
                              {file.filename || file.originalName}
                            </span>
                          </div>

                          <div className="row text-muted small mb-2">
                            <div className="col-6">
                              <strong>Size:</strong>{' '}
                              {(file.size / 1024).toFixed(1)} KB
                            </div>
                            <div className="col-6">
                              <strong>Type:</strong>{' '}
                              {file.mimetype
                                ? file.mimetype.split('/')[1].toUpperCase()
                                : 'Unknown'}
                            </div>
                          </div>

                          <div className="small text-muted mb-3">
                            <strong>Uploaded:</strong>{' '}
                            {new Date(
                              file.uploadDate || file.createdAt
                            ).toLocaleDateString()}
                          </div>

                          <button
                            className="btn btn-sm btn-outline-primary w-100"
                            onClick={() => handleDownloadFile(file)}
                            title={`Download evidence from Report #${
                              file.reportNumber || 'Unknown'
                            }`}
                          >
                            <i className="fas fa-download me-1"></i>
                            Download Evidence
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* View All / Show Less Button */}
                {data.evidenceFiles.length > 6 && (
                  <div className="text-center mt-4">
                    <button
                      className="btn btn-outline-info"
                      onClick={() => setShowAllFiles(!showAllFiles)}
                    >
                      {showAllFiles ? (
                        <>
                          <i className="fas fa-chevron-up me-2"></i>
                          Show Less Files
                        </>
                      ) : (
                        <>
                          <i className="fas fa-chevron-down me-2"></i>
                          View All {data.evidenceFiles.length} Files
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Export Options */}
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-bottom-0 py-3">
              <h3 className="card-title mb-0">
                <i className="fas fa-download me-2 text-success"></i>Export Data
              </h3>
            </div>
            <div className="card-body">
              <p className="text-muted mb-4">
                Export database records for analysis or backup.
              </p>
              <div className="d-flex gap-3 flex-wrap">
                <button
                  className="btn btn-outline-primary"
                  onClick={() => exportData('users')}
                >
                  <i className="fas fa-users me-2"></i>Export Users
                </button>
                <button
                  className="btn btn-outline-warning"
                  onClick={() => exportData('reports')}
                >
                  <i className="fas fa-exclamation-triangle me-2"></i>Export
                  Reports
                </button>
                <button
                  className="btn btn-outline-info"
                  onClick={() => exportData('all')}
                >
                  <i className="fas fa-database me-2"></i>Export All Data
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Export with admin authentication
export default withAdminAuth(AdminDataView);
