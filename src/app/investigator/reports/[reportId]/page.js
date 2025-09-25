'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useUserAuth } from '../../../../contexts/UserAuthContext';
import { ProtectedRoute } from '../../../../components/ProtectedRoute';

// Evidence Viewer Component
function EvidenceViewer({ evidence, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  if (!evidence || evidence.length === 0) return null;

  const currentFile = evidence[currentIndex];
  const isImage = currentFile.mimeType?.startsWith('image/');
  const isPDF = currentFile.mimeType === 'application/pdf';

  return (
    <div
      className="modal show d-block"
      style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
    >
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              <i className="fas fa-file me-2"></i>
              Evidence Viewer ({currentIndex + 1} of {evidence.length})
            </h5>
            <button
              type="button"
              className="btn-close"
              onClick={onClose}
            ></button>
          </div>
          <div className="modal-body p-0">
            <div className="d-flex">
              {/* File List Sidebar */}
              <div
                className="border-end"
                style={{
                  width: '250px',
                  maxHeight: '600px',
                  overflowY: 'auto',
                }}
              >
                <div className="p-3">
                  <h6 className="fw-bold">Evidence Files</h6>
                  <div className="list-group list-group-flush">
                    {evidence.map((file, index) => (
                      <button
                        key={file._id || index}
                        className={`list-group-item list-group-item-action text-start ${
                          index === currentIndex ? 'active' : ''
                        }`}
                        onClick={() => setCurrentIndex(index)}
                      >
                        <div className="d-flex align-items-center">
                          <i
                            className={`fas ${
                              file.mimeType?.startsWith('image/')
                                ? 'fa-image'
                                : file.mimeType === 'application/pdf'
                                ? 'fa-file-pdf'
                                : file.mimeType?.startsWith('audio/')
                                ? 'fa-file-audio'
                                : 'fa-file'
                            } me-2`}
                          ></i>
                          <div className="flex-grow-1">
                            <div className="fw-bold small">
                              {file.originalName}
                            </div>
                            <div className="text-muted small">
                              {(file.size / 1024).toFixed(1)} KB
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Main Viewer */}
              <div className="flex-grow-1 d-flex flex-column">
                <div className="p-3 border-bottom">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <h6 className="mb-1">{currentFile.originalName}</h6>
                      <small className="text-muted">
                        {currentFile.mimeType} •{' '}
                        {(currentFile.size / 1024).toFixed(1)} KB
                      </small>
                    </div>
                    <div className="btn-group">
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        disabled={currentIndex === 0}
                        onClick={() =>
                          setCurrentIndex(Math.max(0, currentIndex - 1))
                        }
                      >
                        <i className="fas fa-chevron-left"></i>
                      </button>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        disabled={currentIndex === evidence.length - 1}
                        onClick={() =>
                          setCurrentIndex(
                            Math.min(evidence.length - 1, currentIndex + 1)
                          )
                        }
                      >
                        <i className="fas fa-chevron-right"></i>
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  className="flex-grow-1 d-flex align-items-center justify-content-center p-3"
                  style={{ minHeight: '400px' }}
                >
                  {isImage ? (
                    <div className="text-center">
                      <img
                        src={`/api/evidence/${currentFile.filename}`}
                        alt={currentFile.originalName}
                        className="img-fluid"
                        style={{ maxHeight: '500px', maxWidth: '100%' }}
                        onLoad={() => setIsLoading(false)}
                        onError={() => setIsLoading(false)}
                      />
                      {isLoading && (
                        <div
                          className="spinner-border text-primary"
                          role="status"
                        >
                          <span className="visually-hidden">Loading...</span>
                        </div>
                      )}
                    </div>
                  ) : isPDF ? (
                    <div className="w-100 h-100">
                      <iframe
                        src={`/api/evidence/${currentFile.filename}`}
                        className="w-100 h-100"
                        style={{ minHeight: '500px' }}
                        title={currentFile.originalName}
                      />
                    </div>
                  ) : (
                    <div className="text-center">
                      <i className="fas fa-file fa-4x text-muted mb-3"></i>
                      <h6 className="text-muted">File Preview Not Available</h6>
                      <p className="text-muted small">
                        This file type cannot be previewed in the browser.
                      </p>
                      <a
                        href={`/api/evidence/${currentFile.filename}`}
                        className="btn btn-primary"
                        download={currentFile.originalName}
                      >
                        <i className="fas fa-download me-2"></i>
                        Download File
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <div className="d-flex justify-content-between w-100">
              <a
                href={`/api/evidence/${currentFile.filename}`}
                className="btn btn-outline-primary"
                download={currentFile.originalName}
              >
                <i className="fas fa-download me-2"></i>
                Download
              </a>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InvestigatorReportDetailContent() {
  const { reportId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, getToken } = useUserAuth();

  // State management
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showEvidenceViewer, setShowEvidenceViewer] = useState(false);
  const [investigationNotes, setInvestigationNotes] = useState('');
  const [newNote, setNewNote] = useState('');
  const [noteLoading, setNoteLoading] = useState(false);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);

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

  // Load report details
  const loadReportDetails = async () => {
    try {
      setError(null);
      setLoading(true);

      const response = await investigatorFetch(
        `/api/investigator/reports/${reportId}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch report details');
      }

      const data = await response.json();
      setReport(data.data);
      setInvestigationNotes(data.data.investigationNotes || '');
    } catch (err) {
      console.error('Error loading report:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Add investigation note
  const addInvestigationNote = async () => {
    if (!newNote.trim()) return;

    try {
      setNoteLoading(true);

      const response = await investigatorFetch(
        `/api/investigator/reports/${reportId}/notes`,
        {
          method: 'POST',
          body: JSON.stringify({ note: newNote.trim() }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to add note');
      }

      // Reload report to get updated notes
      await loadReportDetails();
      setNewNote('');
    } catch (err) {
      console.error('Error adding note:', err);
      alert('Failed to add note: ' + err.message);
    } finally {
      setNoteLoading(false);
    }
  };

  // Update report status
  const updateStatus = async (newStatus) => {
    try {
      setStatusUpdateLoading(true);

      const response = await investigatorFetch(
        `/api/investigator/reports/${reportId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: newStatus,
            investigationNotes: investigationNotes,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      await loadReportDetails();
      alert(`Report status updated to ${newStatus.replace('_', ' ')}`);
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Failed to update status: ' + err.message);
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'investigator' && reportId) {
      loadReportDetails();
    }
  }, [user, reportId]);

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
          <h5 className="text-muted">Loading Report Details...</h5>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="container-fluid bg-light min-vh-100">
        <div className="container py-5">
          <div className="row justify-content-center">
            <div className="col-md-6">
              <div className="card border-danger">
                <div className="card-body text-center">
                  <i className="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                  <h4 className="text-danger">Error Loading Report</h4>
                  <p className="text-muted">{error || 'Report not found'}</p>
                  <div className="d-flex gap-2 justify-content-center">
                    <button
                      className="btn btn-primary"
                      onClick={loadReportDetails}
                    >
                      <i className="fas fa-refresh me-2"></i>
                      Try Again
                    </button>
                    <Link
                      href="/investigator/reports"
                      className="btn btn-outline-secondary"
                    >
                      <i className="fas fa-arrow-left me-2"></i>
                      Back to Reports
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
                  <li className="breadcrumb-item">
                    <Link
                      href="/investigator/reports"
                      className="text-decoration-none"
                    >
                      Reports
                    </Link>
                  </li>
                  <li className="breadcrumb-item active">
                    {report.reportNumber}
                  </li>
                </ol>
              </nav>
              <h1 className="h3 mb-0 text-dark">
                <i className="fas fa-file-alt text-primary me-3"></i>
                Report Details - {report.reportNumber}
              </h1>
            </div>
            <div className="col-auto">
              <div className="d-flex gap-2">
                <Link
                  href="/investigator/reports"
                  className="btn btn-outline-secondary"
                >
                  <i className="fas fa-arrow-left me-2"></i>
                  Back to Reports
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid px-4 py-4">
        <div className="row">
          {/* Main Report Details */}
          <div className="col-lg-8">
            {/* Report Overview */}
            <div className="card mb-4">
              <div className="card-header bg-white">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="fas fa-info-circle text-primary me-2"></i>
                    Report Overview
                  </h5>
                  <div className="d-flex gap-2">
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
                    <span
                      className={`badge ${
                        report.priority === 'high'
                          ? 'bg-danger'
                          : report.priority === 'medium'
                          ? 'bg-warning'
                          : 'bg-info'
                      }`}
                    >
                      {report.priority?.toUpperCase() || 'NORMAL'} PRIORITY
                    </span>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <div className="row">
                  <div className="col-md-6">
                    <h6 className="fw-bold text-primary">Basic Information</h6>
                    <table className="table table-sm">
                      <tbody>
                        <tr>
                          <td className="fw-bold">Report ID:</td>
                          <td>{report.reportNumber}</td>
                        </tr>
                        <tr>
                          <td className="fw-bold">Fraud Type:</td>
                          <td>{report.fraudType?.replace('_', ' ')}</td>
                        </tr>
                        <tr>
                          <td className="fw-bold">Incident Date:</td>
                          <td>
                            {new Date(report.incidentDate).toLocaleDateString()}
                          </td>
                        </tr>
                        <tr>
                          <td className="fw-bold">Submitted:</td>
                          <td>{new Date(report.createdAt).toLocaleString()}</td>
                        </tr>
                        <tr>
                          <td className="fw-bold">Assigned Date:</td>
                          <td>
                            {report.assignedAt
                              ? new Date(report.assignedAt).toLocaleString()
                              : 'Not assigned'}
                          </td>
                        </tr>
                        <tr>
                          <td className="fw-bold">Last Updated:</td>
                          <td>{new Date(report.updatedAt).toLocaleString()}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="col-md-6">
                    <h6 className="fw-bold text-primary">Location & Contact</h6>
                    <table className="table table-sm">
                      <tbody>
                        <tr>
                          <td className="fw-bold">Region:</td>
                          <td>{report.region}</td>
                        </tr>
                        <tr>
                          <td className="fw-bold">City:</td>
                          <td>{report.city || 'Not specified'}</td>
                        </tr>
                        <tr>
                          <td className="fw-bold">Reporter:</td>
                          <td>
                            {report.isAnonymous ? (
                              <span className="badge bg-secondary">
                                Anonymous
                              </span>
                            ) : (
                              `${report.firstName} ${report.lastName}`
                            )}
                          </td>
                        </tr>
                        {!report.isAnonymous && (
                          <>
                            <tr>
                              <td className="fw-bold">Email:</td>
                              <td>{report.email}</td>
                            </tr>
                            <tr>
                              <td className="fw-bold">Phone:</td>
                              <td>{report.phoneNumber || 'Not provided'}</td>
                            </tr>
                          </>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Report Description */}
            <div className="card mb-4">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-file-text text-primary me-2"></i>
                  Report Description
                </h5>
              </div>
              <div className="card-body">
                <p className="mb-0">{report.description}</p>
              </div>
            </div>

            {/* Additional Details */}
            {report.fraudTypeDetails && (
              <div className="card mb-4">
                <div className="card-header bg-white">
                  <h5 className="mb-0">
                    <i className="fas fa-list-ul text-primary me-2"></i>
                    Specific Details
                  </h5>
                </div>
                <div className="card-body">
                  <div className="row">
                    {Object.entries(report.fraudTypeDetails).map(
                      ([key, value]) => (
                        <div key={key} className="col-md-6 mb-2">
                          <strong className="text-capitalize">
                            {key.replace(/([A-Z])/g, ' $1').trim()}:
                          </strong>{' '}
                          {value}
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Evidence Section */}
            {report.evidence && report.evidence.length > 0 && (
              <div className="card mb-4">
                <div className="card-header bg-white">
                  <div className="d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">
                      <i className="fas fa-paperclip text-primary me-2"></i>
                      Evidence ({report.evidence.length} file
                      {report.evidence.length !== 1 ? 's' : ''})
                    </h5>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => setShowEvidenceViewer(true)}
                    >
                      <i className="fas fa-eye me-2"></i>
                      View All
                    </button>
                  </div>
                </div>
                <div className="card-body">
                  <div className="row">
                    {report.evidence.map((file, index) => (
                      <div key={file._id || index} className="col-md-4 mb-3">
                        <div className="card h-100">
                          <div className="card-body p-3">
                            <div className="d-flex align-items-center mb-2">
                              <i
                                className={`fas ${
                                  file.mimeType?.startsWith('image/')
                                    ? 'fa-image text-success'
                                    : file.mimeType === 'application/pdf'
                                    ? 'fa-file-pdf text-danger'
                                    : file.mimeType?.startsWith('audio/')
                                    ? 'fa-file-audio text-info'
                                    : 'fa-file text-muted'
                                } me-2`}
                              ></i>
                              <div className="flex-grow-1">
                                <h6 className="mb-1 small">
                                  {file.originalName}
                                </h6>
                                <small className="text-muted">
                                  {(file.size / 1024).toFixed(1)} KB
                                </small>
                              </div>
                            </div>
                            <div className="d-flex gap-1">
                              <a
                                href={`/api/evidence/${file.filename}`}
                                className="btn btn-sm btn-outline-primary flex-grow-1"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fas fa-eye me-1"></i>
                                View
                              </a>
                              <a
                                href={`/api/evidence/${file.filename}`}
                                className="btn btn-sm btn-outline-secondary"
                                download={file.originalName}
                              >
                                <i className="fas fa-download"></i>
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Investigation Notes */}
            <div className="card mb-4">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-sticky-note text-primary me-2"></i>
                  Investigation Notes
                </h5>
              </div>
              <div className="card-body">
                {/* Existing Notes Display */}
                {report.investigationHistory &&
                  report.investigationHistory.length > 0 && (
                    <div className="mb-4">
                      <h6 className="fw-bold">Investigation History</h6>
                      <div className="timeline">
                        {report.investigationHistory.map((entry, index) => (
                          <div
                            key={index}
                            className="border-start border-3 border-primary ps-3 pb-3"
                          >
                            <div className="d-flex justify-content-between">
                              <small className="text-muted">
                                {new Date(entry.timestamp).toLocaleString()}
                              </small>
                              <span className="badge bg-light text-dark">
                                {entry.investigatorName}
                              </span>
                            </div>
                            <p className="mb-0 mt-1">{entry.note}</p>
                            {entry.statusChange && (
                              <small className="text-info">
                                Status changed to:{' '}
                                {entry.statusChange.replace('_', ' ')}
                              </small>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Add New Note */}
                <div>
                  <h6 className="fw-bold">Add Investigation Note</h6>
                  <textarea
                    className="form-control mb-3"
                    rows="4"
                    placeholder="Add your investigation notes here..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                  />
                  <button
                    className="btn btn-primary"
                    onClick={addInvestigationNote}
                    disabled={noteLoading || !newNote.trim()}
                  >
                    {noteLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" />
                        Adding Note...
                      </>
                    ) : (
                      <>
                        <i className="fas fa-plus me-2"></i>
                        Add Note
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - Actions & Status */}
          <div className="col-lg-4">
            {/* Status Actions */}
            <div className="card mb-4">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-cog text-primary me-2"></i>
                  Actions
                </h5>
              </div>
              <div className="card-body">
                <div className="d-grid gap-2">
                  {report.status === 'assigned' && (
                    <button
                      className="btn btn-info"
                      onClick={() => updateStatus('under_review')}
                      disabled={statusUpdateLoading}
                    >
                      <i className="fas fa-search me-2"></i>
                      Start Investigation
                    </button>
                  )}

                  {report.status === 'under_review' && (
                    <button
                      className="btn btn-success"
                      onClick={() => updateStatus('completed')}
                      disabled={statusUpdateLoading}
                    >
                      <i className="fas fa-check me-2"></i>
                      Mark as Completed
                    </button>
                  )}

                  <button
                    className="btn btn-warning"
                    onClick={() => {
                      const priority =
                        report.priority === 'high' ? 'medium' : 'high';
                      // TODO: Implement priority update
                    }}
                  >
                    <i className="fas fa-flag me-2"></i>
                    {report.priority === 'high'
                      ? 'Lower Priority'
                      : 'Escalate Priority'}
                  </button>

                  <hr />

                  <button
                    className="btn btn-outline-primary"
                    onClick={() => window.print()}
                  >
                    <i className="fas fa-print me-2"></i>
                    Print Report
                  </button>
                </div>
              </div>
            </div>

            {/* Report Timeline */}
            <div className="card mb-4">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-history text-primary me-2"></i>
                  Report Timeline
                </h5>
              </div>
              <div className="card-body">
                <div className="timeline">
                  <div className="border-start border-3 border-primary ps-3 pb-3">
                    <div className="d-flex justify-content-between">
                      <strong className="text-success">Submitted</strong>
                      <small className="text-muted">
                        {new Date(report.createdAt).toLocaleDateString()}
                      </small>
                    </div>
                    <small className="text-muted">
                      Report submitted by reporter
                    </small>
                  </div>

                  {report.assignedAt && (
                    <div className="border-start border-3 border-warning ps-3 pb-3">
                      <div className="d-flex justify-content-between">
                        <strong className="text-warning">Assigned</strong>
                        <small className="text-muted">
                          {new Date(report.assignedAt).toLocaleDateString()}
                        </small>
                      </div>
                      <small className="text-muted">
                        Assigned to investigator
                      </small>
                    </div>
                  )}

                  {report.status === 'under_review' && (
                    <div className="border-start border-3 border-info ps-3 pb-3">
                      <div className="d-flex justify-content-between">
                        <strong className="text-info">Under Review</strong>
                        <small className="text-muted">
                          {new Date(report.updatedAt).toLocaleDateString()}
                        </small>
                      </div>
                      <small className="text-muted">
                        Investigation in progress
                      </small>
                    </div>
                  )}

                  {report.status === 'completed' && (
                    <div className="border-start border-3 border-success ps-3">
                      <div className="d-flex justify-content-between">
                        <strong className="text-success">Completed</strong>
                        <small className="text-muted">
                          {new Date(report.updatedAt).toLocaleDateString()}
                        </small>
                      </div>
                      <small className="text-muted">
                        Investigation completed
                      </small>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Evidence Viewer Modal */}
      {showEvidenceViewer && report.evidence && (
        <EvidenceViewer
          evidence={report.evidence}
          onClose={() => setShowEvidenceViewer(false)}
        />
      )}
    </div>
  );
}

export default function InvestigatorReportDetail() {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['investigator']}>
      <InvestigatorReportDetailContent />
    </ProtectedRoute>
  );
}
