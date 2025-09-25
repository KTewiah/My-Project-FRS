'use client';

import { useState, useEffect } from 'react';
import { Modal } from 'react-bootstrap';
import ForgotPasswordForm from '../../components/auth/ForgotPasswordForm';
import VerifyOTPForm from '../../components/auth/VerifyOTPForm';
import ResetPasswordForm from '../../components/auth/ResetPasswordForm';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUserAuth } from '../../contexts/UserAuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { setUserData, isAuthenticated, isAdmin, isSuperAdmin } = useUserAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  // Email validation regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // Password policy validation
  const validatePassword = (password) => {
    const errors = [];
    if (!password) {
      errors.push('Password is required');
    } else {
      if (password.length < 8) {
        errors.push('Password must be at least 8 characters long');
      }
      if (!/(?=.*[a-z])/.test(password)) {
        errors.push('Password must contain at least one lowercase letter');
      }
      if (!/(?=.*[A-Z])/.test(password)) {
        errors.push('Password must contain at least one uppercase letter');
      }
      if (!/(?=.*\d)/.test(password)) {
        errors.push('Password must contain at least one number');
      }
      if (!/(?=.*[@$!%*?&])/.test(password)) {
        errors.push(
          'Password must contain at least one special character (@$!%*?&)'
        );
      }
    }
    return errors;
  };

  // Input validation
  const validateForm = () => {
    const newErrors = {};

    // Email validation
    console.log('validateForm - email:', formData.email);
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    const passwordErrors = validatePassword(formData.password);
    if (passwordErrors.length > 0) {
      newErrors.password = passwordErrors.join('. ');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      };
      if (name === 'email') {
        console.log('handleInputChange - email:', updated.email);
      }
      return updated;
    });

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent default form submission

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.toLowerCase().trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Use the auth context to handle login
        setUserData(data.user, data.token);

        // Store remember me preference
        if (formData.rememberMe) {
          localStorage.setItem('rememberLogin', 'true');
        }

        // Success feedback
        alert('Login successful! Welcome back.');

        // Redirect based on user role
        const userRole = data.user.role;
        const returnTo = new URLSearchParams(window.location.search).get(
          'returnTo'
        );

        if (returnTo) {
          router.push(returnTo);
        } else if (userRole === 'admin' || userRole === 'superadmin') {
          router.push('/admin'); // Redirect admin users to admin dashboard
        } else if (userRole === 'investigator') {
          router.push('/investigator'); // Redirect investigators to investigator dashboard
        } else {
          router.push('/report'); // Redirect regular users to report form
        }
      } else {
        setErrors({
          submit: data.message || 'Login failed. Please try again.',
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      setErrors({
        submit: 'Network error. Please check your connection and try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container-fluid bg-light min-vh-100 px-4 py-5 login-container">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-10">
            <div className="row shadow-lg bg-white rounded-3 overflow-hidden mx-2">
              {/* Left Side - Login Form */}
              <div className="col-lg-6 p-5 login-form-section">
                <h2 className="mb-4 text-dark">Welcome Back</h2>
                <p className="text-muted mb-5">Please login to your account</p>

                {/* Display submission errors */}
                {errors.submit && (
                  <div className="alert alert-danger" role="alert">
                    <i className="fas fa-exclamation-circle me-2"></i>
                    {errors.submit}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  {/* Email */}
                  <div className="mb-4">
                    <label className="form-label">E-mail</label>
                    <input
                      type="email"
                      name="email"
                      className={`form-control py-3 ${
                        errors.email ? 'is-invalid' : ''
                      }`}
                      placeholder="Enter your email address"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      autoComplete="email"
                    />
                    {errors.email && (
                      <div className="invalid-feedback">{errors.email}</div>
                    )}
                  </div>

                  {/* Password */}
                  <div className="mb-4">
                    <label className="form-label">Password</label>
                    <div className="position-relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        className={`form-control py-3 pe-5 ${
                          errors.password ? 'is-invalid' : ''
                        }`}
                        placeholder="Enter your password"
                        value={formData.password}
                        onChange={handleInputChange}
                        required
                        autoComplete="current-password"
                        minLength="8"
                      />
                      <button
                        type="button"
                        className="btn btn-link position-absolute end-0 top-50 translate-middle-y pe-3"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          border: 'none',
                          background: 'none',
                          color: '#6c757d',
                        }}
                      >
                        <i
                          className={`fas ${
                            showPassword ? 'fa-eye-slash' : 'fa-eye'
                          }`}
                        ></i>
                      </button>
                    </div>
                    {errors.password && (
                      <div className="invalid-feedback d-block">
                        {errors.password}
                      </div>
                    )}
                    <small className="text-muted">
                      Password must be at least 8 characters with uppercase,
                      lowercase, number, and special character.
                    </small>
                  </div>

                  {/* Remember Me and Forgot Password */}
                  <div className="mb-4 d-flex justify-content-between align-items-center">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        name="rememberMe"
                        id="rememberMe"
                        checked={formData.rememberMe}
                        onChange={handleInputChange}
                      />
                      <label className="form-check-label" htmlFor="rememberMe">
                        Remember me
                      </label>
                    </div>
                    <button
                      type="button"
                      className="btn btn-link p-0 text-danger small"
                      onClick={handleForgotOpen}
                    >
                      Forgot password?
                    </button>
                  </div>
                  {/* Forgot Password Modal - full flow */}
                  <Modal
                    show={showForgot}
                    onHide={() => setShowForgot(false)}
                    centered
                  >
                    <Modal.Header closeButton>
                      <Modal.Title>Reset Password</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                      {forgotStep === 0 && (
                        <ForgotPasswordForm
                          onSuccess={(email) => {
                            setResetEmail(email);
                            setForgotStep(1);
                          }}
                        />
                      )}

                      {/* After sending the reset link, show a simple check-email message (tokenized link flow) */}
                      {forgotStep === 1 && (
                        <div className="text-center p-3">
                          <h5>Check your email</h5>
                          <p className="text-muted">
                            If an account exists for{' '}
                            <strong>{resetEmail}</strong>, a password reset link
                            has been sent. Click the link in the email to set a
                            new password. The link expires in 60 minutes.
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

                  <button
                    type="submit"
                    className="btn btn-success w-100 py-3"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        Logging in...
                      </>
                    ) : (
                      'LOG IN'
                    )}
                  </button>
                </form>
              </div>

              {/* Right Side - New Here */}
              <div className="col-lg-6 p-5 bg-white border-start login-info-section">
                <h2 className="text-dark mb-4">New Here?</h2>
                <p className="mb-4 text-muted">
                  By creating an account you will be able to:
                </p>
                <ul className="list-unstyled text-muted mb-4">
                  <li className="mb-2">📝 Report fraud incidents</li>
                  <li className="mb-2">🔒 Secure your identity</li>
                  <li className="mb-2">📊 View fraud statistics</li>
                  <li className="mb-2">💬 Receive updates and safety tips</li>
                </ul>
                <Link
                  href="/register"
                  className="btn btn-outline-success w-100 mt-4 py-3"
                >
                  SIGN UP
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
