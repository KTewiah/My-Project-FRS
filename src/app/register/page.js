'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    role: 'individual',
    firstName: '',
    lastName: '',
    countryCode: '+233',
    phoneNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Name validations
    if (!formData.firstName.trim())
      newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';

    // Phone number validation
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required';
    } else {
      // Validate the combined phone number (country code + number)
      const fullPhoneNumber =
        formData.countryCode + formData.phoneNumber.trim();
      const phoneRegex = /^(\+233|0)[2-9][0-9]{8}$/;
      if (!phoneRegex.test(fullPhoneNumber)) {
        newErrors.phoneNumber =
          'Please enter a valid Ghana phone number (9 digits starting with 2-9)';
      }
    }

    // Email validation with regex
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    // Password policy enforcement - must match backend validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else {
      // Backend expects: At least 8 characters, 1 uppercase, 1 lowercase, 1 number
      const passwordRegex =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
      if (!passwordRegex.test(formData.password)) {
        const passwordErrors = [];
        if (formData.password.length < 8)
          passwordErrors.push('at least 8 characters');
        if (!/(?=.*[a-z])/.test(formData.password))
          passwordErrors.push('one lowercase letter');
        if (!/(?=.*[A-Z])/.test(formData.password))
          passwordErrors.push('one uppercase letter');
        if (!/(?=.*\d)/.test(formData.password))
          passwordErrors.push('one number');

        newErrors.password = `Password must contain ${passwordErrors.join(
          ', '
        )}`;
      }
    }

    // Confirm password validation
    if (formData.password !== formData.confirmPassword)
      newErrors.confirmPassword = 'Passwords do not match';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.toLowerCase().trim(),
          password: formData.password,
          confirmPassword: formData.confirmPassword,
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          phoneNumber: formData.countryCode + formData.phoneNumber.trim(),
          role: formData.role,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Store auth data - for register we'll just mark as logged in
        // The API doesn't return a token yet, so we'll create a temporary one
        localStorage.setItem('userToken', 'registered-' + Date.now());
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('isLoggedIn', 'true');

        alert(
          'Registration successful! Welcome to the fraud reporting system.'
        );

        // Check if user was trying to submit a report
        const returnTo = new URLSearchParams(window.location.search).get(
          'returnTo'
        );
        if (returnTo) {
          router.push(returnTo);
        } else {
          router.push('/report');
        }
      } else {
        setErrors({
          submit:
            data.message ||
            data.errors?.join(', ') ||
            'Registration failed. Please try again.',
        });
      }
    } catch (error) {
      console.error('Registration error:', error);
      setErrors({
        submit: 'Network error. Please check your connection and try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="container-fluid bg-light min-vh-100 px-4 py-5 register-container">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-10">
            <div className="row shadow-lg bg-white rounded-3 overflow-hidden mx-2">
              {/* Left Side - Register Form */}
              <div className="col-lg-6 p-5 register-form-section">
                <h2 className="mb-4 text-dark">Register now</h2>
                <p className="text-muted mb-5">All fields are mandatory</p>

                {/* Display submission errors */}
                {errors.submit && (
                  <div className="alert alert-danger" role="alert">
                    <i className="fas fa-exclamation-circle me-2"></i>
                    {errors.submit}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  {/* Role */}
                  <div className="mb-4">
                    <label className="form-label">Role</label>
                    <select
                      name="role"
                      className="form-select"
                      value={formData.role}
                      onChange={handleInputChange}
                    >
                      <option value="individual">I am an individual</option>
                      <option value="organization">
                        I represent an organization
                      </option>
                    </select>
                  </div>

                  {/* First Name */}
                  <div className="mb-4">
                    <label className="form-label">First name</label>
                    <input
                      type="text"
                      name="firstName"
                      className={`form-control py-3 ${
                        errors.firstName ? 'is-invalid' : ''
                      }`}
                      placeholder="Enter first name"
                      value={formData.firstName}
                      onChange={handleInputChange}
                    />
                    {errors.firstName && (
                      <div className="invalid-feedback">{errors.firstName}</div>
                    )}
                  </div>

                  {/* Last Name */}
                  <div className="mb-4">
                    <label className="form-label">Last name</label>
                    <input
                      type="text"
                      name="lastName"
                      className={`form-control py-3 ${
                        errors.lastName ? 'is-invalid' : ''
                      }`}
                      placeholder="Enter last name"
                      value={formData.lastName}
                      onChange={handleInputChange}
                    />
                    {errors.lastName && (
                      <div className="invalid-feedback">{errors.lastName}</div>
                    )}
                  </div>

                  {/* Phone Number with Country Selector */}
                  <div className="mb-4">
                    <label className="form-label">Phone number</label>
                    <div className="input-group">
                      <select
                        name="countryCode"
                        className="form-select py-3"
                        style={{ maxWidth: '120px' }}
                        value={formData.countryCode}
                        onChange={handleInputChange}
                      >
                        <option value="+233">🇬🇭 +233</option>
                        <option value="+234">🇳🇬 +234</option>
                        <option value="+225">🇨🇮 +225</option>
                        <option value="+226">🇧🇫 +226</option>
                        <option value="+229">🇧🇯 +229</option>
                      </select>
                      <input
                        type="tel"
                        name="phoneNumber"
                        className={`form-control py-3 ${
                          errors.phoneNumber ? 'is-invalid' : ''
                        }`}
                        placeholder="Phone number"
                        value={formData.phoneNumber}
                        onChange={handleInputChange}
                      />
                    </div>
                    {errors.phoneNumber && (
                      <div className="invalid-feedback d-block">
                        {errors.phoneNumber}
                      </div>
                    )}
                  </div>

                  {/* Email */}
                  <div className="mb-4">
                    <label className="form-label">E-mail</label>
                    <input
                      type="email"
                      name="email"
                      className={`form-control py-3 ${
                        errors.email ? 'is-invalid' : ''
                      }`}
                      placeholder="Enter email"
                      value={formData.email}
                      onChange={handleInputChange}
                    />
                    {errors.email && (
                      <div className="invalid-feedback">{errors.email}</div>
                    )}
                  </div>

                  {/* Password */}
                  <div className="mb-4">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      name="password"
                      className={`form-control py-3 ${
                        errors.password ? 'is-invalid' : ''
                      }`}
                      placeholder="Enter password"
                      value={formData.password}
                      onChange={handleInputChange}
                    />
                    {errors.password && (
                      <div className="invalid-feedback">{errors.password}</div>
                    )}
                    <ul className="small text-muted mt-3">
                      <li>Use 8 or more characters</li>
                      <li>Use upper and lower case letters (e.g. Aa)</li>
                      <li>Use a number (e.g. 1234)</li>
                      <li>Use a symbol (e.g. !@#$)</li>
                    </ul>
                  </div>

                  {/* Confirm Password */}
                  <div className="mb-4">
                    <label className="form-label">Confirm password</label>
                    <input
                      type="password"
                      name="confirmPassword"
                      className={`form-control py-3 ${
                        errors.confirmPassword ? 'is-invalid' : ''
                      }`}
                      placeholder="Confirm your password"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                    />
                    {errors.confirmPassword && (
                      <div className="invalid-feedback">
                        {errors.confirmPassword}
                      </div>
                    )}
                  </div>

                  {/* Policy Notice */}
                  <p className="small text-muted mb-4">
                    By signing up, you agree to our{' '}
                    <a href="#" className="text-danger">
                      Privacy Policy
                    </a>
                  </p>

                  <button
                    type="submit"
                    className="btn btn-danger w-100 py-3"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <i className="fas fa-spinner fa-spin me-2"></i>
                        CREATING ACCOUNT...
                      </>
                    ) : (
                      'SIGN UP'
                    )}
                  </button>
                </form>
              </div>

              {/* Right Side - Already Registered */}
              <div className="col-lg-6 p-5 bg-white border-start register-info-section">
                <h2 className="text-dark mb-4">Already Registered?</h2>
                <p className="mb-4 text-muted">
                  By logging in you will be able to:
                </p>
                <ul className="list-unstyled text-muted mb-4">
                  {/* <li className="mb-2">
                    ✅ Save and resume a partially completed report
                  </li> */}
                  <li className="mb-2">🔁 Track progress of your report</li>
                  <li className="mb-2">✏️ Add information to your report</li>
                  <li className="mb-2">📞 Call us to discuss your report</li>
                  {/* <li className="mb-2">📧 Receive an update by email</li> */}
                </ul>
                <a
                  href="/login"
                  className="btn btn-outline-danger w-100 mt-4 py-3"
                >
                  LOG IN
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
