'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useUserAuth } from '../../../contexts/UserAuthContext';
import { ProtectedRoute } from '../../../components/ProtectedRoute';

function InvestigatorSearchContent() {
  const { user, getToken } = useUserAuth();
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Search form state
  const [searchForm, setSearchForm] = useState({
    query: '',
    fraudType: 'all',
    region: 'all',
    dateFrom: '',
    dateTo: '',
    status: 'all',
    priority: 'all',
    evidenceType: 'all',
    amountRange: 'all',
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

  // Perform search
  const performSearch = async () => {
    try {
      setLoading(true);
      setError(null);
      setHasSearched(true);

      // Build query parameters
      const queryParams = new URLSearchParams();

      Object.entries(searchForm).forEach(([key, value]) => {
        if (value && value !== 'all') {
          queryParams.set(key, value);
        }
      });

      const response = await investigatorFetch(
        `/api/investigator/search?${queryParams.toString()}`
      );

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();
      setSearchResults(data.data || []);
    } catch (err) {
      console.error('Search error:', err);
      setError(err.message);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Handle form submission
  const handleSearch = (e) => {
    e.preventDefault();
    performSearch();
  };

  // Clear search
  const clearSearch = () => {
    setSearchForm({
      query: '',
      fraudType: 'all',
      region: 'all',
      dateFrom: '',
      dateTo: '',
      status: 'all',
      priority: 'all',
      evidenceType: 'all',
      amountRange: 'all',
    });
    setSearchResults([]);
    setHasSearched(false);
    setError(null);
  };

  // Ghana regions for dropdown
  const ghanaRegions = [
    'Greater Accra',
    'Ashanti',
    'Western',
    'Eastern',
    'Northern',
    'Upper East',
    'Upper West',
    'Volta',
    'Central',
    'Brong-Ahafo',
    'Western North',
    'Ahafo',
    'Bono',
    'Bono East',
    'North East',
    'Savannah',
    'Oti',
  ];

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
                  <li className="breadcrumb-item active">Advanced Search</li>
                </ol>
              </nav>
              <h1 className="h3 mb-0 text-dark">
                <i className="fas fa-search text-primary me-3"></i>
                Advanced Report Search
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="container-fluid px-4 py-4">
        <div className="row">
          {/* Search Form */}
          <div className="col-lg-4 mb-4">
            <div className="card">
              <div className="card-header bg-white">
                <h5 className="mb-0">
                  <i className="fas fa-filter text-primary me-2"></i>
                  Search Criteria
                </h5>
              </div>
              <div className="card-body">
                <form onSubmit={handleSearch}>
                  {/* Text Search */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Search Text</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Search in descriptions, names, details..."
                      value={searchForm.query}
                      onChange={(e) =>
                        setSearchForm({ ...searchForm, query: e.target.value })
                      }
                    />
                    <small className="text-muted">
                      Search across report descriptions, reporter names, and
                      fraud details
                    </small>
                  </div>

                  {/* Fraud Type */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Fraud Type</label>
                    <select
                      className="form-select"
                      value={searchForm.fraudType}
                      onChange={(e) =>
                        setSearchForm({
                          ...searchForm,
                          fraudType: e.target.value,
                        })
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

                  {/* Region */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Region</label>
                    <select
                      className="form-select"
                      value={searchForm.region}
                      onChange={(e) =>
                        setSearchForm({ ...searchForm, region: e.target.value })
                      }
                    >
                      <option value="all">All Regions</option>
                      {ghanaRegions.map((region) => (
                        <option key={region} value={region}>
                          {region}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Date Range */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Date Range</label>
                    <div className="row g-2">
                      <div className="col-6">
                        <input
                          type="date"
                          className="form-control form-control-sm"
                          placeholder="From"
                          value={searchForm.dateFrom}
                          onChange={(e) =>
                            setSearchForm({
                              ...searchForm,
                              dateFrom: e.target.value,
                            })
                          }
                        />
                        <small className="text-muted">From</small>
                      </div>
                      <div className="col-6">
                        <input
                          type="date"
                          className="form-control form-control-sm"
                          placeholder="To"
                          value={searchForm.dateTo}
                          onChange={(e) =>
                            setSearchForm({
                              ...searchForm,
                              dateTo: e.target.value,
                            })
                          }
                        />
                        <small className="text-muted">To</small>
                      </div>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Status</label>
                    <select
                      className="form-select"
                      value={searchForm.status}
                      onChange={(e) =>
                        setSearchForm({ ...searchForm, status: e.target.value })
                      }
                    >
                      <option value="all">All Status</option>
                      <option value="assigned">Assigned</option>
                      <option value="under_review">Under Review</option>
                      <option value="completed">Completed</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  {/* Priority */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Priority</label>
                    <select
                      className="form-select"
                      value={searchForm.priority}
                      onChange={(e) =>
                        setSearchForm({
                          ...searchForm,
                          priority: e.target.value,
                        })
                      }
                    >
                      <option value="all">All Priorities</option>
                      <option value="high">High Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="low">Low Priority</option>
                    </select>
                  </div>

                  {/* Evidence Type */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">
                      Evidence Available
                    </label>
                    <select
                      className="form-select"
                      value={searchForm.evidenceType}
                      onChange={(e) =>
                        setSearchForm({
                          ...searchForm,
                          evidenceType: e.target.value,
                        })
                      }
                    >
                      <option value="all">Any/None</option>
                      <option value="with_evidence">With Evidence</option>
                      <option value="images">With Images</option>
                      <option value="documents">With Documents</option>
                      <option value="audio">With Audio</option>
                      <option value="no_evidence">No Evidence</option>
                    </select>
                  </div>

                  {/* Amount Range */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">
                      Amount Involved
                    </label>
                    <select
                      className="form-select"
                      value={searchForm.amountRange}
                      onChange={(e) =>
                        setSearchForm({
                          ...searchForm,
                          amountRange: e.target.value,
                        })
                      }
                    >
                      <option value="all">Any Amount</option>
                      <option value="0-100">GHS 0 - 100</option>
                      <option value="100-500">GHS 100 - 500</option>
                      <option value="500-1000">GHS 500 - 1,000</option>
                      <option value="1000-5000">GHS 1,000 - 5,000</option>
                      <option value="5000-10000">GHS 5,000 - 10,000</option>
                      <option value="10000+">GHS 10,000+</option>
                    </select>
                  </div>

                  {/* Action Buttons */}
                  <div className="d-grid gap-2">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Searching...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-search me-2"></i>
                          Search Reports
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={clearSearch}
                    >
                      <i className="fas fa-times me-2"></i>
                      Clear All
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Quick Search Tips */}
            <div className="card mt-4">
              <div className="card-header bg-light">
                <h6 className="mb-0">
                  <i className="fas fa-lightbulb text-warning me-2"></i>
                  Search Tips
                </h6>
              </div>
              <div className="card-body">
                <ul className="list-unstyled mb-0 small">
                  <li className="mb-2">
                    <i className="fas fa-check text-success me-2"></i>
                    Use specific keywords for better results
                  </li>
                  <li className="mb-2">
                    <i className="fas fa-check text-success me-2"></i>
                    Combine multiple filters to narrow down
                  </li>
                  <li className="mb-2">
                    <i className="fas fa-check text-success me-2"></i>
                    Date ranges help find time-specific patterns
                  </li>
                  <li className="mb-0">
                    <i className="fas fa-check text-success me-2"></i>
                    Priority filters help focus on urgent cases
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Search Results */}
          <div className="col-lg-8">
            <div className="card">
              <div className="card-header bg-white">
                <div className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="fas fa-list text-primary me-2"></i>
                    Search Results
                    {hasSearched && (
                      <span className="badge bg-secondary ms-2">
                        {searchResults.length} found
                      </span>
                    )}
                  </h5>
                  {searchResults.length > 0 && (
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => {
                        // TODO: Implement export functionality
                        alert('Export functionality coming soon');
                      }}
                    >
                      <i className="fas fa-download me-2"></i>
                      Export Results
                    </button>
                  )}
                </div>
              </div>
              <div className="card-body p-0">
                {!hasSearched ? (
                  <div className="text-center py-5">
                    <i className="fas fa-search fa-4x text-muted mb-3"></i>
                    <h5 className="text-muted">Enter search criteria</h5>
                    <p className="text-muted">
                      Use the search form on the left to find specific reports
                    </p>
                  </div>
                ) : loading ? (
                  <div className="text-center py-5">
                    <div
                      className="spinner-border text-primary mb-3"
                      role="status"
                    >
                      <span className="visually-hidden">Searching...</span>
                    </div>
                    <h6 className="text-muted">Searching reports...</h6>
                  </div>
                ) : error ? (
                  <div className="text-center py-5">
                    <i className="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                    <h6 className="text-danger">Search Error</h6>
                    <p className="text-muted">{error}</p>
                    <button className="btn btn-primary" onClick={performSearch}>
                      <i className="fas fa-retry me-2"></i>
                      Try Again
                    </button>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="text-center py-5">
                    <i className="fas fa-inbox fa-4x text-muted mb-3"></i>
                    <h6 className="text-muted">No Results Found</h6>
                    <p className="text-muted">
                      Try adjusting your search criteria or using different
                      keywords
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
                          <th>Region</th>
                          <th>Date</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {searchResults.map((report) => (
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
                              <small>{report.region}</small>
                            </td>
                            <td>
                              <small>
                                {new Date(
                                  report.incidentDate || report.createdAt
                                ).toLocaleDateString()}
                              </small>
                            </td>
                            <td>
                              <Link
                                href={`/investigator/reports/${report._id}`}
                                className="btn btn-sm btn-outline-primary"
                              >
                                <i className="fas fa-eye me-1"></i>
                                View
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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

export default function InvestigatorSearch() {
  return (
    <ProtectedRoute requireAuth={true} allowedRoles={['investigator']}>
      <InvestigatorSearchContent />
    </ProtectedRoute>
  );
}
