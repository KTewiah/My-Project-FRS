'use client';

import { useState, useEffect } from 'react';
import { Modal } from 'react-bootstrap';
import ForgotPasswordForm from '../../../components/auth/ForgotPasswordForm';
import VerifyOTPForm from '../../../components/auth/VerifyOTPForm';
import ResetPasswordForm from '../../../components/auth/ResetPasswordForm';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useUserAuth } from '../../../contexts/UserAuthContext';

export default function InvestigatorLoginPage() {
  const router = useRouter();
  const { setUserData, isAuthenticated } = useUserAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginMessage, setLoginMessage] = useState('');
  const [passwordChangeRequired, setPasswordChangeRequired] = useState(false);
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

  // Redirect if already authenticated as investigator
  useEffect(() => {
    if (isAuthenticated) {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      if (userData.role === 'investigator') {
        router.push('/investigator');
      } else {
        // If user is logged in but not an investigator, show error
        setLoginMessage('Access denied. Investigator credentials required.');
      }
    }
  }, [isAuthenticated, router]);

  const validateForm = () => {
    const newErrors = {};

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Clear specific field error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setLoginMessage('');

    try {
      const response = await fetch('/api/auth/login-investigator', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.toLowerCase().trim(),
          password: formData.password,
          rememberMe: formData.rememberMe,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Check if user is specifically an investigator
        if (!data.investigator || data.investigator.role !== 'investigator') {
          setLoginMessage(
            'Access denied. Only investigators can access this portal.'
          );
          return;
        }

        // Check if password change is required
        if (
          data.investigator.passwordChangeRequired ||
          data.investigator.temporaryPassword
        ) {
          setPasswordChangeRequired(true);
          setLoginMessage(
            'Password change required. Please set a new password to continue.'
          );
          // Ensure _id is present for password change
          const tempInvestigator = {
            ...data.investigator,
            _id:
              data.investigator._id ||
              data.investigator.investigatorId ||
              data.investigator.id,
          };
          sessionStorage.setItem(
            'tempInvestigatorData',
            JSON.stringify({
              ...data,
              investigator: tempInvestigator,
            })
          );
          return;
        }

        // Successful login - store user data
        setUserData(data.investigator, data.token);

        setLoginMessage(
          'Login successful! Redirecting to investigator dashboard...'
        );

        // Redirect to investigator dashboard
        setTimeout(() => {
          router.push('/investigator');
        }, 1500);
      } else {
        setLoginMessage(
          data.message || 'Login failed. Please check your credentials.'
        );

        if (data.errors) {
          setErrors(data.errors);
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      setLoginMessage('Connection error. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordChange = async (newPassword) => {
    try {
      const tempData = JSON.parse(
        sessionStorage.getItem('tempInvestigatorData')
      );
      const investigatorId = tempData?.user?.userId || tempData?.user?._id;
      console.log('DEBUG: tempData:', tempData);
      console.log('DEBUG: investigatorId:', investigatorId);
      console.log('DEBUG: newPassword:', newPassword);
      if (!investigatorId || !newPassword) {
        setLoginMessage('Missing investigator ID or new password.');
        return;
      }
      if (newPassword.length < 8) {
        setLoginMessage('New password must be at least 8 characters long.');
        return;
      }
      const response = await fetch('/api/investigators/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tempData.token}`,
        },
        body: JSON.stringify({
          investigatorId,
          newPassword,
        }),
      });
      let data;
      try {
        data = await response.json();
      } catch (e) {
        setLoginMessage('Server error: Invalid response format.');
        return;
      }
      if (response.ok && data.success) {
        sessionStorage.removeItem('tempInvestigatorData');
        setUserData(tempData.user, tempData.token);
        setLoginMessage('Password updated successfully! Redirecting...');
        setTimeout(() => {
          router.push('/investigator');
        }, 1500);
      } else {
        setLoginMessage(
          data.error ||
            data.message ||
            'Password change failed. Please try again.'
        );
      }
    } catch (error) {
      console.error('Password change error:', error);
      setLoginMessage('Connection error. Please try again later.');
    }
  };

  // Password Change Component
  const PasswordChangeForm = () => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [passwordErrors, setPasswordErrors] = useState({});

    const validateNewPassword = (password) => {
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

    const handlePasswordSubmit = (e) => {
      e.preventDefault();

      const passwordValidationErrors = validateNewPassword(newPassword);
      if (passwordValidationErrors.length > 0) {
        setPasswordErrors({ password: passwordValidationErrors });
        return;
      }

      if (newPassword !== confirmPassword) {
        setPasswordErrors({ confirm: ['Passwords do not match'] });
        return;
      }

      handlePasswordChange(newPassword);
    };

    return (
      <form onSubmit={handlePasswordSubmit} className="needs-validation">
        <div className="alert alert-warning">
          <i className="fas fa-exclamation-triangle me-2"></i>
          <strong>Password Change Required:</strong> You must set a new password
          before accessing your investigator account.
        </div>

        <div className="mb-3">
          <label htmlFor="newPassword" className="form-label">
            <i className="fas fa-lock me-2"></i>New Password
          </label>
          <input
            type="password"
            className={`form-control ${
              passwordErrors.password ? 'is-invalid' : ''
            }`}
            id="newPassword"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
            required
          />
          {passwordErrors.password && (
            <div className="invalid-feedback">
              <ul className="mb-0">
                {passwordErrors.password.map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="confirmPassword" className="form-label">
            <i className="fas fa-lock me-2"></i>Confirm New Password
          </label>
          <input
            type="password"
            className={`form-control ${
              passwordErrors.confirm ? 'is-invalid' : ''
            }`}
            id="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            required
          />
          {passwordErrors.confirm && (
            <div className="invalid-feedback">
              {passwordErrors.confirm.map((error, index) => (
                <div key={index}>{error}</div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary w-100"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                role="status"
                aria-hidden="true"
              ></span>
              Updating Password...
            </>
          ) : (
            <>
              <i className="fas fa-check me-2"></i>Update Password
            </>
          )}
        </button>
      </form>
    );
  };

  return (
    <div className="min-vh-100 d-flex align-items-center bg-light">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="card shadow-lg border-0">
              <div className="card-header bg-primary text-white text-center py-4">
                <div className="mb-3">
                  <i className="fas fa-user-shield fa-3x"></i>
                </div>
                <h3 className="mb-0">Investigator Portal</h3>
                <p className="mb-0 opacity-75">
                  Secure Access for Investigators
                </p>
              </div>

              <div className="card-body p-5">
                {/* Login Message */}
                {loginMessage && (
                  <div
                    className={`alert ${
                      loginMessage.includes('successful') ||
                      loginMessage.includes('Redirecting')
                        ? 'alert-success'
                        : loginMessage.includes('denied') ||
                          loginMessage.includes('failed')
                        ? 'alert-danger'
                        : 'alert-warning'
                    }`}
                  >
                    <i
                      className={`fas ${
                        loginMessage.includes('successful')
                          ? 'fa-check-circle'
                          : loginMessage.includes('denied')
                          ? 'fa-times-circle'
                          : 'fa-exclamation-triangle'
                      } me-2`}
                    ></i>
                    {loginMessage}
                  </div>
                )}

                {/* Show Password Change Form if required */}
                {passwordChangeRequired ? (
                  <PasswordChangeForm />
                ) : (
                  /* Regular Login Form */
                  <>
                    <form
                      onSubmit={handleSubmit}
                      className="needs-validation"
                      noValidate
                    >
                      <div className="mb-4">
                        <label htmlFor="email" className="form-label">
                          <i className="fas fa-envelope me-2"></i>Email Address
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
                          placeholder="Enter your investigator email"
                          required
                          disabled={isSubmitting}
                        />
                        {errors.email && (
                          <div className="invalid-feedback">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.email}
                          </div>
                        )}
                      </div>

                      <div className="mb-4">
                        <label htmlFor="password" className="form-label">
                          <i className="fas fa-lock me-2"></i>Password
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
                            placeholder="Enter your password"
                            required
                            disabled={isSubmitting}
                          />
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => setShowPassword(!showPassword)}
                            disabled={isSubmitting}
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
                            <i className="fas fa-exclamation-circle me-1"></i>
                            {errors.password}
                          </div>
                        )}
                      </div>

                      <div className="mb-4 d-flex justify-content-between align-items-center">
                        <div className="form-check">
                          <input
                            className="form-check-input"
                            type="checkbox"
                            id="rememberMe"
                            name="rememberMe"
                            checked={formData.rememberMe}
                            onChange={handleChange}
                            disabled={isSubmitting}
                          />
                          <label
                            className="form-check-label"
                            htmlFor="rememberMe"
                          >
                            Remember me for 30 days
                          </label>
                        </div>
                        <button
                          type="button"
                          className="btn btn-link p-0"
                          onClick={handleForgotOpen}
                        >
                          Forgot Password?
                        </button>
                      </div>

                      <button
                        type="submit"
                        className="btn btn-primary btn-lg w-100 mb-4"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <>
                            <span
                              className="spinner-border spinner-border-sm me-2"
                              role="status"
                              aria-hidden="true"
                            ></span>
                            Signing In...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-sign-in-alt me-2"></i>
                            Sign In to Investigator Portal
                          </>
                        )}
                      </button>

                      <div className="text-center">
                        <p className="text-muted mb-0">
                          <i className="fas fa-info-circle me-1"></i>
                          Having trouble accessing your account? Contact your
                          administrator.
                        </p>
                      </div>
                    </form>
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
                            userType="investigator"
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
                              If an account exists for{' '}
                              <strong>{resetEmail}</strong>, a password reset
                              link has been sent. Click the link in the email to
                              set a new password. The link expires in 60
                              minutes.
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
                  </>
                )}
              </div>

              <div className="card-footer text-center py-3 bg-light">
                <Link href="/" className="text-decoration-none">
                  <i className="fas fa-arrow-left me-2"></i>
                  Back to Main Site
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
