import React, { useState, useEffect } from 'react';

const AssignCaseModal = ({ investigator, adminFetch, onClose, onSuccess }) => {
  const [unassignedCases, setUnassignedCases] = useState([]);
  const [selectedCases, setSelectedCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState(null);
  const [priority, setPriority] = useState('medium');
  const [notes, setNotes] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterFraudType, setFilterFraudType] = useState('all');

  useEffect(() => {
    if (investigator) {
      fetchUnassignedCases();
    }
  }, [investigator]);

  const fetchUnassignedCases = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await adminFetch('/api/admin/unassigned-cases');
      if (response.ok) {
        const result = await response.json();
        setUnassignedCases(result.data);
      } else {
        throw new Error('Failed to fetch unassigned cases');
      }
    } catch (err) {
      console.error('Error fetching unassigned cases:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCaseSelection = (caseId) => {
    setSelectedCases(prev => 
      prev.includes(caseId) 
        ? prev.filter(id => id !== caseId)
        : [...prev, caseId]
    );
  };

  const handleSelectAll = () => {
    const filteredCaseIds = getFilteredCases().map(c => c.id);
    if (selectedCases.length === filteredCaseIds.length) {
      setSelectedCases([]);
    } else {
      setSelectedCases(filteredCaseIds);
    }
  };

  const handleAssignCases = async () => {
    if (selectedCases.length === 0) {
      alert('Please select at least one case to assign');
      return;
    }

    try {
      setAssigning(true);
      
      const response = await adminFetch('/api/admin/unassigned-cases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          investigatorId: investigator._id,
          caseIds: selectedCases,
          priority,
          notes,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        alert(`Success! ${result.data.assignedCases} case(s) assigned to ${result.data.investigatorName}`);
        onSuccess();
        onClose();
      } else {
        const error = await response.json();
        throw new Error(error.message || 'Failed to assign cases');
      }
    } catch (err) {
      console.error('Error assigning cases:', err);
      alert(`Error: ${err.message}`);
    } finally {
      setAssigning(false);
    }
  };

  const getFilteredCases = () => {
    return unassignedCases.filter(case_ => {
      const matchesSearch = 
        case_.fraudType.toLowerCase().includes(searchTerm.toLowerCase()) ||
        case_.victimName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        case_.location.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesFraudType = 
        filterFraudType === 'all' || case_.fraudType === filterFraudType;
      
      return matchesSearch && matchesFraudType;
    });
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
      day: 'numeric'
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

  const getUrgencyBadge = (urgency) => {
    const urgencyColors = {
      low: 'badge bg-info',
      medium: 'badge bg-warning text-dark',
      high: 'badge bg-danger',
      critical: 'badge bg-dark',
    };
    return urgencyColors[urgency] || 'badge bg-secondary';
  };

  const uniqueFraudTypes = [...new Set(unassignedCases.map(c => c.fraudType))];
  const filteredCases = getFilteredCases();

  if (!investigator) return null;

  return (
    <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              <i className="fas fa-plus-circle text-success me-2"></i>
              Assign Cases to {investigator.firstName} {investigator.lastName}
            </h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>

          <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
            {loading ? (
              <div className="text-center p-4">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2">Loading unassigned cases...</p>
              </div>
            ) : error ? (
              <div className="alert alert-danger">
                <i className="fas fa-exclamation-triangle me-2"></i>
                Error: {error}
                <button 
                  className="btn btn-sm btn-outline-danger ms-2" 
                  onClick={fetchUnassignedCases}
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                {/* Assignment Configuration */}
                <div className="card mb-3">
                  <div className="card-body">
                    <h6 className="card-title">Assignment Configuration</h6>
                    <div className="row">
                      <div className="col-md-4">
                        <label htmlFor="priority" className="form-label">Priority Level</label>
                        <select 
                          className="form-select" 
                          value={priority} 
                          onChange={(e) => setPriority(e.target.value)}
                          id="priority"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                      <div className="col-md-8">
                        <label htmlFor="notes" className="form-label">Assignment Notes (Optional)</label>
                        <textarea 
                          className="form-control" 
                          rows="2" 
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Add any special instructions or notes for the investigator..."
                          id="notes"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Filters and Search */}
                <div className="card mb-3">
                  <div className="card-body">
                    <div className="row align-items-end">
                      <div className="col-md-5">
                        <label htmlFor="search" className="form-label">Search Cases</label>
                        <div className="input-group">
                          <span className="input-group-text">
                            <i className="fas fa-search"></i>
                          </span>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Search by fraud type, victim name, or location..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            id="search"
                          />
                        </div>
                      </div>
                      <div className="col-md-4">
                        <label htmlFor="fraudTypeFilter" className="form-label">Filter by Fraud Type</label>
                        <select 
                          className="form-select" 
                          value={filterFraudType} 
                          onChange={(e) => setFilterFraudType(e.target.value)}
                          id="fraudTypeFilter"
                        >
                          <option value="all">All Types</option>
                          {uniqueFraudTypes.map(type => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-md-3">
                        <button 
                          className="btn btn-outline-primary w-100" 
                          onClick={handleSelectAll}
                          disabled={filteredCases.length === 0}
                        >
                          {selectedCases.length === filteredCases.length && filteredCases.length > 0
                            ? 'Deselect All' 
                            : 'Select All'
                          }
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Selected Cases Summary */}
                {selectedCases.length > 0 && (
                  <div className="alert alert-info">
                    <i className="fas fa-info-circle me-2"></i>
                    <strong>{selectedCases.length} case(s) selected</strong> for assignment to {investigator.firstName} {investigator.lastName}
                  </div>
                )}

                {/* Cases List */}
                {filteredCases.length === 0 ? (
                  <div className="text-center text-muted p-4">
                    <i className="fas fa-folder-open fa-3x mb-3"></i>
                    <p>
                      {unassignedCases.length === 0 
                        ? 'No unassigned cases available' 
                        : 'No cases match your search criteria'
                      }
                    </p>
                  </div>
                ) : (
                  <div className="row">
                    {filteredCases.map((case_) => (
                      <div key={case_.id} className="col-md-6 mb-3">
                        <div 
                          className={`card h-100 ${selectedCases.includes(case_.id) ? 'border-primary shadow-sm' : ''}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleCaseSelection(case_.id)}
                        >
                          <div className="card-header d-flex justify-content-between align-items-center">
                            <div className="form-check">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                checked={selectedCases.includes(case_.id)}
                                onChange={() => handleCaseSelection(case_.id)}
                                onClick={(e) => e.stopPropagation()}
                              />
                            </div>
                            <div>
                              <span className={getStatusBadge(case_.status)}>{case_.status}</span>
                              <span className={`ms-2 ${getUrgencyBadge(case_.urgency)}`}>{case_.urgency}</span>
                            </div>
                          </div>
                          <div className="card-body">
                            <h6 className="card-title">{case_.fraudType}</h6>
                            <div className="small text-muted mb-2">
                              <p><i className="fas fa-user me-1"></i><strong>Victim:</strong> {case_.victimName}</p>
                              <p><i className="fas fa-envelope me-1"></i><strong>Email:</strong> {case_.victimEmail}</p>
                              <p><i className="fas fa-phone me-1"></i><strong>Phone:</strong> {case_.victimPhone}</p>
                              <p><i className="fas fa-map-marker-alt me-1"></i><strong>Location:</strong> {case_.location || 'Not specified'}</p>
                              <p><i className="fas fa-money-bill me-1"></i><strong>Amount:</strong> {formatCurrency(case_.amountLost)}</p>
                              <p><i className="fas fa-calendar me-1"></i><strong>Reported:</strong> {formatDate(case_.dateReported)}</p>
                            </div>
                            {case_.description && (
                              <p className="card-text small">
                                <strong>Description:</strong> {case_.description.substring(0, 100)}
                                {case_.description.length > 100 && '...'}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="modal-footer">
            <div className="me-auto">
              <span className="text-muted">
                {filteredCases.length} case(s) available • {selectedCases.length} selected
              </span>
            </div>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              <i className="fas fa-times me-2"></i>
              Cancel
            </button>
            <button 
              type="button" 
              className="btn btn-success" 
              onClick={handleAssignCases}
              disabled={selectedCases.length === 0 || assigning}
            >
              {assigning ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Assigning...
                </>
              ) : (
                <>
                  <i className="fas fa-check me-2"></i>
                  Assign {selectedCases.length} Case(s)
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignCaseModal;
