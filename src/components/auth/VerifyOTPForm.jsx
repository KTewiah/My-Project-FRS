import React, { useState } from 'react';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';

export default function VerifyOTPForm({ email, onSuccess, userType = 'user' }) {
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const getEndpoint = () => {
    if (userType === 'admin') return '/api/auth/verify-otp-admin';
    if (userType === 'investigator') return '/api/auth/verify-otp-investigator';
    return '/api/auth/verify-otp';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch(getEndpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMsg('OTP verified. You can now reset your password.');
        if (onSuccess) onSuccess();
      } else {
        setMsg(data.message || 'Invalid or expired OTP.');
      }
    } catch {
      setMsg('Failed to verify OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group className="mb-3">
        <Form.Label>Enter OTP</Form.Label>
        <Form.Control
          type="text"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          required
          placeholder="Enter the 6-digit OTP"
        />
      </Form.Group>
      {msg && (
        <Alert variant={msg.includes('verified') ? 'success' : 'danger'}>
          {msg}
        </Alert>
      )}
      <Button type="submit" variant="primary" disabled={loading}>
        {loading ? <Spinner animation="border" size="sm" /> : 'Verify OTP'}
      </Button>
    </Form>
  );
}
