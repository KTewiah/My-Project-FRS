import React, { useState } from 'react';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';

export default function ForgotPasswordForm({ onSuccess, userType = 'user' }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const getEndpoint = () => {
    if (userType === 'admin') return '/api/auth/forgot-password-admin';
    if (userType === 'investigator')
      return '/api/auth/forgot-password-investigator';
    return '/api/auth/forgot-password';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch(getEndpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        // Server returns a generic message; show user-friendly text
        setMsg(
          data.message ||
            'If an account exists, password reset instructions have been sent to that email.'
        );
        if (onSuccess) onSuccess(email);
      } else {
        setMsg(data.message || 'Failed to send reset instructions.');
      }
    } catch {
      setMsg('Failed to send reset instructions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group className="mb-3">
        <Form.Label>Email address</Form.Label>
        <Form.Control
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="Enter your email"
        />
      </Form.Group>
      {msg && (
        <Alert
          variant={msg.toLowerCase().includes('sent') ? 'success' : 'danger'}
        >
          {msg}
        </Alert>
      )}
      <Button type="submit" variant="primary" disabled={loading}>
        {loading ? <Spinner animation="border" size="sm" /> : 'Send reset link'}
      </Button>
    </Form>
  );
}
