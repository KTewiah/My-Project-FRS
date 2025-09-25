'use client';
import React, { useState, useEffect, useRef } from 'react';
import { Table, Dropdown, DropdownButton, Button } from 'react-bootstrap';
import AdminUsersContent from './AdminUsersContent';
import InvestigatorsModal from './InvestigatorsModal';
import UserListModal from './UserListModal';
import AddAdminModal from './AddAdminModal';

export default function AdminUsersPage() {
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const fetchStatsRef = useRef();
  const [showInvestigatorsModal, setShowInvestigatorsModal] = useState(false);
  const [showUserListModal, setShowUserListModal] = useState(false);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const options = {
        method: 'GET',
        credentials: 'include',
        headers: {},
      };
      if (typeof window !== 'undefined' && localStorage.getItem('adminAuth')) {
        options.headers['x-admin-auth'] = localStorage.getItem('adminAuth');
      }
      const response = await fetch('/api/admin/users?page=1&limit=50', options);
      if (!response.ok) throw new Error('Failed to fetch users');
      const result = await response.json();
      setUsers(result.data?.users || []);
    } catch (error) {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenInvestigators = () => setShowInvestigatorsModal(true);
  const handleCloseInvestigators = () => setShowInvestigatorsModal(false);

  const handleView = (userId) => {
    window.location.href = `/admin/investigators/${userId}`;
  };

  const handleToggleActive = async (userId, isActive) => {
    try {
      const action = isActive ? 'deactivate' : 'activate';
      const options = {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userIds: [userId], action }),
      };
      if (typeof window !== 'undefined' && localStorage.getItem('adminAuth')) {
        options.headers['x-admin-auth'] = localStorage.getItem('adminAuth');
      }
      const response = await fetch('/api/admin/users', options);
      if (!response.ok) throw new Error('Failed to update user status');
      // Refresh user list and stats
      await fetchUsers();
      if (fetchStatsRef.current) await fetchStatsRef.current();
    } catch (error) {
      alert('Failed to update user status');
    }
  };

  // Get current admin role from localStorage using state
  const [currentUser, setCurrentUser] = useState({ role: '' });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const auth = localStorage.getItem('adminAuth');
        if (auth) {
          setCurrentUser(JSON.parse(auth));
        }
      } catch (e) {}
    }
  }, []);

  return (
    <div className="container-fluid py-4">
      <h2 className="fw-bold mb-4">
        <i className="fas fa-users-cog text-primary me-2"></i>
        Manage Users
      </h2>
      {/* Overview Cards */}
      <AdminUsersContent
        onOpenInvestigators={handleOpenInvestigators}
        onOpenUserList={() => setShowUserListModal(true)}
        users={users}
        handleToggleActive={handleToggleActive}
        fetchStatsRef={fetchStatsRef}
      />
      {/* Users Table */}
      <div className="card mt-4">
        <div className="card-header bg-white d-flex justify-content-between align-items-center fw-bold">
          <span>User List</span>
          {currentUser.user && currentUser.user.role === 'superadmin' && (
            <Button
              variant="primary"
              onClick={() => setShowAddAdminModal(true)}
            >
              <i className="fas fa-user-plus me-1"></i> Add Admin
            </Button>
          )}
        </div>
        <div className="card-body p-0">
          {/* Add Admin Modal */}
          {showAddAdminModal && (
            <AddAdminModal
              show={showAddAdminModal}
              onHide={() => setShowAddAdminModal(false)}
              onSuccess={() => {
                setShowAddAdminModal(false);
                fetchUsers();
                if (fetchStatsRef.current) fetchStatsRef.current();
              }}
            />
          )}
          {loading ? (
            <div className="text-center py-5">Loading...</div>
          ) : (
            <Table striped bordered hover responsive size="sm" className="mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  {currentUser.user &&
                    currentUser.user.role === 'superadmin' && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td
                      colSpan={
                        currentUser.user &&
                        currentUser.user.role === 'superadmin'
                          ? 5
                          : 4
                      }
                      className="text-center text-muted"
                    >
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => {
                    return (
                      <tr key={user._id}>
                        <td>
                          {user.firstName} {user.lastName}
                        </td>
                        <td>{user.email}</td>
                        <td>{user.role}</td>
                        <td>
                          <span
                            className={`badge ${
                              user.isActive ? 'bg-success' : 'bg-danger'
                            }`}
                          >
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        {currentUser.user &&
                          currentUser.user.role === 'superadmin' && (
                            <td>
                              {user.role === 'admin' ? (
                                <Button
                                  size="sm"
                                  variant={user.isActive ? 'danger' : 'success'}
                                  onClick={() =>
                                    handleToggleActive(user._id, user.isActive)
                                  }
                                >
                                  {user.isActive ? 'Deactivate' : 'Activate'}
                                </Button>
                              ) : null}
                            </td>
                          )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          )}
        </div>
      </div>
      <UserListModal
        show={showUserListModal}
        onHide={() => setShowUserListModal(false)}
        users={users}
        setUsers={setUsers}
        handleToggleActive={handleToggleActive}
      />
      {/* Investigators Modal */}
      <InvestigatorsModal
        showModal={showInvestigatorsModal}
        onClose={handleCloseInvestigators}
        refreshUsers={async () => {
          await fetchUsers();
          if (fetchStatsRef.current) await fetchStatsRef.current();
        }}
      />
      {/* removed debug output */}
    </div>
  );
}
