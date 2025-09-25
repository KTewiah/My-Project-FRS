import React, { useEffect, useState } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';

export default function AssignCasesForm({ investigator, onClose, adminToken }) {
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = async () => {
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
      const response = await fetch('/api/admin/unassigned-cases', options);
      if (!response.ok) throw new Error('Failed to fetch cases');
      const data = await response.json();
      // API returns { success, data: [...] }
      setCases(Array.isArray(data.data) ? data.data : []);
    } catch (error) {
      console.error('Error fetching cases:', error);
    }
  };

  const handleAssign = async () => {
    if (!selectedCase) return alert('Please select a case.');
    setLoading(true);
    try {
      const response = await fetch('/api/admin/unassigned-cases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': adminToken,
        },
        body: JSON.stringify({
          investigatorId: investigator._id,
          caseIds: [selectedCase],
        }),
      });
      if (!response.ok) throw new Error('Failed to assign case');
      alert('Case assigned successfully.');
      onClose();
    } catch (error) {
      console.error(error);
      alert('Failed to assign case.');
    }
    setLoading(false);
  };

  return (
    <Modal show={true} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Assign Case to {investigator.name}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {cases.length === 0 ? (
          <p className="text-muted">No unassigned cases available.</p>
        ) : (
          <Form.Select
            value={selectedCase}
            onChange={(e) => setSelectedCase(e.target.value)}
          >
            <option value="">Select a case</option>
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fraudType} — {c.status}
              </option>
            ))}
          </Form.Select>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleAssign}
          disabled={loading || !selectedCase}
        >
          {loading ? 'Assigning...' : 'Assign Case'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
