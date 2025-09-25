import React from 'react';
import { Modal, Button, Table } from 'react-bootstrap';

export default function UserListModal({
  show,
  onHide,
  users,
  handleToggleActive,
}) {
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
  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>Normal Users</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Table striped bordered hover responsive size="sm">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Status</th>
              <th>Reports</th>
              {currentUser.role !== 'superadmin' && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td
                  colSpan={currentUser.role !== 'superadmin' ? 5 : 4}
                  className="text-center text-muted"
                >
                  No users found.
                </td>
              </tr>
            ) : (
              users
                .filter((user) => user.role === 'user')
                .map((user) => (
                  <tr key={user._id}>
                    <td>
                      {user.firstName} {user.lastName}
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <span
                        className={`badge ${
                          user.isActive ? 'bg-success' : 'bg-danger'
                        }`}
                      >
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <Button
                        size="sm"
                        variant="info"
                        href={`/admin/reports?userId=${user._id}`}
                      >
                        View Reports
                      </Button>
                    </td>
                    {currentUser.role !== 'superadmin' && (
                      <td>
                        <Button
                          size="sm"
                          variant={user.isActive ? 'danger' : 'success'}
                          onClick={() =>
                            handleToggleActive(user._id, user.isActive)
                          }
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))
            )}
          </tbody>
        </Table>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
