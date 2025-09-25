'use client';
import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  Card,
  Table,
  Badge,
  Spinner,
  Alert,
  Row,
  Col,
  Button,
  Dropdown,
  DropdownButton,
} from 'react-bootstrap';

export default function InvestigatorDetailsPage({ params }) {
  const router = useRouter();
  const { userId } = React.use(params);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [details, setDetails] = useState(null);
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [selectedCase, setSelectedCase] = useState(null);
  const CaseDetailsModal = dynamic(
    () => import('../../../../components/CaseDetailsModal'),
    { ssr: false }
  );

  useEffect(() => {
    if (!userId) return;
    const adminToken =
      typeof window !== 'undefined' ? localStorage.getItem('adminAuth') : '';
    fetch(`/api/admin/investigator-details/${userId}`, {
      method: 'GET',
      headers: { 'x-admin-auth': adminToken },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setDetails(data.data);
          setError('');
        } else {
          setError(data.message || 'Failed to fetch details');
        }
        setLoading(false);
      })
      .catch((err) => {
        setError('Error fetching details');
        setLoading(false);
      });
  }, [userId]);

  const handleStatusUpdate = async (caseId, newStatus) => {
    try {
      const adminToken =
        typeof window !== 'undefined' ? localStorage.getItem('adminAuth') : '';
      const response = await fetch(`/api/admin/update-case-status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ caseId, status: newStatus }),
      });
      if (!response.ok) throw new Error('Failed to update status');
      // Optionally reload details
      window.location.reload();
    } catch (err) {
      alert('Error updating status: ' + err.message);
    }
  };

  function formatDate(dateStr) {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString();
    } catch {
      return dateStr;
    }
  }

  if (loading)
    return (
      <div className="text-center my-5">
        <Spinner animation="border" />
      </div>
    );
  if (error)
    return (
      <Alert variant="danger" className="my-5 text-center">
        {error}
      </Alert>
    );
  if (!details) return null;

  const { personal, assignedCases, investigationNotes, progress } = details;

  return (
    <div
      className="container py-4"
      style={{ marginTop: '5rem', paddingTop: '2rem' }}
    >
      <Button
        variant="outline-secondary"
        className="mb-3"
        onClick={() => router.back()}
      >
        <i className="fas fa-arrow-left me-2"></i> Back
      </Button>

      <Card className="mb-4 shadow-sm">
        <Card.Body>
          <Row>
            <Col md={8}>
              <h3 className="fw-bold mb-2">
                {personal.firstName} {personal.lastName}
              </h3>
              <div className="mb-2">
                <Badge bg={personal.isActive ? 'success' : 'secondary'}>
                  {personal.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <div className="mb-2">
                <strong>Email:</strong> {personal.email}
              </div>
              <div className="mb-2">
                <strong>Phone:</strong> {personal.phoneNumber || 'N/A'}
              </div>
              <div className="mb-2">
                <strong>Department:</strong> {personal.department}
              </div>
              <div className="mb-2">
                <strong>Joined:</strong> {formatDate(personal.joinDate)}
              </div>
              <div className="mb-2">
                <strong>Last Login:</strong>{' '}
                {personal.lastLogin ? formatDate(personal.lastLogin) : 'Never'}
              </div>
            </Col>
            <Col
              md={4}
              className="d-flex align-items-center justify-content-center"
            >
              <div>
                <h5 className="fw-semibold mb-3">Progress</h5>
                <div>
                  <strong>Cases:</strong> {progress.caseStats.total}
                </div>
                <div>
                  <strong>Completed:</strong> {progress.caseStats.resolved}
                </div>
                <div>
                  <strong>Success Rate:</strong> {progress.successRate}%
                </div>
                <div>
                  <strong>Total Amount Handled:</strong> GH₵{' '}
                  {progress.totalAmountHandled}
                </div>
                <div>
                  <strong>Avg. Resolution Time:</strong>{' '}
                  {progress.averageResolutionTime}
                </div>
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Row>
        <Col md={12}>
          <Card className="mb-4 shadow-sm">
            <Card.Header className="fw-bold">Assigned Cases</Card.Header>
            <Card.Body>
              {assignedCases.length === 0 ? (
                <div className="text-muted">No cases assigned.</div>
              ) : (
                <Table striped bordered hover responsive size="sm">
                  <thead>
                    <tr>
                      <th>Case ID</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Amount</th>
                      <th>Date Assigned</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignedCases.map((c) => (
                      <tr key={c.id}>
                        <td>{c.id}</td>
                        <td>{c.fraudType}</td>
                        <td>
                          <Badge
                            bg={
                              c.status === 'resolved'
                                ? 'success'
                                : c.status === 'under_review'
                                ? 'info'
                                : c.status === 'assigned'
                                ? 'warning'
                                : 'secondary'
                            }
                          >
                            {c.status}
                          </Badge>
                          {/* Progress marker */}
                          {c.status === 'resolved' && (
                            <span className="ms-2 text-success">
                              <i
                                className="fas fa-check-circle"
                                title="Completed"
                              ></i>
                            </span>
                          )}
                          {c.status === 'under_review' && (
                            <span className="ms-2 text-info">
                              <i
                                className="fas fa-search"
                                title="Under Review"
                              ></i>
                            </span>
                          )}
                          {c.status === 'assigned' && (
                            <span className="ms-2 text-warning">
                              <i
                                className="fas fa-hourglass-half"
                                title="Investigation"
                              ></i>
                            </span>
                          )}
                        </td>
                        <td>{c.priority}</td>
                        <td>GH₵ {c.amountLost}</td>
                        <td>{formatDate(c.dateAssigned)}</td>
                        <td>
                          <DropdownButton
                            id={`dropdown-action-${c.id}`}
                            title="Action"
                            variant="outline-primary"
                            size="sm"
                          >
                            <Dropdown.Item
                              onClick={() =>
                                handleStatusUpdate(c.id, 'resolved')
                              }
                              disabled={c.status === 'resolved'}
                            >
                              Mark as Completed
                            </Dropdown.Item>
                            <Dropdown.Item
                              onClick={() =>
                                handleStatusUpdate(c.id, 'assigned')
                              }
                              disabled={c.status === 'assigned'}
                            >
                              Reopen Case
                            </Dropdown.Item>
                          </DropdownButton>
                        </td>
                      </tr>
                    ))}
                    {showCaseModal && selectedCase && (
                      <CaseDetailsModal
                        show={showCaseModal}
                        onHide={() => setShowCaseModal(false)}
                        caseData={selectedCase}
                      />
                    )}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="mb-4 shadow-sm">
        <Card.Header className="fw-bold">Completed Cases</Card.Header>
        <Card.Body>
          <Table striped bordered hover responsive size="sm">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Date Completed</th>
              </tr>
            </thead>
            <tbody>
              {assignedCases.filter((c) =>
                ['resolved', 'completed', 'closed'].includes(c.status)
              ).length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-muted text-center">
                    No completed cases.
                  </td>
                </tr>
              ) : (
                assignedCases
                  .filter((c) =>
                    ['resolved', 'completed', 'closed'].includes(c.status)
                  )
                  .map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{c.fraudType}</td>
                      <td>GH₵ {c.amountLost}</td>
                      <td>{formatDate(c.lastUpdate)}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </div>
  );
}
