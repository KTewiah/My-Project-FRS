'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '../../components/ProtectedRoute';

function ReportFraudPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  const [formData, setFormData] = useState({
    // Shared fields
    category: '',
    region: '',
    description: '',
    evidence: [],
    dateOfFraud: '',
    scammerContact: '',
    reporterName: '',
    reporterEmail: '',
    reporterPhone: '',
    dynamicFields: {},
  });

  // UI state used across the form
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('info');
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form before submitting
    if (!validateForm()) {
      return;
    }

    // If not authenticated, save form data and redirect to login
    if (!isAuthenticated) {
      localStorage.setItem('pendingReportData', JSON.stringify(formData));
      alert(
        'Please log in or sign up to submit your fraud report. Your form data will be saved.'
      );
      router.push('/login?returnTo=/report&action=submit');
      return;
    }

    setIsSubmitting(true);

    // Show initial toast notification
    showToastNotification('🚀 Submitting your fraud report...', 'info', 5000);

    try {
      // STUDY NOTE: First, submit the report to get a report ID
      const reportData = {
        fraudType: formData.category,
        title: `${formData.category} Fraud Report`, // Generate title from category
        description: formData.description,
        incidentDate: formData.dateOfFraud,
        region: formData.region,
        city: null, // Optional field
        location: formData.region, // Use region as location for now
        amountLost: formData.dynamicFields.amount
          ? parseFloat(formData.dynamicFields.amount)
          : null,
        currency: 'GHS', // Default to Ghana Cedis
        fraudSpecificData: formData.dynamicFields,
        reporterName: formData.reporterName,
        reporterEmail: formData.reporterEmail,
        reporterPhone: formData.reporterPhone,
        evidence: [], // Will be updated after file upload
      };

      console.log('Submitting report data:', reportData);
      console.log(
        '📤 Full request payload:',
        JSON.stringify(reportData, null, 2)
      );

      // Submit to actual MongoDB API endpoint
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reportData),
      });

      const data = await response.json();
      console.log('📡 Server response:', data);
      console.log('📡 Response status:', response.status);
      console.log('📡 Response ok:', response.ok);

      if (data.success) {
        const reportId = data.reportId;

        // STUDY NOTE: Upload evidence files securely if any
        if (formData.evidence && formData.evidence.length > 0) {
          try {
            console.log('Uploading evidence files...');

            const fileFormData = new FormData();
            fileFormData.append('reportId', reportId);

            // Add all evidence files to form data
            formData.evidence.forEach((file, index) => {
              fileFormData.append('evidence', file);
            });

            const uploadResponse = await fetch('/api/files/evidence', {
              method: 'POST',
              body: fileFormData,
            });

            const uploadResult = await uploadResponse.json();

            if (!uploadResult.success) {
              console.warn('File upload failed:', uploadResult.message);
              // Continue with report submission even if file upload fails
            } else {
              console.log(
                'Evidence files uploaded successfully:',
                uploadResult.files.length
              );
            }
          } catch (uploadError) {
            console.error('Error uploading files:', uploadError);
            // Continue with report submission even if file upload fails
          }
        }

        // Show success toast immediately
        showToastNotification(
          '✅ Report submitted successfully!',
          'success',
          4000
        );

        // STUDY NOTE: Show success status with better feedback
        setSubmissionStatus('success');
        const evidenceCount = formData.evidence ? formData.evidence.length : 0;
        setStatusMessage(
          'Your fraud report has been successfully submitted!\n\n' +
            '✅ Report ID: ' +
            (reportId || 'Generated') +
            '\n' +
            '📅 Submitted: ' +
            new Date().toLocaleString() +
            '\n' +
            (evidenceCount > 0
              ? `📎 Evidence Files: ${evidenceCount} file${
                  evidenceCount !== 1 ? 's' : ''
                } uploaded\n`
              : '') +
            '\n' +
            'What happens next:\n' +
            '• Your report will be reviewed by our team\n' +
            '• We may contact you for additional information\n' +
            '• You can check back for updates on fraud trends\n\n' +
            'Thank you for helping to fight fraud in Ghana!'
        );

        // Delay showing modal to let toast show first
        setTimeout(() => {
          setShowStatusModal(true);
        }, 1000);

        // STUDY NOTE: Reset form after successful submission
        setFormData({
          category: '',
          region: '',
          description: '',
          evidence: [],
          dateOfFraud: '',
          scammerContact: '',
          reporterName: '',
          reporterEmail: '',
          reporterPhone: '',
          dynamicFields: {},
        });
        setErrors({});
      } else {
        throw new Error(data.message || 'Failed to submit report');
      }
    } catch (error) {
      console.error('Error submitting report:', error);

      // Show error toast immediately
      showToastNotification(
        '❌ Submission failed. Please try again.',
        'error',
        4000
      );

      // STUDY NOTE: Handle different types of errors with specific messages
      setSubmissionStatus('error');

      let errorTitle = 'Submission Failed';
      let errorMessage = 'Failed to submit report. Please try again.';

      if (error.message.includes('timeout')) {
        errorTitle = 'Request Timeout';
        errorMessage =
          'The submission is taking longer than expected.\n\n' +
          'This might be due to:\n' +
          '• Slow internet connection\n' +
          '• High server load\n' +
          '• Database processing time\n\n' +
          '💡 What to do:\n' +
          '• Check your internet connection\n' +
          '• Wait a moment and try again\n' +
          '• If the problem persists, try submitting later';
      } else if (error.message.includes('Network')) {
        errorTitle = 'Network Error';
        errorMessage =
          'Unable to connect to our servers.\n\n' +
          '💡 What to do:\n' +
          '• Check your internet connection\n' +
          '• Try refreshing the page\n' +
          '• If using mobile data, try WiFi or vice versa';
      } else if (
        error.message.includes('validation') ||
        error.message.includes('Validation failed')
      ) {
        errorTitle = 'Form Validation Error';
        errorMessage =
          'Please check your form data and ensure all required fields are filled correctly.\n\n' +
          '📝 Requirements:\n' +
          '• Select a valid fraud type\n' +
          '• Choose a Ghana region\n' +
          '• Provide contact information\n' +
          '• Fill all required fields completely';
      } else if (error.message) {
        errorTitle = 'Submission Error';
        errorMessage = error.message;
      }

      setStatusMessage(`${errorTitle}\n\n${errorMessage}`);

      // Delay showing modal to let toast show first
      setTimeout(() => {
        setShowStatusModal(true);
      }, 1000);
    } finally {
      setIsSubmitting(false);
    }
  };
  const fraudCategories = {
    'Mobile Money Fraud': {
      platform: {
        type: 'select',
        options: ['MTN MoMo', 'Vodafone Cash', 'AirtelTigo Money', 'Other'],
        required: true,
      },
      transactionAmount: {
        type: 'number',
        placeholder: 'Amount involved (GHS)',
        required: true,
      },
      scammerNumber: {
        type: 'text',
        placeholder: 'Scammer phone number',
        required: false,
      },
    },
    'Banking Fraud': {
      bankName: {
        type: 'text',
        placeholder: 'Bank name',
        required: true,
      },
      fraudType: {
        type: 'select',
        options: [
          'ATM Fraud',
          'Online Banking',
          'Credit Card',
          'Account Takeover',
          'Other',
        ],
        required: true,
      },
      amountLost: {
        type: 'number',
        placeholder: 'Amount lost (GHS)',
        required: true,
      },
    },
    'Online Shopping Scam': {
      website: {
        type: 'text',
        placeholder: 'Website or platform used',
        required: true,
      },
      productOrdered: {
        type: 'text',
        placeholder: 'What product did you order?',
        required: true,
      },
      amountPaid: {
        type: 'number',
        placeholder: 'Amount paid (GHS)',
        required: true,
      },
      paymentMethod: {
        type: 'select',
        options: ['Mobile Money', 'Bank Transfer', 'Credit Card', 'Other'],
        required: true,
      },
    },
    'Social Media Scam': {
      platform: {
        type: 'select',
        options: [
          'Facebook',
          'WhatsApp',
          'Instagram',
          'Twitter',
          'TikTok',
          'Other',
        ],
        required: true,
      },
      scamType: {
        type: 'select',
        options: [
          'Fake Prize',
          'Investment Scam',
          'Romance Scam',
          'Fake Product',
          'Other',
        ],
        required: true,
      },
      amountLost: {
        type: 'number',
        placeholder: 'Amount lost (GHS)',
        required: false,
      },
    },
    'Job & Scholarship Scam': {
      jobTitle: {
        type: 'text',
        placeholder: 'Job title or scholarship name',
        required: true,
      },
      company: {
        type: 'text',
        placeholder: 'Company or organization name',
        required: true,
      },
      platformUsed: {
        type: 'select',
        options: [
          'WhatsApp',
          'Email',
          'Facebook',
          'Job Website',
          'SMS',
          'Other',
        ],
        required: true,
      },
      amountPaid: {
        type: 'number',
        placeholder: 'Amount paid for processing/registration (GHS)',
        required: false,
      },
    },
    'Fake Investment / Ponzi Scheme': {
      investmentName: {
        type: 'text',
        placeholder: 'Investment scheme name',
        required: true,
      },
      promisedReturns: {
        type: 'text',
        placeholder: 'What returns were promised?',
        required: true,
      },
      amountInvested: {
        type: 'number',
        placeholder: 'Amount invested (GHS)',
        required: true,
      },
      platformUsed: {
        type: 'select',
        options: [
          'WhatsApp',
          'Facebook',
          'Website',
          'Mobile App',
          'In Person',
          'Other',
        ],
        required: true,
      },
    },
    'Impersonation / Fake Profiles': {
      whoWasImpersonated: {
        type: 'select',
        options: [
          'Government Official',
          'Bank Staff',
          'Police Officer',
          'Celebrity',
          'Friend/Family',
          'Other',
        ],
        required: true,
      },
      platformUsed: {
        type: 'select',
        options: [
          'WhatsApp',
          'Facebook',
          'Phone Call',
          'SMS',
          'Email',
          'Other',
        ],
        required: true,
      },
      requestMade: {
        type: 'text',
        placeholder: 'What did they request from you?',
        required: true,
      },
    },
    'Lottery / Promo Scams': {
      claimedPrize: {
        type: 'text',
        placeholder: 'What prize was claimed?',
        required: true,
      },
      platformUsed: {
        type: 'select',
        options: ['SMS', 'Call', 'Facebook', 'WhatsApp', 'Email', 'Other'],
        required: true,
      },
      amountRequested: {
        type: 'number',
        placeholder: 'Amount requested for processing (GHS)',
        required: false,
      },
    },
    'Business Email Compromise': {
      businessName: {
        type: 'text',
        placeholder: 'Business/company name',
        required: true,
      },
      scamEmailUsed: {
        type: 'email',
        placeholder: "Scammer's email address",
        required: true,
      },
      expectedTransaction: {
        type: 'text',
        placeholder: 'What transaction was expected?',
        required: true,
      },
      amountLost: {
        type: 'number',
        placeholder: 'Amount lost (GHS)',
        required: false,
      },
    },
    'Romance / Dating Scam': {
      platformUsed: {
        type: 'select',
        options: ['Facebook', 'WhatsApp', 'Dating App', 'Instagram', 'Other'],
        required: true,
      },
      durationOfRelationship: {
        type: 'text',
        placeholder: 'How long did the relationship last?',
        required: true,
      },
      amountLost: {
        type: 'number',
        placeholder: 'Amount lost (GHS)',
        required: true,
      },
      reasonForMoney: {
        type: 'text',
        placeholder: 'What reason did they give for needing money?',
        required: false,
      },
    },
    'Identity Theft': {
      whatWasStolen: {
        type: 'select',
        options: [
          'ID Card',
          'Phone Number',
          'Bank Info',
          'Social Media Account',
          'Other',
        ],
        required: true,
      },
      platformUsed: {
        type: 'select',
        options: [
          'Facebook',
          'SMS',
          'WhatsApp',
          'Email',
          'Phone Call',
          'Other',
        ],
        required: true,
      },
      howDiscovered: {
        type: 'text',
        placeholder: 'How did you discover the theft?',
        required: false,
      },
    },
    'Advance Fee Fraud': {
      scammerPromise: {
        type: 'select',
        options: ['Loan', 'Job', 'Business Deal', 'Visa', 'Contract', 'Other'],
        required: true,
      },
      amountPaid: {
        type: 'number',
        placeholder: 'Amount paid (GHS)',
        required: true,
      },
      reasonForPayment: {
        type: 'text',
        placeholder: 'What was the payment for?',
        required: true,
      },
    },
    'Fake NGO / Fundraising': {
      organizationName: {
        type: 'text',
        placeholder: 'Organization name',
        required: true,
      },
      platformUsed: {
        type: 'select',
        options: [
          'Facebook',
          'Instagram',
          'WhatsApp',
          'Website',
          'SMS',
          'Other',
        ],
        required: true,
      },
      amountDonated: {
        type: 'number',
        placeholder: 'Amount donated (GHS)',
        required: true,
      },
      causeClaimedFor: {
        type: 'text',
        placeholder: 'What cause was the fundraising for?',
        required: false,
      },
    },
    'Real Estate / Land Fraud': {
      propertyLocation: {
        type: 'text',
        placeholder: 'Property location',
        required: true,
      },
      agentName: {
        type: 'text',
        placeholder: 'Agent/seller name',
        required: true,
      },
      paymentMade: {
        type: 'number',
        placeholder: 'Payment made (GHS)',
        required: true,
      },
      propertyType: {
        type: 'select',
        options: ['Land', 'House', 'Apartment', 'Commercial Property', 'Other'],
        required: true,
      },
    },
    'Online Loan Scams': {
      loanAppOrWebsite: {
        type: 'text',
        placeholder: 'Loan app or website name',
        required: true,
      },
      amountBorrowed: {
        type: 'number',
        placeholder: 'Amount borrowed (GHS)',
        required: true,
      },
      harassmentExperienced: {
        type: 'checkbox',
        label: 'Did you experience harassment?',
        required: false,
      },
      interestRate: {
        type: 'text',
        placeholder: 'Interest rate charged',
        required: false,
      },
    },
    Other: {
      customCategory: {
        type: 'text',
        placeholder: 'Specify fraud type',
        required: true,
      },
      extraDetails: {
        type: 'textarea',
        placeholder: 'Additional details',
        required: true,
      },
    },
  };

  // Check authentication on component mount and restore form data if returning from login
  useEffect(() => {
    const checkAuthentication = () => {
      // TODO: Replace with actual authentication check
      const userToken = localStorage.getItem('userToken');
      const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
      const userData = localStorage.getItem('user');

      setIsAuthenticated(userToken || isLoggedIn);
      setIsCheckingAuth(false);

      // Load user data and auto-populate contact fields
      if (userData && (userToken || isLoggedIn)) {
        try {
          const user = JSON.parse(userData);
          setCurrentUser(user);

          // Auto-populate contact fields from user account
          setFormData((prev) => ({
            ...prev,
            reporterName: `${user.firstName || ''} ${
              user.lastName || ''
            }`.trim(),
            reporterEmail: user.email || '',
            reporterPhone: user.phoneNumber || '',
          }));
        } catch (error) {
          console.error('Error loading user data:', error);
        }
      }

      // Restore form data if user is returning from login
      const savedFormData = localStorage.getItem('pendingReportData');
      if (savedFormData && (userToken || isLoggedIn)) {
        try {
          const parsedData = JSON.parse(savedFormData);
          // Merge saved form data but keep auto-populated contact info
          setFormData((prev) => ({
            ...parsedData,
            reporterName: prev.reporterName, // Keep auto-populated contact info
            reporterEmail: prev.reporterEmail,
            reporterPhone: prev.reporterPhone,
          }));
          localStorage.removeItem('pendingReportData'); // Clean up
        } catch (error) {
          console.error('Error restoring form data:', error);
        }
      }
    };

    checkAuthentication();
  }, [router]);

  const handleInputChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    if (name === 'category') {
      // Reset dynamic fields when category changes
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        dynamicFields: {},
      }));
    } else if (name === 'evidence') {
      // Handle multiple evidence files
      console.log('Evidence files selected:', files);
      console.log('Number of files:', files ? files.length : 0);

      if (files && files.length > 0) {
        // Convert FileList to Array and combine with existing files
        const newFiles = Array.from(files);
        setFormData((prev) => ({
          ...prev,
          evidence: [...(prev.evidence || []), ...newFiles],
        }));
      }
    } else if (name.startsWith('dynamic_')) {
      // Handle dynamic fields
      const fieldName = name.replace('dynamic_', '');
      setFormData((prev) => ({
        ...prev,
        dynamicFields: {
          ...prev.dynamicFields,
          [fieldName]:
            type === 'checkbox' ? checked : type === 'file' ? files[0] : value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]:
          type === 'checkbox' ? checked : type === 'file' ? files[0] : value,
      }));
    }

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

    // Debug logging at the start
    console.log('🔍 VALIDATION DEBUG - Starting validation');
    console.log('📋 Form data:', formData);

    // Validate required shared fields
    console.log('🔍 Checking category:', formData.category);
    if (!formData.category) {
      newErrors.category = 'Please select a fraud category';
      console.log('❌ Category validation failed');
    }

    console.log('🔍 Checking region:', formData.region);
    if (!formData.region) {
      newErrors.region = 'Please select your region';
      console.log('❌ Region validation failed');
    }

    console.log('🔍 Checking description:', formData.description);
    if (!formData.description.trim()) {
      newErrors.description = 'Please describe what happened';
      console.log('❌ Description validation failed');
    }

    // Validate evidence
    console.log('🔍 Checking evidence:', formData.evidence);
    console.log(
      'Evidence length:',
      formData.evidence ? formData.evidence.length : 'null/undefined'
    );
    // ...existing code...

    if (!formData.evidence || formData.evidence.length === 0) {
      newErrors.evidence = 'Please upload at least one evidence file';
      console.log('❌ Evidence validation failed - no files uploaded');
    }

    console.log('🔍 Checking date:', formData.dateOfFraud);
    if (!formData.dateOfFraud) {
      newErrors.dateOfFraud = 'Please select when the fraud occurred';
      console.log('❌ Date validation failed');
    }

    // Validate required contact information
    console.log('🔍 Checking reporter name:', formData.reporterName);
    if (!formData.reporterName.trim()) {
      newErrors.reporterName = 'Your name is required';
      console.log('❌ Reporter name validation failed');
    }

    console.log('🔍 Checking reporter email:', formData.reporterEmail);
    if (!formData.reporterEmail.trim()) {
      newErrors.reporterEmail = 'Your email is required';
      console.log('❌ Reporter email validation failed');
    }

    console.log('🔍 Checking reporter phone:', formData.reporterPhone);
    if (!formData.reporterPhone.trim()) {
      newErrors.reporterPhone = 'Your phone number is required';
      console.log('❌ Reporter phone validation failed');
    }

    // Validate dynamic fields if category is selected
    console.log('🔍 Checking dynamic fields for category:', formData.category);
    if (formData.category && fraudCategories[formData.category]) {
      const categoryFields = fraudCategories[formData.category];
      console.log('📝 Category fields to validate:', categoryFields);
      console.log('📝 Current dynamic fields:', formData.dynamicFields);

      Object.entries(categoryFields).forEach(([fieldName, fieldConfig]) => {
        const fieldValue = formData.dynamicFields[fieldName];
        console.log(
          '🔍 Checking dynamic field ' + fieldName + ':',
          fieldValue,
          'Required:',
          fieldConfig.required
        );

        if (
          fieldConfig.required &&
          (!fieldValue || fieldValue.toString().trim() === '')
        ) {
          newErrors['dynamic_' + fieldName] =
            fieldName.charAt(0).toUpperCase() +
            fieldName.slice(1) +
            ' is required';
          console.log('❌ Dynamic field ' + fieldName + ' validation failed');
        }
      });
    }

    console.log('🎯 VALIDATION RESULT:');
    console.log('📋 All errors found:', newErrors);
    console.log('✅ Validation passed:', Object.keys(newErrors).length === 0);

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Helper function to show toast notifications
  const showToastNotification = (message, type = 'info', duration = 3000) => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);

    // Auto-hide toast after duration
    setTimeout(() => {
      setShowToast(false);
    }, duration);
  };
  // ...existing code...

  const renderDynamicFields = () => {
    if (!formData.category || !fraudCategories[formData.category]) {
      return (
        <div className="alert alert-info">
          <h5 className="mb-3 text-primary">
            <i className="fas fa-cog me-2"></i>
            Additional Information
          </h5>
          <p className="mb-0">
            <i className="fas fa-info-circle me-2"></i>
            Select a fraud category above to see additional fields
          </p>
        </div>
      );
    }

    const categoryFields = fraudCategories[formData.category];

    return (
      <div className="dynamic-fields-section">
        <h5 className="mb-3 text-primary">
          <i className="fas fa-cog me-2"></i>
          Additional Information for {formData.category}
        </h5>

        {Object.entries(categoryFields).map(([fieldName, fieldConfig]) => (
          <div key={fieldName} className="mb-4">
            <label className="form-label fw-bold">
              {fieldName.charAt(0).toUpperCase() +
                fieldName.slice(1).replace(/([A-Z])/g, ' $1')}
              {fieldConfig.required && <span className="text-danger"> *</span>}
            </label>

            {fieldConfig.type === 'select' ? (
              <select
                name={`dynamic_${fieldName}`}
                className={`form-control ${
                  errors[`dynamic_${fieldName}`] ? 'is-invalid' : ''
                }`}
                value={formData.dynamicFields[fieldName] || ''}
                onChange={handleInputChange}
              >
                <option value="">Select option...</option>
                {fieldConfig.options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : fieldConfig.type === 'textarea' ? (
              <textarea
                name={`dynamic_${fieldName}`}
                className={`form-control ${
                  errors[`dynamic_${fieldName}`] ? 'is-invalid' : ''
                }`}
                rows="3"
                placeholder={fieldConfig.placeholder}
                value={formData.dynamicFields[fieldName] || ''}
                onChange={handleInputChange}
              />
            ) : fieldConfig.type === 'checkbox' ? (
              <div className="form-check">
                <input
                  type="checkbox"
                  name={`dynamic_${fieldName}`}
                  className="form-check-input"
                  checked={formData.dynamicFields[fieldName] || false}
                  onChange={handleInputChange}
                />
                <label className="form-check-label">{fieldConfig.label}</label>
              </div>
            ) : (
              <input
                type={fieldConfig.type}
                name={`dynamic_${fieldName}`}
                className={`form-control ${
                  errors[`dynamic_${fieldName}`] ? 'is-invalid' : ''
                }`}
                placeholder={fieldConfig.placeholder}
                value={formData.dynamicFields[fieldName] || ''}
                onChange={handleInputChange}
              />
            )}

            {errors[`dynamic_${fieldName}`] && (
              <div className="invalid-feedback d-block">
                {errors[`dynamic_${fieldName}`]}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  // Show loading while checking authentication (but don't block form access)
  if (isCheckingAuth) {
    return (
      // STUDY NOTE: Added 'pt-5' to loading screen container for consistent navbar spacing
      <div className="container-fluid bg-light min-vh-100 py-5 pt-5 report-fraud-container">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-xl-8">
              <div className="card shadow-lg border-0">
                <div className="card-body text-center py-5">
                  <i className="fas fa-spinner fa-spin fa-3x text-primary mb-3"></i>
                  <h4>Loading form...</h4>
                  <p className="text-muted">
                    Please wait while we prepare the fraud report form.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    // STUDY NOTE: Added 'pt-5' class to main report form container to account for fixed navbar
    // - This ensures the page content starts below the navbar instead of being covered by it
    // - pt-5 provides adequate spacing for the navbar height
    <div className="container-fluid bg-light min-vh-100 py-5 pt-5 report-fraud-container">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-xl-8">
            <div className="card shadow-lg border-0">
              <div className="card-header bg-danger text-white text-center py-4">
                <h2 className="mb-0">
                  <i className="fas fa-shield-alt me-3"></i>
                  Report Fraud
                </h2>
                <p className="mb-0 mt-2">
                  Help protect others by reporting fraud incidents
                </p>
              </div>

              <div className="card-body p-5">
                {/* Authentication Status Notice */}
                {!isAuthenticated && (
                  <div className="alert alert-info mb-4">
                    <h6 className="mb-2">
                      <i className="fas fa-info-circle me-2"></i>
                      Notice: Login Required for Submission
                    </h6>
                    <p className="mb-0">
                      You can fill out the form below, but you&apos;ll need to
                      log in or sign up before submitting your report.
                      Don&apos;t worry - your form data will be saved during the
                      login process.
                    </p>
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  {/* Fraud Category Selection */}
                  <div className="mb-4">
                    <label className="form-label fw-bold">
                      <i className="fas fa-list me-2"></i>
                      Fraud Category <span className="text-danger">*</span>
                    </label>
                    <select
                      name="category"
                      className={`form-control form-control-lg ${
                        errors.category ? 'is-invalid' : ''
                      }`}
                      value={formData.category}
                      onChange={handleInputChange}
                    >
                      <option value="">Select fraud type...</option>
                      <option value="Mobile Money Fraud">
                        Mobile Money Fraud
                      </option>
                      <option value="Banking Fraud">Banking Fraud</option>
                      <option value="Online Shopping Scam">
                        Online Shopping Scam
                      </option>
                      <option value="Social Media Scam">
                        Social Media Scam
                      </option>
                      <option value="Job & Scholarship Scam">
                        Job & Scholarship Scam
                      </option>
                      <option value="Fake Investment / Ponzi Scheme">
                        Fake Investment / Ponzi Scheme
                      </option>
                      <option value="Impersonation / Fake Profiles">
                        Impersonation / Fake Profiles
                      </option>
                      <option value="Lottery / Promo Scams">
                        Lottery / Promo Scams
                      </option>
                      <option value="Business Email Compromise">
                        Business Email Compromise
                      </option>
                      <option value="Romance / Dating Scam">
                        Romance / Dating Scam
                      </option>
                      <option value="Identity Theft">Identity Theft</option>
                      <option value="Advance Fee Fraud">
                        Advance Fee Fraud
                      </option>
                      <option value="Fake NGO / Fundraising">
                        Fake NGO / Fundraising
                      </option>
                      <option value="Real Estate / Land Fraud">
                        Real Estate / Land Fraud
                      </option>
                      <option value="Online Loan Scams">
                        Online Loan Scams
                      </option>
                      <option value="Other">Other</option>
                    </select>
                    {errors.category && (
                      <div className="invalid-feedback d-block">
                        {errors.category}
                      </div>
                    )}
                  </div>

                  {/* Region Selection */}
                  <div className="mb-4">
                    <label className="form-label fw-bold">
                      <i className="fas fa-map-marker-alt me-2"></i>
                      Region <span className="text-danger">*</span>
                    </label>
                    <select
                      name="region"
                      className={`form-control ${
                        errors.region ? 'is-invalid' : ''
                      }`}
                      value={formData.region}
                      onChange={handleInputChange}
                    >
                      <option value="">Select your region...</option>
                      <option value="Greater Accra">Greater Accra</option>
                      <option value="Ashanti">Ashanti</option>
                      <option value="Western">Western</option>
                      <option value="Western North">Western North</option>
                      <option value="Central">Central</option>
                      <option value="Eastern">Eastern</option>
                      <option value="Northern">Northern</option>
                      <option value="Upper East">Upper East</option>
                      <option value="Upper West">Upper West</option>
                      <option value="Volta">Volta</option>
                      <option value="Oti">Oti</option>
                      <option value="Brong Ahafo">Brong Ahafo</option>
                      <option value="Ahafo">Ahafo</option>
                      <option value="Bono East">Bono East</option>
                      <option value="North East">North East</option>
                      <option value="Savannah">Savannah</option>
                    </select>
                    {errors.region && (
                      <div className="invalid-feedback d-block">
                        {errors.region}
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <div className="mb-4">
                    <label className="form-label fw-bold">
                      <i className="fas fa-edit me-2"></i>
                      Description <span className="text-danger">*</span>
                    </label>
                    <textarea
                      name="description"
                      className={`form-control ${
                        errors.description ? 'is-invalid' : ''
                      }`}
                      rows="5"
                      placeholder="Please describe what happened in detail. Include how you were contacted, what they promised, and how the fraud occurred..."
                      value={formData.description}
                      onChange={handleInputChange}
                    />
                    <div className="form-text">
                      <small>
                        Provide as much detail as possible to help others avoid
                        similar scams
                      </small>
                    </div>
                    {errors.description && (
                      <div className="invalid-feedback d-block">
                        {errors.description}
                      </div>
                    )}
                  </div>

                  {/* Evidence Upload */}
                  <div className="mb-4">
                    <label className="form-label fw-bold">
                      <i className="fas fa-upload me-2"></i>
                      Evidence <span className="text-danger">*</span>
                    </label>

                    {/* Primary file input */}
                    <input
                      type="file"
                      name="evidence"
                      id="evidence-input"
                      className={`form-control ${
                        errors.evidence ? 'is-invalid' : ''
                      }`}
                      multiple
                      accept="image/*,.pdf,.doc,.docx,.txt"
                      onChange={handleInputChange}
                      style={{ display: 'none' }}
                    />

                    {/* Custom file upload button */}
                    <div className="d-flex justify-content-center">
                      <button
                        type="button"
                        className={`btn btn-outline-primary py-3 px-4 ${
                          errors.evidence ? 'border-danger' : ''
                        }`}
                        onClick={() =>
                          document.getElementById('evidence-input').click()
                        }
                        style={{ minWidth: '200px' }}
                      >
                        <i className="fas fa-cloud-upload-alt me-2"></i>
                        <strong>Select Files</strong>
                      </button>
                    </div>

                    {/* Display selected files */}
                    {formData.evidence && formData.evidence.length > 0 && (
                      <div className="mt-3">
                        <h6 className="text-success">
                          <i className="fas fa-check-circle me-2"></i>
                          Selected Files ({formData.evidence.length}):
                        </h6>
                        <div className="row">
                          {Array.from(formData.evidence).map((file, index) => (
                            <div key={index} className="col-md-6 col-lg-4 mb-2">
                              <div className="card border-success">
                                <div className="card-body p-2">
                                  <div className="d-flex align-items-center">
                                    <div className="me-2">
                                      {file.type &&
                                      file.type.startsWith('image/') ? (
                                        <i className="fas fa-image text-success"></i>
                                      ) : file.type &&
                                        file.type.includes('pdf') ? (
                                        <i className="fas fa-file-pdf text-danger"></i>
                                      ) : (
                                        <i className="fas fa-file-alt text-primary"></i>
                                      )}
                                    </div>
                                    <div className="flex-grow-1">
                                      <small
                                        className="d-block text-truncate"
                                        title={file.name}
                                      >
                                        {file.name}
                                      </small>
                                      <small className="text-muted">
                                        {file.size
                                          ? (file.size / 1024 / 1024).toFixed(
                                              2
                                            ) + ' MB'
                                          : 'Unknown size'}
                                      </small>
                                    </div>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-danger"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const newFiles = Array.from(
                                          formData.evidence
                                        ).filter((_, i) => i !== index);
                                        setFormData((prev) => ({
                                          ...prev,
                                          evidence: newFiles,
                                        }));
                                      }}
                                      title="Remove file"
                                    >
                                      <i className="fas fa-times"></i>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-2">
                          <button
                            type="button"
                            className="btn btn-outline-primary"
                            onClick={() =>
                              document.getElementById('evidence-input').click()
                            }
                          >
                            <i className="fas fa-plus me-2"></i>
                            Add More Files
                          </button>
                        </div>
                      </div>
                    )}

                    {errors.evidence && (
                      <div className="invalid-feedback d-block">
                        {errors.evidence}
                      </div>
                    )}
                  </div>

                  {/* Date of Fraud */}
                  <div className="row">
                    <div className="col-md-6 mb-4">
                      <label className="form-label fw-bold">
                        <i className="fas fa-calendar me-2"></i>
                        Date of Fraud <span className="text-danger">*</span>
                      </label>
                      <input
                        type="date"
                        name="dateOfFraud"
                        className={`form-control ${
                          errors.dateOfFraud ? 'is-invalid' : ''
                        }`}
                        value={formData.dateOfFraud}
                        onChange={handleInputChange}
                      />
                      {errors.dateOfFraud && (
                        <div className="invalid-feedback d-block">
                          {errors.dateOfFraud}
                        </div>
                      )}
                    </div>

                    {/* Scammer Contact */}
                    <div className="col-md-6 mb-4">
                      <label className="form-label fw-bold">
                        <i className="fas fa-phone me-2"></i>
                        Scammer Contact (Optional)
                      </label>
                      <input
                        type="text"
                        name="scammerContact"
                        className="form-control"
                        placeholder="Phone, email, username, etc."
                        value={formData.scammerContact}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  {/* Dynamic Fields Section */}
                  <div className="dynamic-fields-section mb-4">
                    {renderDynamicFields()}
                  </div>

                  {/* Reporter Information */}
                  <div className="row">
                    <div className="col-md-4 mb-4">
                      <label className="form-label fw-bold">
                        <i className="fas fa-user me-2"></i>
                        Your Name <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        name="reporterName"
                        className={`form-control ${
                          errors.reporterName ? 'is-invalid' : ''
                        }`}
                        placeholder="Enter your full name"
                        value={formData.reporterName}
                        onChange={handleInputChange}
                      />
                      {errors.reporterName && (
                        <div className="invalid-feedback d-block">
                          {errors.reporterName}
                        </div>
                      )}
                    </div>

                    <div className="col-md-4 mb-4">
                      <label className="form-label fw-bold">
                        <i className="fas fa-envelope me-2"></i>
                        Your Email <span className="text-danger">*</span>
                      </label>
                      <input
                        type="email"
                        name="reporterEmail"
                        className={`form-control ${
                          errors.reporterEmail ? 'is-invalid' : ''
                        }`}
                        placeholder="Enter your email address"
                        value={formData.reporterEmail}
                        onChange={handleInputChange}
                      />
                      {errors.reporterEmail && (
                        <div className="invalid-feedback d-block">
                          {errors.reporterEmail}
                        </div>
                      )}
                      <div className="form-text">
                        <small>For important updates on your report</small>
                      </div>
                    </div>

                    <div className="col-md-4 mb-4">
                      <label className="form-label fw-bold">
                        <i className="fas fa-phone me-2"></i>
                        Your Phone <span className="text-danger">*</span>
                      </label>
                      <input
                        type="tel"
                        name="reporterPhone"
                        className={`form-control ${
                          errors.reporterPhone ? 'is-invalid' : ''
                        }`}
                        placeholder="Enter your phone number"
                        value={formData.reporterPhone}
                        onChange={handleInputChange}
                      />
                      {errors.reporterPhone && (
                        <div className="invalid-feedback d-block">
                          {errors.reporterPhone}
                        </div>
                      )}
                      <div className="form-text">
                        <small>For follow-up if necessary</small>
                      </div>
                    </div>
                  </div>

                  {/* Privacy Notice */}
                  <div className="alert alert-warning mb-4">
                    <h6 className="mb-2">
                      <i className="fas fa-shield-alt me-2"></i>
                      Privacy & Confidentiality
                    </h6>
                    <ul className="mb-0">
                      <li>Your report will be handled confidentially</li>
                      <li>
                        Personal information is only used for follow-up if
                        needed
                      </li>
                      <li>
                        Reports help create fraud awareness and prevention
                      </li>
                      {!isAuthenticated && (
                        <li className="text-primary">
                          <strong>
                            You&apos;ll be asked to log in before final
                            submission
                          </strong>
                        </li>
                      )}
                    </ul>
                  </div>

                  {/* Submit Button */}
                  <div className="text-center">
                    {/* Validation Error Summary */}
                    {Object.keys(errors).length > 0 && (
                      <div className="alert alert-danger mb-4" role="alert">
                        <h6 className="alert-heading">
                          <i className="fas fa-exclamation-triangle me-2"></i>
                          Please fix the following errors:
                        </h6>
                        <ul className="mb-0 ps-3">
                          {Object.entries(errors).map(([field, message]) => (
                            <li key={field} className="small">
                              <strong>
                                {field
                                  .replace('dynamic_', '')
                                  .replace(/([A-Z])/g, ' $1')
                                  .toLowerCase()}
                                :
                              </strong>{' '}
                              {message}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="btn btn-danger btn-lg px-5 py-3"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <i className="fas fa-spinner fa-spin me-2"></i>
                          Submitting Report...
                        </>
                      ) : isAuthenticated ? (
                        <>
                          <i className="fas fa-paper-plane me-2"></i>
                          Submit Fraud Report
                        </>
                      ) : (
                        <>
                          <i className="fas fa-sign-in-alt me-2"></i>
                          Continue to Login & Submit
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Information Cards */}
            <div className="row mt-5">
              <div className="col-md-4 mb-3">
                <div className="card border-0 shadow-sm">
                  <div className="card-body text-center">
                    <i className="fas fa-shield-alt fa-2x text-primary mb-3"></i>
                    <h6>Secure Reporting</h6>
                    <small className="text-muted">
                      Your information is protected and handled confidentially
                    </small>
                  </div>
                </div>
              </div>
              <div className="col-md-4 mb-3">
                <div className="card border-0 shadow-sm">
                  <div className="card-body text-center">
                    <i className="fas fa-users fa-2x text-success mb-3"></i>
                    <h6>Help Others</h6>
                    <small className="text-muted">
                      Your report helps protect the community from fraud
                    </small>
                  </div>
                </div>
              </div>
              <div className="col-md-4 mb-3">
                <div className="card border-0 shadow-sm">
                  <div className="card-body text-center">
                    <i className="fas fa-chart-line fa-2x text-warning mb-3"></i>
                    <h6>Track Trends</h6>
                    <small className="text-muted">
                      Reports contribute to fraud trend analysis
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Status Modal for Success/Error Messages */}
      {showStatusModal && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          tabIndex="-1"
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div
                className={`modal-header ${
                  submissionStatus === 'success' ? 'bg-success' : 'bg-danger'
                } text-white`}
              >
                <h5 className="modal-title">
                  {submissionStatus === 'success' ? (
                    <>
                      <i className="fas fa-check-circle me-2"></i>
                      Submission Successful!
                    </>
                  ) : (
                    <>
                      <i className="fas fa-exclamation-triangle me-2"></i>
                      Submission Failed
                    </>
                  )}
                </h5>
              </div>
              <div className="modal-body">
                <div
                  className={`alert ${
                    submissionStatus === 'success'
                      ? 'alert-success'
                      : 'alert-danger'
                  } border-0`}
                >
                  <div
                    style={{
                      whiteSpace: 'pre-line',
                      fontSize: '14px',
                      lineHeight: '1.6',
                    }}
                  >
                    {statusMessage}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                {submissionStatus === 'success' ? (
                  <div className="d-flex gap-2 w-100">
                    <button
                      type="button"
                      className="btn btn-outline-primary flex-fill"
                      onClick={() => {
                        setShowStatusModal(false);
                        setSubmissionStatus(null);
                        setStatusMessage('');
                      }}
                    >
                      <i className="fas fa-plus me-2"></i>
                      Submit Another Report
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary flex-fill"
                      onClick={() => {
                        setShowStatusModal(false);
                        router.push('/?success=report_submitted');
                      }}
                    >
                      <i className="fas fa-home me-2"></i>
                      Back to Home
                    </button>
                  </div>
                ) : (
                  <div className="d-flex gap-2 w-100">
                    <button
                      type="button"
                      className="btn btn-outline-secondary flex-fill"
                      onClick={() => {
                        setShowStatusModal(false);
                        setSubmissionStatus(null);
                        setStatusMessage('');
                      }}
                    >
                      <i className="fas fa-times me-2"></i>
                      Close
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger flex-fill"
                      onClick={() => {
                        setShowStatusModal(false);
                        setSubmissionStatus(null);
                        setStatusMessage('');
                        // Scroll to top of form for retry
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <i className="fas fa-redo me-2"></i>
                      Try Again
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {showToast && (
        <>
          <style jsx>{`
            @keyframes slideInRight {
              from {
                transform: translateX(100%);
                opacity: 0;
              }
              to {
                transform: translateX(0);
                opacity: 1;
              }
            }
            @keyframes fadeOut {
              from {
                opacity: 1;
              }
              to {
                opacity: 0;
              }
            }
          `}</style>
          <div
            className={`position-fixed top-0 end-0 m-3`}
            style={{ zIndex: 1055, animation: 'slideInRight 0.3s ease-out' }}
          >
            <div
              className={`toast show bg-${
                toastType === 'success'
                  ? 'success'
                  : toastType === 'error'
                  ? 'danger'
                  : 'primary'
              } text-white shadow-lg`}
            >
              <div className="toast-header bg-transparent text-white border-0">
                <i
                  className={`fas ${
                    toastType === 'success'
                      ? 'fa-check-circle'
                      : toastType === 'error'
                      ? 'fa-exclamation-triangle'
                      : 'fa-info-circle'
                  } me-2`}
                ></i>
                <strong className="me-auto">Fraud Report System</strong>
                <button
                  type="button"
                  className="btn-close btn-close-white opacity-75"
                  onClick={() => setShowToast(false)}
                ></button>
              </div>
              <div className="toast-body">{toastMessage}</div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default ReportFraudPage;
