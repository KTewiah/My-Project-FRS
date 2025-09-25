import React, { useState } from 'react';
import { Modal, Button, Table, Badge } from 'react-bootstrap';

export default function CaseDetailsModal({ show, onHide, caseData }) {
  if (!caseData) return null;
  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Case Progress & Notes</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <h5>Case ID: {caseData.id}</h5>
        <div>
          <strong>Type:</strong> {caseData.fraudType}
        </div>
        <div>
          <strong>Status:</strong>{' '}
          <Badge bg={caseData.status === 'resolved' ? 'success' : 'warning'}>
            {caseData.status}
          </Badge>
        </div>
        <div>
          <strong>Priority:</strong> {caseData.priority}
        </div>
        <div>
          <strong>Amount:</strong> GH₵ {caseData.amountLost}
        </div>
        <div>
          <strong>Date Assigned:</strong>{' '}
          {new Date(caseData.dateAssigned).toLocaleDateString()}
        </div>
        <hr />
        <h6>Investigation Notes</h6>
        {caseData.investigationNotes &&
        caseData.investigationNotes.length > 0 ? (
          <ul className="list-group list-group-flush">
            {caseData.investigationNotes.map((note) => (
              <li
                key={note.id || note._id || Math.random()}
                className="list-group-item"
              >
                <div className="fw-semibold">
                  {note.type || note.action || 'Note'}
                </div>
                <div>
                  {note.content ||
                    note.note ||
                    note.details?.note ||
                    note.details?.message ||
                    'No content'}
                </div>
                <div className="text-muted small">
                  {note.timestamp
                    ? new Date(note.timestamp).toLocaleString()
                    : 'Unknown date'}{' '}
                  by{' '}
                  {note.createdBy ||
                    note.details?.adminName ||
                    note.addedBy ||
                    'Unknown'}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-muted">No notes for this case.</div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
