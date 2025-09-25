import React, { useState } from 'react';

export default function AddInvestigatorForm({ onSuccess }) {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
    department: '',
    specialization: '',
    region: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const options = {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      };
      if (typeof window !== 'undefined' && localStorage.getItem('adminAuth')) {
        options.headers['x-admin-auth'] = localStorage.getItem('adminAuth');
      }
      const res = await fetch('/api/admin/investigators', options);
      const result = await res.json();
      if (!res.ok)
        throw new Error(result.message || 'Failed to add investigator');
      setSuccess('Investigator added successfully!');
      setForm({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        password: '',
        department: '',
        specialization: '',
        region: '',
      });
      if (onSuccess) onSuccess(result.data);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <form
      className="card p-4 shadow-sm"
      onSubmit={handleSubmit}
      style={{ maxWidth: 500, margin: '0 auto' }}
    >
      <h5 className="mb-3">Add Investigator</h5>
      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}
      <div className="mb-2">
        <input
          name="firstName"
          value={form.firstName}
          onChange={handleChange}
          className="form-control"
          placeholder="First Name"
          required
        />
      </div>
      <div className="mb-2">
        <input
          name="lastName"
          value={form.lastName}
          onChange={handleChange}
          className="form-control"
          placeholder="Last Name"
        />
      </div>
      <div className="mb-2">
        <input
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          className="form-control"
          placeholder="Email"
          required
        />
      </div>
      <div className="mb-2">
        <input
          name="phoneNumber"
          value={form.phoneNumber}
          onChange={handleChange}
          className="form-control"
          placeholder="Phone Number"
        />
      </div>
      <div className="mb-2">
        <input
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          className="form-control"
          placeholder="Password"
          required
        />
      </div>
      <div className="mb-2">
        <input
          name="department"
          value={form.department}
          onChange={handleChange}
          className="form-control"
          placeholder="Department"
        />
      </div>
      <div className="mb-2">
        <input
          name="specialization"
          value={form.specialization}
          onChange={handleChange}
          className="form-control"
          placeholder="Specialization"
        />
      </div>
      <div className="mb-2">
        <input
          name="region"
          value={form.region}
          onChange={handleChange}
          className="form-control"
          placeholder="Region"
        />
      </div>
      <button
        type="submit"
        className="btn btn-primary w-100"
        disabled={loading}
      >
        {loading ? 'Adding...' : 'Add Investigator'}
      </button>
    </form>
  );
}
