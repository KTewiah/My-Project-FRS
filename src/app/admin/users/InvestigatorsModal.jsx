import React, { useEffect, useState } from 'react';
import { Modal, Button, Table, Form } from 'react-bootstrap';

import AssignCasesForm from './AssignCasesForm';
import AddInvestigatorForm from '../investigators/AddInvestigatorForm';

export default function InvestigatorsModal({
  showModal,
  onClose,
  refreshUsers,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [investigators, setInvestigators] = useState([]);
  const [selectedInvestigator, setSelectedInvestigator] = useState(null);
  const [showAssignCase, setShowAssignCase] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  // Handle investigator password reset
  // Handle investigator activation
  const handleActivate = async (id) => {
    if (!window.confirm('Activate this investigator?')) return;
    try {
      const adminToken =
        typeof window !== 'undefined' ? localStorage.getItem('adminAuth') : '';
      const response = await fetch(`/api/admin/investigators/${id}/activate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': adminToken,
        },
      });
      if (!response.ok) throw new Error('Failed to activate investigator');
      fetchInvestigators();
      if (refreshUsers) refreshUsers();
    } catch (error) {
      console.error(error);
      alert('Failed to activate investigator.');
    }
  };
  const handleResetPassword = async (investigatorId) => {
    if (!investigatorId) return alert('Invalid investigator ID');
    const adminToken =
      typeof window !== 'undefined' ? localStorage.getItem('adminAuth') : '';
    try {
      const response = await fetch(
        `/api/admin/reset-password/${investigatorId}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-auth': adminToken,
          },
        }
      );
      const result = await response.json();
      if (response.ok && result.success) {
        alert(
          `Temporary password for ${result.data.userName} (${result.data.userEmail}):\n${result.data.temporaryPassword}`
        );
      } else {
        alert(result.message || 'Failed to reset password');
      }
    } catch (error) {
      console.error(error);
      alert('Error resetting password');
    }
  };

  useEffect(() => {
    if (showModal) {
      fetchInvestigators();
    }
  }, [showModal]);

  const fetchInvestigators = async () => {
    setLoading(true);
    try {
      // Prepare fetch options with credentials, x-admin-auth header, and cache: 'no-store'
      const options = {
        method: 'GET',
        credentials: 'include',
        headers: {},
        cache: 'no-store',
      };
      if (typeof window !== 'undefined' && localStorage.getItem('adminAuth')) {
        options.headers['x-admin-auth'] = localStorage.getItem('adminAuth');
      }
      const response = await fetch('/api/admin/investigators', options);
      if (!response.ok) throw new Error('Failed to fetch investigators');
      const result = await response.json();
      if (
        result.success &&
        result.data &&
        Array.isArray(result.data.investigators)
      ) {
        setInvestigators(result.data.investigators);
      } else {
        setInvestigators([]);
      }
    } catch (error) {
      console.error('Error fetching investigators:', error);
    }
    setLoading(false);
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm('Deactivate this investigator?')) return;
    try {
      const adminToken =
        typeof window !== 'undefined' ? localStorage.getItem('adminAuth') : '';
      const response = await fetch(
        `/api/admin/investigators/${id}/deactivate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-auth': adminToken,
          },
        }
      );
      if (!response.ok) throw new Error('Failed to deactivate investigator');
      fetchInvestigators();
      if (refreshUsers) refreshUsers();
    } catch (error) {
      console.error(error);
      alert('Failed to deactivate investigator.');
    }
  };

  const filteredInvestigators = investigators.filter((inv) =>
    `${inv.firstName || ''} ${inv.lastName || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <>
      <Modal show={showModal} onHide={onClose} size="lg" centered>
        <Modal.Header closeButton className="bg-light">
          <Modal.Title className="fw-bold">
            <i className="fas fa-user-shield me-2 text-warning"></i>
            Manage Investigators
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="mb-3 d-flex justify-content-between align-items-center">
            <Form.Control
              type="text"
              placeholder="Search investigators..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ maxWidth: 300 }}
            />
            <Button variant="success" onClick={() => setShowAddForm(true)}>
              <i className="fas fa-plus me-1"></i> Add Investigator
            </Button>
          </div>
          <div className="mb-3">
            <Form.Control
              type="text"
              placeholder="Search investigators..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {showAddForm ? (
            <div className="mb-4">
              {/* AddInvestigatorForm will be imported below */}
              <AddInvestigatorForm
                onSuccess={() => {
                  setShowAddForm(false);
                  fetchInvestigators();
                }}
                onCancel={() => setShowAddForm(false)}
              />
            </div>
          ) : loading ? (
            <p className="text-center text-muted">Loading...</p>
          ) : filteredInvestigators.length === 0 ? (
            <p className="text-center text-muted">No investigators found.</p>
          ) : (
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvestigators.map((inv) => (
                  <tr key={inv._id}>
                    <td>
                      <a
                        href={`/admin/investigators/${inv._id}`}
                        className="fw-semibold text-primary text-decoration-underline"
                      >
                        {`${inv.firstName || ''} ${inv.lastName || ''}`.trim()}
                      </a>
                    </td>
                    <td>{inv.email}</td>
                    <td>
                      <span
                        className={`badge bg-${
                          inv.isActive ? 'success' : 'secondary'
                        }`}
                      >
                        {inv.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      {/* Get current admin role from localStorage */}
                      {(() => {
                        let currentUser = { role: '' };
                        if (typeof window !== 'undefined') {
                          try {
                            const auth = localStorage.getItem('adminAuth');
                            if (auth) {
                              currentUser = JSON.parse(auth);
                            }
                          } catch (e) {}
                        }
                        // Support both .role and .user.role
                        const role = currentUser.user
                          ? currentUser.user.role
                          : currentUser.role;
                        return role !== 'superadmin' ? (
                          <Button
                            variant="outline-primary"
                            size="sm"
                            className="me-2"
                            onClick={() => {
                              setSelectedInvestigator(inv);
                              setShowAssignCase(true);
                            }}
                          >
                            Assign Case
                          </Button>
                        ) : null;
                      })()}
                      <Button
                        variant="outline-warning"
                        size="sm"
                        className="me-2"
                        onClick={() => handleResetPassword(inv._id)}
                      >
                        Reset Password
                      </Button>
                      {inv.isActive ? (
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDeactivate(inv._id)}
                        >
                          Deactivate
                        </Button>
                      ) : (
                        <Button
                          variant="outline-success"
                          size="sm"
                          onClick={() => handleActivate(inv._id)}
                        >
                          Activate
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Assign Case Modal */}
      {showAssignCase && selectedInvestigator && (
        <AssignCasesForm
          investigator={selectedInvestigator}
          adminToken={
            typeof window !== 'undefined'
              ? localStorage.getItem('adminAuth')
              : ''
          }
          onClose={() => {
            setShowAssignCase(false);
            setSelectedInvestigator(null);
          }}
        />
      )}
    </>
  );
}
