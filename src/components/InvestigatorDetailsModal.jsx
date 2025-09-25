import React, { useState, useEffect } from 'react';

const InvestigatorDetailsModal = ({ investigator, adminFetch, onClose, onRefresh }) => {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (investigator) {
      fetchInvestigatorDetails();
    }
  }, [investigator]);

  const fetchInvestigatorDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await adminFetch(`/api/admin/investigator-details/${investigator._id}`);
      if (response.ok) {
        const result = await response.json();
        setDetails(result.data);
      } else {
        throw new Error('Failed to fetch investigator details');
      }
    } catch (err) {
      console.error('Error fetching investigator details:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusColors = {
      pending: 'badge bg-warning text-dark',
      investigating: 'badge bg-primary',
      resolved: 'badge bg-success',
      closed: 'badge bg-secondary',
    };
    return statusColors[status] || 'badge bg-light text-dark';
  };

  const getPriorityBadge = (priority) => {
    const priorityColors = {
      low: 'badge bg-info',
      medium: 'badge bg-warning text-dark',
      high: 'badge bg-danger',
      critical: 'badge bg-dark',
    };
    return priorityColors[priority] || 'badge bg-secondary';
  };

  if (!investigator) return null;

  return (
    <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              <i className="fas fa-user-shield text-primary me-2"></i>
              Investigator Details: {investigator.firstName} {investigator.lastName}
            </h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>

          <div className="modal-body" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            {loading ? (
              <div className="text-center p-4">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2">Loading investigator details...</p>
              </div>
            ) : error ? (
              <div className="alert alert-danger">
                <i className="fas fa-exclamation-triangle me-2"></i>
                Error: {error}
                <button 
                  className="btn btn-sm btn-outline-danger ms-2" 
                  onClick={fetchInvestigatorDetails}
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                {/* Tabs Navigation */}
                <ul className="nav nav-tabs mb-3">
                  <li className="nav-item">
                    <button 
                      className={`nav-link ${activeTab === 'overview' ? 'active' : ''}`}
                      onClick={() => setActiveTab('overview')}
                    >
                      <i className="fas fa-chart-line me-1"></i>
                      Overview
                    </button>
                  </li>
                  <li className="nav-item">
                    <button 
                      className={`nav-link ${activeTab === 'cases' ? 'active' : ''}`}
                      onClick={() => setActiveTab('cases')}
                    >
                      <i className="fas fa-folder me-1"></i>
                      Assigned Cases ({details.assignedCases.length})
                    </button>
                  </li>
                  <li className="nav-item">
                    <button 
                      className={`nav-link ${activeTab === 'notes' ? 'active' : ''}`}
                      onClick={() => setActiveTab('notes')}
                    >
                      <i className="fas fa-sticky-note me-1"></i>
                      Investigation Notes
                    </button>
                  </li>
                  <li className="nav-item">
                    <button 
                      className={`nav-link ${activeTab === 'activity' ? 'active' : ''}`}
                      onClick={() => setActiveTab('activity')}
                    >
                      <i className="fas fa-history me-1"></i>
                      Recent Activity
                    </button>
                  </li>
                </ul>

                {/* Tab Content */}
                {activeTab === 'overview' && (
                  <div className="row">
                    {/* Personal Information */}
                    <div className="col-md-6 mb-3">
                      <div className="card h-100">
                        <div className="card-header">
                          <h6 className="mb-0"><i className="fas fa-user me-2"></i>Personal Information</h6>
                        </div>
                        <div className="card-body">
                          <table className="table table-sm table-borderless">
                            <tbody>
                              <tr>
                                <td><strong>Name:</strong></td>
                                <td>{details.personal.firstName} {details.personal.lastName}</td>
                              </tr>
                              <tr>
                                <td><strong>Email:</strong></td>
                                <td>{details.personal.email}</td>
                              </tr>
                              <tr>
                                <td><strong>Phone:</strong></td>
                                <td>{details.personal.phoneNumber || 'Not provided'}</td>
                              </tr>
                              <tr>
                                <td><strong>Department:</strong></td>
                                <td>{details.personal.department}</td>
                              </tr>
                              <tr>
                                <td><strong>Join Date:</strong></td>
                                <td>{formatDate(details.personal.joinDate)}</td>
                              </tr>
                              <tr>
                                <td><strong>Last Login:</strong></td>
                                <td>{details.personal.lastLogin ? formatDate(details.personal.lastLogin) : 'Never'}</td>
                              </tr>
                              <tr>
                                <td><strong>Status:</strong></td>
                                <td>
                                  <span className={`badge ${details.personal.isActive ? 'bg-success' : 'bg-danger'}`}>
                                    {details.personal.isActive ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* Performance Statistics */}
                    <div className="col-md-6 mb-3">
                      <div className="card h-100">
                        <div className="card-header">
                          <h6 className="mb-0"><i className="fas fa-chart-bar me-2"></i>Performance Statistics</h6>
                        </div>
                        <div className="card-body">
                          <div className="row text-center mb-3">
                            <div className="col-6">
                              <div className="text-primary">
                                <h4 className="mb-0">{details.progress.caseStats.total}</h4>
                                <small>Total Cases</small>
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="text-success">
                                <h4 className="mb-0">{details.progress.successRate}%</h4>
                                <small>Success Rate</small>
                              </div>
                            </div>
                          </div>
                          
                          <div className="row mb-3">
                            <div className="col-6">
                              <div className="text-warning">
                                <h5 className="mb-0">{details.progress.caseStats.investigating}</h5>
                                <small>Investigating</small>
                              </div>
                            </div>
                            <div className="col-6">
                              <div className="text-info">
                                <h5 className="mb-0">{details.progress.caseStats.pending}</h5>
                                <small>Pending</small>
                              </div>
                            </div>
                          </div>

                          <div className="mb-2">
                            <strong>Total Amount Handled:</strong>
                            <div className="text-primary h5">{formatCurrency(details.progress.totalAmountHandled)}</div>
                          </div>

                          <div className="mb-0">
                            <strong>Avg. Resolution Time:</strong>
                            <div className="text-muted">{details.progress.averageResolutionTime}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'cases' && (
                  <div>
                    {details.assignedCases.length === 0 ? (
                      <div className="text-center text-muted p-4">
                        <i className="fas fa-folder-open fa-3x mb-3"></i>
                        <p>No cases assigned to this investigator</p>
                      </div>
                    ) : (
                      <div className="row">
                        {details.assignedCases.map((case_, index) => (
                          <div key={case_.id} className="col-md-6 mb-3">
                            <div className="card">
                              <div className="card-header d-flex justify-content-between align-items-center">
                                <h6 className="mb-0">Case #{index + 1}</h6>
                                <div>
                                  <span className={getStatusBadge(case_.status)}>{case_.status}</span>
                                  <span className={`ms-2 ${getPriorityBadge(case_.priority)}`}>{case_.priority}</span>
                                </div>
                              </div>
                              <div className="card-body">
                                <p><strong>Type:</strong> {case_.fraudType}</p>
                                <p><strong>Victim:</strong> {case_.victimName}</p>
                                <p><strong>Amount:</strong> {formatCurrency(case_.amountLost)}</p>
                                <p><strong>Location:</strong> {case_.location || 'Not specified'}</p>
                                <p><strong>Assigned:</strong> {formatDate(case_.dateAssigned)}</p>
                                <p><strong>Last Update:</strong> {formatDate(case_.lastUpdate)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'notes' && (
                  <div>
                    {details.investigationNotes.length === 0 ? (
                      <div className="text-center text-muted p-4">
                        <i className="fas fa-sticky-note fa-3x mb-3"></i>
                        <p>No investigation notes found</p>
                      </div>
                    ) : (
                      <div className="row">
                        {details.investigationNotes.map((note) => (
                          <div key={note.id} className="col-12 mb-3">
                            <div className="card">
                              <div className="card-body">
                                <div className="d-flex justify-content-between align-items-start mb-2">
                                  <h6 className="mb-0">
                                    <span className="badge bg-primary me-2">{note.type}</span>
                                    By: {note.createdBy}
                                  </h6>
                                  <small className="text-muted">{formatDate(note.timestamp)}</small>
                                </div>
                                <p className="mb-0">{note.content}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'activity' && (
                  <div>
                    {details.recentActivity.length === 0 ? (
                      <div className="text-center text-muted p-4">
                        <i className="fas fa-history fa-3x mb-3"></i>
                        <p>No recent activity found</p>
                      </div>
                    ) : (
                      <div className="list-group">
                        {details.recentActivity.map((activity) => (
                          <div key={activity.id} className="list-group-item">
                            <div className="d-flex justify-content-between align-items-start">
                              <div>
                                <h6 className="mb-1">
                                  <span className="badge bg-info me-2">{activity.action}</span>
                                  {activity.description}
                                </h6>
                              </div>
                              <small className="text-muted">{formatDate(activity.timestamp)}</small>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              <i className="fas fa-times me-2"></i>
              Close
            </button>
            <button type="button" className="btn btn-primary" onClick={fetchInvestigatorDetails}>
              <i className="fas fa-sync-alt me-2"></i>
              Refresh
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvestigatorDetailsModal;
