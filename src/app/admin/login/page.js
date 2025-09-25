'use client';

import { useState } from 'react';
import { Modal } from 'react-bootstrap';
import ForgotPasswordForm from '../../../components/auth/ForgotPasswordForm';
import VerifyOTPForm from '../../../components/auth/VerifyOTPForm';
import ResetPasswordForm from '../../../components/auth/ResetPasswordForm';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAdminAuth } from '../../../contexts/AdminAuthContext';

export default function AdminLogin() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // Forgot password modal state and flow
  const [showForgot, setShowForgot] = useState(false);
  const [forgotStep, setForgotStep] = useState(0); // 0=email, 1=otp, 2=reset
  const [resetEmail, setResetEmail] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const handleForgotOpen = () => {
    setShowForgot(true);
    setForgotStep(0);
    setResetEmail('');
    setResetOtp('');
  };

  const { adminLogin } = useAdminAuth();
  const router = useRouter();

  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined, form: undefined }));
  };

  // Handle login form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    // Debug: log the form values before sending
    console.log('Admin login submit:', {
      email: formData.email,
      password: formData.password,
    });
    try {
      const result = await adminLogin(formData); // Pass the whole formData object
      if (result.success) {
        //  Use window.location for guaranteed redirect after login
        window.location.href = '/admin';
      } else {
        setErrors({ form: result.error });
      }
    } catch (error) {
      setErrors({ form: 'An error occurred during login. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container-fluid bg-light min-vh-100 admin-login-container">
      <div className="row justify-content-center align-items-center min-vh-100">
        <div className="col-md-8 col-lg-6 col-xl-4">
          <div className="card border-0 shadow-lg">
            <div className="card-header bg-danger text-white text-center py-4">
              <div className="mb-3">
                <i className="fas fa-shield-alt fa-3x"></i>
              </div>
              <h2 className="fw-bold mb-2">Admin Access</h2>
              <p className="mb-0 opacity-75">
                Login with your administrator account
              </p>
              <div>
                <i className="fas fa-info-circle me-2"></i>
                <small>
                  <strong>Administrator Login:</strong>
                  <br />
                  Use your assigned admin account credentials to access the
                  dashboard.
                </small>
              </div>
            </div>
            <form onSubmit={handleSubmit} noValidate>
              {/* Display form-level errors */}
              {errors.form && (
                <div className="alert alert-danger border-0 mb-4">
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  {errors.form}
                </div>
              )}
              {/* Email Field */}
              <div className="mb-4">
                <label htmlFor="email" className="form-label fw-semibold">
                  <i className="fas fa-envelope me-2 text-muted"></i>
                  Admin Email
                </label>
                <input
                  type="email"
                  className={`form-control form-control-lg ${
                    errors.email ? 'is-invalid' : ''
                  }`}
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter admin email"
                  autoComplete="email"
                />
                {errors.email && (
                  <div className="invalid-feedback">{errors.email}</div>
                )}
              </div>
              {/* Password Field */}
              <div className="mb-4">
                <label htmlFor="password" className="form-label fw-semibold">
                  <i className="fas fa-lock me-2 text-muted"></i>
                  Admin Password
                </label>
                <div className="input-group">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className={`form-control form-control-lg ${
                      errors.password ? 'is-invalid' : ''
                    }`}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter admin password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    <i
                      className={`fas ${
                        showPassword ? 'fa-eye-slash' : 'fa-eye'
                      }`}
                    ></i>
                  </button>
                  {errors.password && (
                    <div className="invalid-feedback">{errors.password}</div>
                  )}
                </div>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <Link href="/admin/register">Register as Admin</Link>
                <button
                  type="button"
                  className="btn btn-link p-0"
                  onClick={handleForgotOpen}
                >
                  Forgot Password?
                </button>
              </div>
              <div className="d-grid mb-3">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isLoading}
                >
                  {isLoading ? 'Logging in...' : 'Login'}
                </button>
              </div>
            </form>
            {/* Security notice */}
            <div className="text-center">
              <small className="text-muted">
                <i className="fas fa-shield-alt me-1"></i>
                This area is restricted to authorized administrators only
              </small>
            </div>
            <div className="card-footer bg-light text-center py-3">
              <Link href="/" className="btn btn-outline-secondary btn-sm">
                <i className="fas fa-arrow-left me-2"></i>
                Back to Main Site
              </Link>
            </div>
          </div>
        </div>
      </div>
      {/* Forgot Password Modal - full flow */}
      <Modal show={showForgot} onHide={() => setShowForgot(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Reset Password</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {forgotStep === 0 && (
            <ForgotPasswordForm
              userType="admin"
              onSuccess={(email) => {
                setResetEmail(email);
                setForgotStep(1);
              }}
            />
          )}

          {forgotStep === 1 && (
            <div className="text-center p-3">
              <h5>Check your email</h5>
              <p className="text-muted">
                If an account exists for <strong>{resetEmail}</strong>, a
                password reset link has been sent. Click the link in the email
                to set a new password. The link expires in 60 minutes.
              </p>
              <div className="d-flex justify-content-center gap-2">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowForgot(false);
                    setForgotStep(0);
                    setResetEmail('');
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </Modal.Body>
      </Modal>
    </div>
  );
}
