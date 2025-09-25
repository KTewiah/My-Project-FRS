import React, { useState } from 'react';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';

export default function ResetPasswordForm({
  email,
  token,
  onSuccess,
  userType = 'user',
}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const getEndpoint = () => {
    if (userType === 'admin') return '/api/auth/reset-password-admin';
    if (userType === 'investigator')
      return '/api/auth/reset-password-investigator';
    return '/api/auth/reset-password';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setMsg('Passwords do not match.');
      return;
    }
    setLoading(true);
    setMsg('');
    try {
      const res = await fetch(getEndpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, newPassword: password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMsg('Password reset successful. You can now log in.');
        if (onSuccess) onSuccess();
      } else {
        setMsg(data.message || 'Failed to reset password.');
      }
    } catch {
      setMsg('Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group className="mb-3">
        <Form.Label>New Password</Form.Label>
        <Form.Control
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          placeholder="Enter new password"
        />
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label>Confirm Password</Form.Label>
        <Form.Control
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          minLength={8}
          placeholder="Confirm new password"
        />
      </Form.Group>
      {msg && (
        <Alert variant={msg.includes('successful') ? 'success' : 'danger'}>
          {msg}
        </Alert>
      )}
      <Button type="submit" variant="primary" disabled={loading}>
        {loading ? <Spinner animation="border" size="sm" /> : 'Reset Password'}
      </Button>
    </Form>
  );
}
