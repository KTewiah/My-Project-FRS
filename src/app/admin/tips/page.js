'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { withAdminAuth } from '../../../components/AdminProtectedRoute';
import { adminFetch } from '../../../lib/adminUtils';

function AdminTipsContent() {
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
  const [selectedTip, setSelectedTip] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'online',
    details: [''],
    icon: 'fas fa-shield-alt',
    tags: '',
    isActive: true,
  });
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    totalViews: 0,
    totalLikes: 0,
    totalShares: 0,
  });
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    status: 'active', // Default to showing only active tips
  });

  const categories = [
    { id: 'online', name: 'Online Safety', icon: 'fas fa-globe' },
    { id: 'phone', name: 'Phone Security', icon: 'fas fa-phone' },
    { id: 'banking', name: 'Banking', icon: 'fas fa-university' },
    { id: 'email', name: 'Email Safety', icon: 'fas fa-envelope' },
    { id: 'social', name: 'Social Media', icon: 'fas fa-users' },
    { id: 'investment', name: 'Investment', icon: 'fas fa-chart-line' },
    { id: 'land', name: 'Land Fraud', icon: 'fas fa-home' },
    { id: 'identity', name: 'Identity Theft', icon: 'fas fa-id-card' },
    { id: 'mobile', name: 'Mobile Money', icon: 'fas fa-mobile-alt' },
    { id: 'romance', name: 'Romance Scams', icon: 'fas fa-heart' },
  ];

  const iconOptions = [
    'fas fa-shield-alt',
    'fas fa-exclamation-triangle',
    'fas fa-lock',
    'fas fa-eye',
    'fas fa-phone',
    'fas fa-envelope',
    'fas fa-globe',
    'fas fa-users',
    'fas fa-university',
    'fas fa-credit-card',
    'fas fa-chart-line',
    'fas fa-home',
    'fas fa-id-card',
    'fas fa-mobile-alt',
    'fas fa-heart',
    'fas fa-wifi',
    'fas fa-shopping-cart',
    'fas fa-car',
    'fas fa-briefcase',
    'fas fa-graduation-cap',
    'fas fa-lightbulb',
    'fas fa-warning',
    'fas fa-info-circle',
    'fas fa-question-circle',
  ];

  const fetchTips = async () => {
    try {
      setLoading(true);
      setError(null);
      // Build query parameters
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.category !== 'all')
        params.append('category', filters.category);
      params.append('limit', '100'); // Get more for admin view
      const response = await adminFetch(`/api/tips?${params}`);
      if (response.ok) {
        const data = await response.json();
        let fetchedTips = data.data.tips;
        // Apply client-side filters for admin-specific filtering
        if (filters.status === 'active') {
          fetchedTips = fetchedTips.filter((tip) => tip.isActive === true);
        } else if (filters.status === 'inactive') {
          fetchedTips = fetchedTips.filter((tip) => tip.isActive === false);
        }
        setTips(fetchedTips);
        // Calculate stats
        const totalTips = fetchedTips.length;
        const activeTips = fetchedTips.filter((tip) => tip.isActive).length;
        const totalViews = fetchedTips.reduce(
          (sum, tip) => sum + (tip.views || 0),
          0
        );
        const totalLikes = fetchedTips.reduce(
          (sum, tip) => sum + (tip.likes || 0),
          0
        );
        const totalShares = fetchedTips.reduce(
          (sum, tip) => sum + (tip.shares || 0),
          0
        );
        setStats({
          total: totalTips,
          active: activeTips,
          inactive: totalTips - activeTips,
          totalViews,
          totalLikes,
          totalShares,
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch tips');
      }
    } catch (err) {
      console.error('Error fetching tips:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (tipId) => {
    console.log('handleRestore function called with ID:', tipId);

    if (!tipId) {
      console.error('No tip ID provided to restore function');
      alert('Error: No tip ID provided');
      return;
    }

    const confirmRestore = confirm(
      'Are you sure you want to restore this tip?'
    );
    console.log('User confirmation:', confirmRestore);

    if (!confirmRestore) {
      console.log('Restore cancelled by user');
      return;
    }

    try {
      console.log('Starting restore process...');

      console.log('Making PUT request to restore tip:', `/api/tips/${tipId}`);

      const response = await adminFetch(`/api/tips/${tipId}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: true }),
      });

      console.log('Restore response received:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Restore success response:', result);
        alert(result.message || 'Tip restored successfully');
        console.log('Calling fetchTips to refresh list...');
        await fetchTips();
        console.log('Tips refreshed after restore');
      } else {
        const errorData = await response.json();
        if (!errorData || Object.keys(errorData).length === 0) {
          console.error('Restore error response: Empty response from server', {
            status: response.status,
          });
        } else {
          console.error('Restore error response:', {
            status: response.status,
            data: errorData,
          });
        }
        throw new Error(
          errorData.message || `Restore failed with status ${response.status}`
        );
      }
    } catch (err) {
      console.error('Error in handleRestore:', err);
      alert(`Error restoring tip: ${err.message}`);
    }
  };

  // Create or update tip handler used by modal form
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Basic validation
      if (!formData.title || !formData.description) {
        alert('Please provide title and description');
        return;
      }

      const payload = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        details: formData.details.filter(Boolean),
        icon: formData.icon,
        tags: formData.tags
          ? formData.tags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        isActive: !!formData.isActive,
      };

      let response;
      if (modalMode === 'create') {
        response = await adminFetch('/api/tips', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } else if (modalMode === 'edit' && selectedTip) {
        response = await adminFetch(`/api/tips/${selectedTip._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      }

      if (!response) {
        throw new Error('No request made');
      }

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        console.error('API Error Response:', {
          status: response.status,
          statusText: response.statusText,
          error: err,
        });
        throw new Error(
          err.message || `Failed to save tip (${response.status})`
        );
      }

      const result = await response.json();
      alert(result.message || 'Tip saved successfully');
      setShowModal(false);
      await fetchTips();
    } catch (err) {
      console.error('Error saving tip:', err);
      alert('Error saving tip: ' + (err.message || err));
    }
  };

  const handleDelete = async (tipId) => {
    console.log('handleDelete function called with ID:', tipId);

    if (!tipId) {
      console.error('No tip ID provided to delete function');
      alert('Error: No tip ID provided');
      return;
    }

    const confirmDelete = confirm('Are you sure you want to delete this tip?');
    console.log('User confirmation:', confirmDelete);

    if (!confirmDelete) {
      console.log('Delete cancelled by user');
      return;
    }

    try {
      console.log('Starting delete process...');

      console.log('Making DELETE request to:', `/api/tips/${tipId}`);

      const response = await adminFetch(`/api/tips/${tipId}`, {
        method: 'DELETE',
      });

      console.log('DELETE response received:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Delete success response:', result);
        alert(result.message || 'Tip deleted successfully');
        console.log('Calling fetchTips to refresh list...');
        await fetchTips();
        console.log('Tips refreshed after delete');
      } else {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `Delete failed with status ${response.status}`
        );
      }
    } catch (err) {
      console.error('Error in handleDelete:', err);
      alert(`Error deleting tip: ${err.message}`);
    }
  };

  const openModal = (mode, tip = null) => {
    setModalMode(mode);
    setSelectedTip(tip);

    if (mode === 'create') {
      resetForm();
    } else if (mode === 'edit' && tip) {
      setFormData({
        title: tip.title,
        description: tip.description,
        category: tip.category,
        details: tip.details || [''],
        icon: tip.icon || 'fas fa-shield-alt',
        tags: (tip.tags || []).join(', '),
        isActive: tip.isActive !== false,
      });
    }

    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: 'online',
      details: [''],
      icon: 'fas fa-shield-alt',
      tags: '',
      isActive: true,
    });
  };

  const addDetailField = () => {
    setFormData((prev) => ({
      ...prev,
      details: [...prev.details, ''],
    }));
  };

  const removeDetailField = (index) => {
    setFormData((prev) => ({
      ...prev,
      details: prev.details.filter((_, i) => i !== index),
    }));
  };

  const updateDetailField = (index, value) => {
    setFormData((prev) => ({
      ...prev,
      details: prev.details.map((detail, i) => (i === index ? value : detail)),
    }));
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getCategoryIcon = (category) => {
    const cat = categories.find((c) => c.id === category);
    return cat ? cat.icon : 'fas fa-shield-alt';
  };

  // Get current admin role from localStorage
  let currentUser = { role: '' };
  if (typeof window !== 'undefined') {
    try {
      const auth = localStorage.getItem('adminAuth');
      if (auth) {
        currentUser = JSON.parse(auth);
      }
    } catch (e) {}
  }

  useEffect(() => {
    fetchTips();
  }, []);

  return (
    <div
      className="container-fluid bg-light min-vh-100"
      style={{ marginTop: '85px', paddingTop: '2rem', paddingBottom: '2rem' }}
    >
      <div className="container-xxl">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1 className="display-5 fw-bold text-dark">
            <i className="fas fa-shield-alt text-info me-3"></i>
            Manage Safety Tips
          </h1>
          <div className="d-flex gap-2">
            {currentUser.role !== 'superadmin' && (
              <button
                className="btn btn-primary"
                onClick={() => openModal('create')}
              >
                <i className="fas fa-plus me-2"></i>
                Add New Tip
              </button>
            )}
            <Link href="/admin" className="btn btn-outline-secondary">
              <i className="fas fa-arrow-left me-2"></i>
              Back to Dashboard
            </Link>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="row mb-4 justify-content-center">
          <div className="col-lg-3 col-md-4 col-sm-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body text-center">
                <div className="text-primary mb-2">
                  <i className="fas fa-shield-alt fa-2x"></i>
                </div>
                <h3 className="fw-bold text-dark">{stats.total}</h3>
                <p className="text-muted mb-0 small">Total Tips</p>
              </div>
            </div>
          </div>

          <div className="col-lg-3 col-md-4 col-sm-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body text-center">
                <div className="text-info mb-2">
                  <i className="fas fa-eye fa-2x"></i>
                </div>
                <h3 className="fw-bold text-dark">
                  {stats.totalViews.toLocaleString()}
                </h3>
                <p className="text-muted mb-0 small">Total Views</p>
              </div>
            </div>
          </div>

          <div className="col-lg-3 col-md-4 col-sm-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body text-center">
                <div className="text-success mb-2">
                  <i className="fas fa-share-alt fa-2x"></i>
                </div>
                <h3 className="fw-bold text-dark">
                  {stats.totalShares.toLocaleString()}
                </h3>
                <p className="text-muted mb-0 small">Total Shares</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-3">
                <div className="input-group">
                  <span className="input-group-text">
                    <i className="fas fa-search"></i>
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search tips..."
                    value={filters.search}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        search: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <div className="col-md-2">
                <select
                  className="form-select"
                  value={filters.category}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <select
                  className="form-select"
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, status: e.target.value }))
                  }
                >
                  <option value="active">Active Tips</option>
                  <option value="inactive">Deleted Tips</option>
                  <option value="all">All Tips</option>
                </select>
              </div>
              <div className="col-md-3">
                <button
                  className="btn btn-outline-secondary w-100"
                  onClick={fetchTips}
                >
                  <i className="fas fa-sync-alt me-2"></i>
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Tips List */}
        <div className="card border-0 shadow-sm">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
                <p className="text-muted mt-2">Loading tips...</p>
              </div>
            ) : error ? (
              <div className="text-center py-5">
                <div className="text-danger mb-3">
                  <i className="fas fa-exclamation-triangle fa-3x"></i>
                </div>
                <h5 className="text-danger">Error Loading Tips</h5>
                <p className="text-muted">{error}</p>
                <button className="btn btn-primary" onClick={fetchTips}>
                  <i className="fas fa-retry me-2"></i>
                  Try Again
                </button>
              </div>
            ) : tips.length === 0 ? (
              <div className="text-center py-5">
                <div className="text-muted mb-3">
                  <i className="fas fa-shield-alt fa-3x"></i>
                </div>
                <h5 className="text-muted">No Tips Found</h5>
                <p className="text-muted">
                  Try adjusting your search criteria or create a new tip
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => openModal('create')}
                >
                  <i className="fas fa-plus me-2"></i>
                  Create First Tip
                </button>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Tip</th>
                      <th>Category</th>
                      <th>Shares</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tips.map((tip) => (
                      <tr
                        key={tip._id}
                        className={!tip.isActive ? 'table-warning' : ''}
                      >
                        <td>
                          <div className="d-flex align-items-center">
                            <div
                              className="text-primary me-3"
                              style={{ fontSize: '1.5rem' }}
                            >
                              <i className={tip.icon}></i>
                            </div>
                            <div>
                              <div className="fw-bold">
                                {tip.title}
                                {!tip.isActive && (
                                  <span className="badge bg-warning text-dark ms-2">
                                    Deleted
                                  </span>
                                )}
                              </div>
                              <small className="text-muted">
                                {tip.description.length > 60
                                  ? `${tip.description.substring(0, 60)}...`
                                  : tip.description}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge bg-primary">
                            <i
                              className={`${getCategoryIcon(
                                tip.category
                              )} me-1`}
                            ></i>
                            {categories.find((c) => c.id === tip.category)
                              ?.name || tip.category}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex align-items-center">
                            <i className="fas fa-share-alt me-2 text-primary"></i>
                            <span className="fw-bold">{tip.shares || 0}</span>
                          </div>
                        </td>
                        <td>
                          <small className="text-muted">
                            {formatDate(tip.createdAt)}
                          </small>
                        </td>
                        <td>
                          <div className="btn-group btn-group-sm" role="group">
                            <button
                              className="btn btn-outline-info"
                              onClick={() => openModal('view', tip)}
                              title="View Details"
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                            {currentUser.role !== 'superadmin' && (
                              <>
                                <button
                                  className="btn btn-outline-primary"
                                  onClick={() => openModal('edit', tip)}
                                  title="Edit Tip"
                                  disabled={!tip.isActive}
                                >
                                  <i className="fas fa-edit"></i>
                                </button>
                                {tip.isActive ? (
                                  <button
                                    className="btn btn-outline-danger"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      console.log(
                                        'Delete button clicked!',
                                        tip._id
                                      );
                                      handleDelete(tip._id);
                                    }}
                                    title="Delete Tip"
                                  >
                                    <i className="fas fa-trash"></i>
                                  </button>
                                ) : (
                                  <button
                                    className="btn btn-outline-success"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleRestore(tip._id);
                                    }}
                                    title="Restore Tip"
                                  >
                                    <i className="fas fa-undo"></i>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div
            className="modal show d-block"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          >
            <div className="modal-dialog modal-lg">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">
                    <i className="fas fa-shield-alt me-2"></i>
                    {modalMode === 'create'
                      ? 'Create New Tip'
                      : modalMode === 'edit'
                      ? 'Edit Tip'
                      : 'View Tip'}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setShowModal(false)}
                  ></button>
                </div>

                {modalMode === 'view' ? (
                  <div className="modal-body">
                    <div className="row">
                      <div className="col-md-8">
                        <h4>{selectedTip?.title}</h4>
                        <p className="text-muted">{selectedTip?.description}</p>

                        <h6 className="mt-3">Key Points:</h6>
                        <ul>
                          {selectedTip?.details?.map((detail, index) => (
                            <li key={index}>{detail}</li>
                          ))}
                        </ul>

                        {selectedTip?.tags && selectedTip.tags.length > 0 && (
                          <>
                            <h6 className="mt-3">Tags:</h6>
                            <div>
                              {selectedTip.tags.map((tag, index) => (
                                <span
                                  key={index}
                                  className="badge bg-secondary me-1"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                      <div className="col-md-4">
                        <div className="card bg-light">
                          <div className="card-body">
                            <div className="text-center mb-3">
                              <div
                                className="text-primary mb-2"
                                style={{ fontSize: '3rem' }}
                              >
                                <i className={selectedTip?.icon}></i>
                              </div>
                              <span className="badge bg-primary">
                                {
                                  categories.find(
                                    (c) => c.id === selectedTip?.category
                                  )?.name
                                }
                              </span>
                            </div>
                            <hr />
                            <p className="mb-1">
                              <strong>Shares:</strong>{' '}
                              {selectedTip?.shares || 0}
                            </p>
                            <p className="mb-1">
                              <strong>Created:</strong>{' '}
                              {formatDate(selectedTip?.createdAt)}
                            </p>
                            {selectedTip?.updatedAt && (
                              <p className="mb-0">
                                <strong>Updated:</strong>{' '}
                                {formatDate(selectedTip?.updatedAt)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                      <div className="row">
                        <div className="col-md-8">
                          <div className="mb-3">
                            <label className="form-label">Title *</label>
                            <input
                              type="text"
                              className="form-control"
                              value={formData.title}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  title: e.target.value,
                                }))
                              }
                              required
                            />
                          </div>

                          <div className="mb-3">
                            <label className="form-label">Description *</label>
                            <textarea
                              className="form-control"
                              rows="3"
                              value={formData.description}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  description: e.target.value,
                                }))
                              }
                              required
                            />
                          </div>

                          <div className="mb-3">
                            <label className="form-label">Key Points *</label>
                            {formData.details.map((detail, index) => (
                              <div key={index} className="input-group mb-2">
                                <input
                                  type="text"
                                  className="form-control"
                                  placeholder={`Point ${index + 1}`}
                                  value={detail}
                                  onChange={(e) =>
                                    updateDetailField(index, e.target.value)
                                  }
                                  required={index === 0}
                                />
                                {index > 0 && (
                                  <button
                                    type="button"
                                    className="btn btn-outline-danger"
                                    onClick={() => removeDetailField(index)}
                                  >
                                    <i className="fas fa-times"></i>
                                  </button>
                                )}
                              </div>
                            ))}
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={addDetailField}
                            >
                              <i className="fas fa-plus me-1"></i>
                              Add Point
                            </button>
                          </div>

                          <div className="mb-3">
                            <label className="form-label">
                              Tags (comma-separated)
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="fraud, security, prevention"
                              value={formData.tags}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  tags: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>

                        <div className="col-md-4">
                          <div className="mb-3">
                            <label className="form-label">Category *</label>
                            <select
                              className="form-select"
                              value={formData.category}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  category: e.target.value,
                                }))
                              }
                              required
                            >
                              {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="mb-3">
                            <label className="form-label">Icon</label>
                            <select
                              className="form-select"
                              value={formData.icon}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  icon: e.target.value,
                                }))
                              }
                            >
                              {iconOptions.map((icon) => (
                                <option key={icon} value={icon}>
                                  {icon
                                    .replace('fas fa-', '')
                                    .replace(/-/g, ' ')}
                                </option>
                              ))}
                            </select>
                            <div className="text-center mt-2">
                              <i
                                className={formData.icon}
                                style={{ fontSize: '2rem', color: '#0d6efd' }}
                              ></i>
                            </div>
                          </div>

                          <div className="mb-3">
                            <div className="form-check">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                checked={formData.isActive}
                                onChange={(e) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    isActive: e.target.checked,
                                  }))
                                }
                              />
                              <label className="form-check-label">
                                Active (visible to users)
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="modal-footer">
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setShowModal(false)}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary">
                        <i className="fas fa-save me-2"></i>
                        {modalMode === 'create' ? 'Create Tip' : 'Update Tip'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Export the component wrapped with admin authentication
export default withAdminAuth(AdminTipsContent);
