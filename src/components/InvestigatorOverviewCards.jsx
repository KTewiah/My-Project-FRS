'use client';

import React, { useState, useEffect } from 'react';
import InvestigatorDetailsModal from './InvestigatorDetailsModal';
import AssignCaseModal from './AssignCaseModal';
import { useRouter } from 'next/navigation';

export default function InvestigatorOverviewCards({ adminFetch }) {
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({});
  // Modal states
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedInvestigator, setSelectedInvestigator] = useState(null);

  useEffect(() => {
    loadInvestigatorsData();
  }, []);

  const loadInvestigatorsData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load investigators
      const investigatorResponse = await adminFetch(
        '/api/admin/users?role=investigator'
      );

      if (!investigatorResponse.ok) {
        throw new Error('Failed to load investigators');
      }

      const investigatorData = await investigatorResponse.json();
      const investigators =
        investigatorData.data?.users || investigatorData.data || [];
      // Ensure investigators is always an array
      setInvestigators(Array.isArray(investigators) ? investigators : []);

      // Load stats
      const statsResponse = await adminFetch('/api/admin/investigator-stats');

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData.data || {});
      }
    } catch (err) {
      console.error('Error loading investigators data:', err);
      setError(err.message || 'Failed to load investigators data');
    } finally {
      setLoading(false);
    }
  };

  const getInvestigatorStats = (investigatorId) => {
    const investigatorStats = stats[investigatorId];
    if (!investigatorStats) {
      return {
        totalCases: 0,
        openCases: 0,
        recentCase: 'No cases assigned',
      };
    }

    return {
      totalCases: investigatorStats.totalCases || 0,
      openCases: investigatorStats.openCases || 0,
      recentCase: investigatorStats.recentCase || 'No recent cases',
    };
  };

  const handleAction = (investigator, action) => {
    setSelectedInvestigator(investigator);

    switch (action) {
      case 'view':
        setShowDetailsModal(true);
        break;
      case 'assign':
        setShowAssignModal(true);
        break;
      case 'reset-password':
        handleResetPassword(investigator);
        break;
      case 'deactivate':
        handleDeactivate(investigator);
        break;
    }
  };

  const handleResetPassword = async (investigator) => {
    if (
      !confirm(
        `Reset password for ${investigator.firstName} ${investigator.lastName}?`
      )
    ) {
      return;
    }

    try {
      const response = await adminFetch(
        `/api/admin/reset-password/${investigator._id}`,
        {
          method: 'POST',
        }
      );
      let result;
      if (response.ok) {
        try {
          result = await response.json();
          alert(
            `Password reset successful!\nNew temporary password: ${result.data.temporaryPassword}\nPlease share this securely with the investigator.`
          );
        } catch (e) {
          alert('Password reset succeeded, but response was not valid JSON');
        }
      } else {
        try {
          result = await response.json();
          alert(result.error || 'Failed to reset password');
        } catch (e) {
          alert('Failed to reset password');
        }
      }
    } catch (err) {
      console.error('Error resetting password:', err);
      alert('Error resetting password. Please try again.');
    }
  };

  const handleDeactivate = async (investigator) => {
    const action = investigator.isActive ? 'deactivate' : 'activate';
    const actionText = investigator.isActive ? 'deactivate' : 'activate';

    if (
      !confirm(
        `Are you sure you want to ${actionText} ${investigator.firstName} ${investigator.lastName}?`
      )
    ) {
      return;
    }

    try {
      const response = await adminFetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userIds: [investigator._id],
          action: action,
        }),
      });

      if (response.ok) {
        alert(`Investigator ${actionText}d successfully!`);
        loadInvestigatorsData(); // Refresh data
      } else {
        const error = await response.json();
        throw new Error(
          error.message || `Failed to ${actionText} investigator`
        );
      }
    } catch (err) {
      console.error(`Error ${actionText}ing investigator:`, err);
      alert(`Error ${actionText}ing investigator: ${err.message}`);
    }
  };

  const handleCloseDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedInvestigator(null);
  };

  const handleCloseAssignModal = () => {
    setShowAssignModal(false);
    setSelectedInvestigator(null);
  };

  const handleAssignSuccess = () => {
    // Refresh the investigators data to show updated case counts
    loadInvestigatorsData();
  };

  // Component rendering logic
  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading investigators...</span>
        </div>
        <p className="text-muted mt-2">Loading investigators...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger">
        <i className="fas fa-exclamation-triangle me-2"></i>
        {error}
        <button
          className="btn btn-sm btn-outline-danger ms-2"
          onClick={loadInvestigatorsData}
        >
          <i className="fas fa-retry me-1"></i>
          Retry
        </button>
      </div>
    );
  }

  if (!Array.isArray(investigators) || investigators.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="fas fa-user-shield fa-3x text-muted mb-3"></i>
        <h5 className="text-muted">No Investigators Found</h5>
        <p className="text-muted">
          Create investigators to start managing cases.
        </p>
      </div>
    );
  }

  return (
    <div className="investigator-overview-cards">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h5 className="mb-0">
          <i className="fas fa-user-shield text-primary me-2"></i>
          Manage Investigators (
          {Array.isArray(investigators) ? investigators.length : 0}{' '}
          Investigators)
        </h5>
        <button
          className="btn btn-outline-primary btn-sm"
          onClick={loadInvestigatorsData}
        >
          <i className="fas fa-sync-alt me-1"></i>
          Refresh
        </button>
      </div>

      <div className="row">
        {Array.isArray(investigators) &&
          investigators.map((investigator) => {
            const investigatorStats = getInvestigatorStats(investigator._id);

            return (
              <div key={investigator._id} className="col-lg-6 col-xl-4 mb-4">
                <div
                  className={`card h-100 shadow-sm ${
                    !investigator.isActive ? 'border-warning' : 'border-0'
                  }`}
                >
                  <div className="card-body">
                    {/* Header with Avatar and Status */}
                    <div className="d-flex align-items-start justify-content-between mb-3">
                      <div className="d-flex align-items-center">
                        <div
                          className="bg-primary rounded-circle text-white text-center me-3 flex-shrink-0"
                          style={{
                            width: '50px',
                            height: '50px',
                            lineHeight: '50px',
                            fontSize: '18px',
                          }}
                        >
                          {investigator.firstName?.[0]?.toUpperCase()}
                          {investigator.lastName?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <h6 className="mb-1 fw-bold">
                            👤 {investigator.firstName} {investigator.lastName}
                          </h6>
                          <p className="text-muted small mb-0">
                            📧 {investigator.email}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`badge ${
                          investigator.isActive ? 'bg-success' : 'bg-warning'
                        }`}
                      >
                        {investigator.isActive ? '✅ Active' : '⚠️ Inactive'}
                      </span>
                    </div>

                    {/* Investigator Details */}
                    <div className="mb-3">
                      <div className="row text-sm">
                        <div className="col-12 mb-2">
                          <span className="text-muted">🗓 Joined:</span>
                          <span className="ms-2">
                            {new Date(
                              investigator.createdAt
                            ).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="col-12 mb-2">
                          <span className="text-muted">🔐 Role:</span>
                          <span className="ms-2 badge bg-warning text-dark">
                            Investigator
                          </span>
                        </div>
                        <div className="col-12 mb-2">
                          <span className="text-muted">📂 Assigned Cases:</span>
                          <span className="ms-2 fw-bold text-primary">
                            {investigatorStats.totalCases} (
                            {investigatorStats.openCases} open)
                          </span>
                        </div>
                        <div className="col-12">
                          <span className="text-muted">📋 Recent:</span>
                          <span
                            className="ms-2 text-truncate d-inline-block"
                            style={{ maxWidth: '200px' }}
                          >
                            {investigatorStats.recentCase}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="row g-2">
                      <div className="col-6">
                        <button
                          className="btn btn-primary btn-sm w-100"
                          onClick={() => handleAction(investigator, 'view')}
                          title="View investigator details"
                        >
                          <i className="fas fa-eye me-1"></i>
                          View Details
                        </button>
                      </div>
                      <div className="col-6">
                        <button
                          className="btn btn-success btn-sm w-100"
                          onClick={() => handleAction(investigator, 'assign')}
                          disabled={!investigator.isActive}
                          title="Assign cases to investigator"
                        >
                          <i className="fas fa-plus me-1"></i>
                          Assign Case
                        </button>
                      </div>
                      <div className="col-6">
                        <button
                          className="btn btn-warning btn-sm w-100"
                          onClick={() =>
                            handleAction(investigator, 'reset-password')
                          }
                          title="Reset investigator password"
                        >
                          <i className="fas fa-key me-1"></i>
                          Reset Password
                        </button>
                      </div>
                      <div className="col-6">
                        <button
                          className={`btn ${
                            investigator.isActive
                              ? 'btn-danger'
                              : 'btn-secondary'
                          } btn-sm w-100`}
                          onClick={() =>
                            handleAction(investigator, 'deactivate')
                          }
                          title={
                            investigator.isActive
                              ? 'Deactivate investigator'
                              : 'Activate investigator'
                          }
                        >
                          <i
                            className={`fas ${
                              investigator.isActive
                                ? 'fa-user-times'
                                : 'fa-user-check'
                            } me-1`}
                          ></i>
                          {investigator.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Footer with Last Login */}
                  <div className="card-footer bg-light text-center">
                    <small className="text-muted">
                      <i className="fas fa-clock me-1"></i>
                      Last login:{' '}
                      {investigator.lastLogin
                        ? new Date(investigator.lastLogin).toLocaleDateString()
                        : 'Never logged in'}
                    </small>
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {/* Modals */}
      {showDetailsModal && selectedInvestigator && (
        <InvestigatorDetailsModal
          investigator={selectedInvestigator}
          adminFetch={adminFetch}
          onClose={handleCloseDetailsModal}
          onRefresh={loadInvestigatorsData}
        />
      )}

      {showAssignModal && selectedInvestigator && (
        <AssignCaseModal
          investigator={selectedInvestigator}
          adminFetch={adminFetch}
          onClose={handleCloseAssignModal}
          onSuccess={handleAssignSuccess}
        />
      )}
    </div>
  );
}
