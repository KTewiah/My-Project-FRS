'use client';

import { useState, useEffect } from 'react';
import { tipsAPI, handleAPIError } from '../../lib/api';

export default function TipsPage() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Static fallback tips (for when API is unavailable)
  const staticTips = [
    {
      id: 1,
      category: 'online',
      title: 'Verify Online Sellers',
      description:
        'Always verify the legitimacy of online sellers before making purchases.',
      icon: 'fas fa-shield-alt',
      details: [
        'Check seller reviews and ratings',
        'Verify contact information and physical address',
        'Use secure payment methods',
        'Be wary of deals that seem too good to be true',
      ],
    },
    {
      id: 2,
      category: 'phone',
      title: 'Phone Scam Protection',
      description:
        'Learn how to identify and avoid phone scams and fraudulent calls.',
      icon: 'fas fa-phone-slash',
      details: [
        'Never give personal information over unsolicited calls',
        'Verify caller identity independently',
        'Hang up on suspicious calls immediately',
        'Report scam numbers to authorities',
      ],
    },
    {
      id: 3,
      category: 'banking',
      title: 'Secure Banking Practices',
      description: 'Protect your financial information and banking details.',
      icon: 'fas fa-university',
      details: [
        'Use official banking apps and websites only',
        'Enable two-factor authentication',
        'Monitor your accounts regularly',
        'Never share banking credentials',
      ],
    },
    {
      id: 4,
      category: 'email',
      title: 'Email Security',
      description:
        'Identify and avoid phishing emails and malicious attachments.',
      icon: 'fas fa-envelope-open-text',
      details: [
        'Check sender email addresses carefully',
        "Don't click suspicious links",
        'Verify requests independently',
        'Report phishing attempts',
      ],
    },
    {
      id: 5,
      category: 'social',
      title: 'Social Media Safety',
      description: 'Stay safe while using social media platforms.',
      icon: 'fas fa-users',
      details: [
        'Keep personal information private',
        'Be cautious of friend requests from strangers',
        "Don't share location in real-time",
        'Report suspicious accounts',
      ],
    },
    {
      id: 6,
      category: 'investment',
      title: 'Investment Fraud Prevention',
      description: 'Avoid investment scams and fraudulent schemes.',
      icon: 'fas fa-chart-line',
      details: [
        'Research investment opportunities thoroughly',
        'Be wary of guaranteed high returns',
        'Verify credentials of financial advisors',
        "Don't invest under pressure",
      ],
    },
    {
      id: 7,
      category: 'land',
      title: 'Land Fraud Prevention',
      description: 'Protect yourself from land and property fraud schemes.',
      icon: 'fas fa-home',
      details: [
        'Verify land ownership documents at the Lands Commission',
        'Conduct proper due diligence before any land purchase',
        'Use certified surveyors for land verification',
        'Ensure all transactions are done through legal channels',
        'Beware of multiple sales of the same land',
        'Check for any existing litigation on the property',
      ],
    },
  ];

  // Load tips on component mount
  useEffect(() => {
    fetchTips();
  }, [activeCategory, searchTerm]);

  // Track tip views when component mounts
  useEffect(() => {
    trackPageView();

    // Check if a specific tip is being viewed via URL parameter
    const urlParams = new URLSearchParams(window.location.search);
    const tipId = urlParams.get('tip');
    if (tipId) {
      // Scroll to and highlight the specific tip
      setTimeout(() => {
        const tipElement = document.getElementById(`tip-${tipId}`);
        if (tipElement) {
          tipElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          tipElement.style.boxShadow = '0 0 20px rgba(0, 123, 255, 0.5)';
          tipElement.style.border = '2px solid #007bff';

          // Remove highlight after 3 seconds
          setTimeout(() => {
            tipElement.style.boxShadow = '';
            tipElement.style.border = '';
          }, 3000);
        }
      }, 1000); // Wait for tips to load
    }
  }, []);

  const trackPageView = async () => {
    try {
      await fetch('/api/tips/track-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ page: 'tips' }),
      });
    } catch (err) {
      console.error('Error tracking page view:', err);
    }
  };

  const handleShareTip = async (tip) => {
    try {
      // Track individual tip sharing
      await fetch('/api/tips/track-view', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ page: 'tip_share', tipId: tip._id || tip.id }),
      });

      // Check if Web Share API is supported
      if (navigator.share) {
        await navigator.share({
          title: `Safety Tip: ${tip.title}`,
          text: tip.description,
          url: `${window.location.origin}/tips?tip=${tip._id || tip.id}`,
        });
      } else {
        // Fallback: Show share options modal
        const shareUrl = `${window.location.origin}/tips?tip=${
          tip._id || tip.id
        }`;

        // Try to copy to clipboard with proper error handling
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(shareUrl);
            showShareModal(tip, shareUrl, true); // Show modal with "copied" message
          } else {
            // Use fallback copy method
            await fallbackCopyToClipboard(shareUrl);
            showShareModal(tip, shareUrl, true); // Show modal with "copied" message
          }
        } catch (clipboardError) {
          console.warn('Clipboard access failed:', clipboardError);
          // Show modal without copy success message
          showShareModal(tip, shareUrl, false);
        }
      }
    } catch (err) {
      console.error('Error sharing tip:', err);
      // Fallback: show basic share options
      const fallbackUrl = window.location.href;
      showShareModal(tip, fallbackUrl, false);
    }
  };

  const fallbackCopyToClipboard = (text) => {
    return new Promise((resolve, reject) => {
      // Create a temporary textarea element
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);

      try {
        textArea.focus();
        textArea.select();
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);

        if (successful) {
          resolve();
        } else {
          reject(new Error('Copy command failed'));
        }
      } catch (err) {
        document.body.removeChild(textArea);
        reject(err);
      }
    });
  };

  const showShareModal = (tip, shareUrl, wasCopied) => {
    const shareText = `Check out this safety tip: "${tip.title}" - ${tip.description}`;
    const encodedText = encodeURIComponent(shareText);
    const encodedUrl = encodeURIComponent(shareUrl);

    // Debug logging
    console.log('Share Modal - Original URL:', shareUrl);
    console.log('Share Modal - Encoded URL:', encodedUrl);
    console.log('Share Modal - Share Text:', shareText);

    // Create share options
    const shareOptions = [
      {
        name: 'WhatsApp',
        url: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
        icon: 'fab fa-whatsapp',
        color: '#25D366',
      },
      {
        name: 'Facebook',
        url: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
        icon: 'fab fa-facebook',
        color: '#1877F2',
      },
      {
        name: 'X (Twitter)',
        url: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
        icon: 'fab fa-twitter',
        color: '#1DA1F2',
      },
      {
        name: 'LinkedIn',
        url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
        icon: 'fab fa-linkedin',
        color: '#0A66C2',
      },
      {
        name: 'Email',
        url: `mailto:?subject=${encodeURIComponent(
          'Safety Tip: ' + tip.title
        )}&body=${encodedText}%20${encodedUrl}`,
        icon: 'fas fa-envelope',
        color: '#6C757D',
      },
    ];

    // Create and show modal with share options
    const modal = document.createElement('div');
    modal.className = 'modal fade show';
    modal.style.display = 'block';
    modal.style.backgroundColor = 'rgba(0,0,0,0.5)';
    modal.style.zIndex = '9999';
    modal.innerHTML = `
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              <i class="fas fa-share-alt me-2 text-primary"></i>
              Share: ${tip.title}
            </h5>
            <button type="button" class="btn-close" onclick="this.closest('.modal').remove()"></button>
          </div>
          <div class="modal-body">
            ${
              wasCopied
                ? `
              <div class="alert alert-success alert-dismissible fade show" role="alert">
                <i class="fas fa-check-circle me-2"></i>
                Link copied to clipboard successfully!
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
              </div>
            `
                : `
              <div class="alert alert-info" role="alert">
                <i class="fas fa-info-circle me-2"></i>
                Choose how you'd like to share this safety tip:
              </div>
            `
            }
            
            <div class="row g-2 mb-3">
              ${shareOptions
                .map(
                  (option) => `
                <div class="col-6 col-md-4">
                  <a href="${option.url}" target="_blank" rel="noopener noreferrer" 
                     class="btn btn-outline-secondary w-100 d-flex align-items-center justify-content-center p-2 text-decoration-none share-btn" 
                     style="border-color: ${option.color}; color: ${option.color}; transition: all 0.3s ease;"
                     onmouseover="this.style.backgroundColor='${option.color}'; this.style.color='white'; this.style.transform='translateY(-2px)';"
                     onmouseout="this.style.backgroundColor='transparent'; this.style.color='${option.color}'; this.style.transform='translateY(0)';">
                    <i class="${option.icon} me-2"></i>
                    <small>${option.name}</small>
                  </a>
                </div>
              `
                )
                .join('')}
            </div>
            
            <hr>
            <label class="form-label fw-bold">
              <i class="fas fa-link me-2"></i>Direct Link:
            </label>
            <div class="input-group">
              <input type="text" class="form-control" value="${shareUrl}" readonly id="shareUrlInput-${Date.now()}" 
                     onclick="this.select()">
              <button class="btn btn-outline-primary" type="button" onclick="copyToClipboard(this, '${shareUrl}')">
                <i class="fas fa-copy me-1"></i>Copy
              </button>
            </div>
            
            <div class="mt-3 text-center">
              <small class="text-muted">
                <i class="fas fa-shield-alt me-1"></i>
                Help others stay safe by sharing this tip!
              </small>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="this.closest('.modal').remove()">
              <i class="fas fa-times me-1"></i>Close
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Add click event listeners for social share buttons
    const shareButtons = modal.querySelectorAll('.share-btn');
    shareButtons.forEach((button, index) => {
      button.addEventListener('click', (e) => {
        e.preventDefault(); // Prevent default to handle manually
        const url = button.getAttribute('href');
        console.log(`Clicking share button ${index}:`, url);

        // Open in new window/tab
        window.open(url, '_blank', 'noopener,noreferrer');

        // Close modal after a short delay
        setTimeout(() => {
          if (modal.parentNode) {
            modal.remove();
          }
        }, 500);
      });
    });

    // Add global copy function for the modal
    window.copyToClipboard = async function (button, text) {
      const originalContent = button.innerHTML;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          // Fallback method
          const textArea = document.createElement('textarea');
          textArea.value = text;
          textArea.style.position = 'fixed';
          textArea.style.left = '-999999px';
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();
          document.execCommand('copy');
          document.body.removeChild(textArea);
        }

        button.innerHTML = '<i class="fas fa-check me-1"></i>Copied!';
        button.className = 'btn btn-success';

        setTimeout(() => {
          button.innerHTML = originalContent;
          button.className = 'btn btn-outline-primary';
        }, 2000);
      } catch (err) {
        console.error('Copy failed:', err);
        button.innerHTML = '<i class="fas fa-exclamation me-1"></i>Failed';
        button.className = 'btn btn-warning';

        setTimeout(() => {
          button.innerHTML = originalContent;
          button.className = 'btn btn-outline-primary';
        }, 2000);
      }
    };

    // Auto-remove modal after 60 seconds
    setTimeout(() => {
      if (modal.parentNode) {
        modal.remove();
      }
    }, 60000);

    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.remove();
      }
    });
  };

  const fetchTips = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('Fetching tips...'); // Debug

      // Create AbortController for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      // Direct fetch call with timeout
      const response = await fetch('/api/tips?limit=50', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      console.log('Response status:', response.status); // Debug

      if (!response.ok) {
        throw new Error(
          `Failed to fetch tips: ${response.status} ${response.statusText}`
        );
      }
      let data;
      try {
        data = await response.json();
      } catch (e) {
        throw new Error('Response was not valid JSON');
      }
      setTips(data.data.tips);
      setError(null); // Clear any previous errors
      console.log('Tips loaded successfully:', data.data.tips.length); // Debug
    } catch (err) {
      console.error('Error fetching tips:', err);
      console.log('Using static tips as fallback'); // Debug logging
      if (err.name === 'AbortError') {
        setError('Request timeout - please try again (Showing cached tips)');
      } else {
        setError('Failed to fetch (Showing cached tips)'); // Show specific error
      }
      // Use static tips as fallback
      setTips(staticTips);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { id: 'all', name: 'All Tips', icon: 'fas fa-list' },
    { id: 'online', name: 'Online Safety', icon: 'fas fa-globe' },
    { id: 'phone', name: 'Phone Security', icon: 'fas fa-phone' },
    { id: 'banking', name: 'Banking', icon: 'fas fa-university' },
    { id: 'email', name: 'Email Safety', icon: 'fas fa-envelope' },
    { id: 'social', name: 'Social Media', icon: 'fas fa-users' },
    { id: 'investment', name: 'Investment', icon: 'fas fa-chart-line' },
    { id: 'land', name: 'Land Fraud', icon: 'fas fa-home' },
  ];

  const filteredTips = tips.filter((tip) => {
    const matchesCategory =
      activeCategory === 'all' || tip.category === activeCategory;
    const matchesSearch =
      !searchTerm ||
      tip.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tip.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tip.details.some((detail) =>
        detail.toLowerCase().includes(searchTerm.toLowerCase())
      );

    return matchesCategory && matchesSearch;
  });

  return (
    // STUDY NOTE: Updated spacing to use marginTop and proper padding for navbar clearance
    <div
      className="container-fluid bg-light min-vh-100"
      style={{ marginTop: '85px', paddingTop: '2rem', paddingBottom: '2rem' }}
    >
      <div className="container">
        {/* Header */}
        <div className="text-center mb-5">
          <h1 className="display-4 fw-bold text-dark mb-3">
            <i className="fas fa-lightbulb text-warning me-3"></i>
            Fraud Prevention Tips
          </h1>
          <p className="lead text-muted">
            Stay informed and protect yourself with these essential safety tips
          </p>
          {error && (
            <div className="alert alert-warning mt-3">
              <i className="fas fa-exclamation-triangle me-2"></i>
              {error} (Showing cached tips)
            </div>
          )}
        </div>

        {/* Search Bar */}
        <div className="row mb-4">
          <div className="col-md-8 col-lg-6 mx-auto">
            <div className="input-group">
              <span className="input-group-text">
                <i className="fas fa-search"></i>
              </span>
              <input
                type="text"
                className="form-control form-control-lg"
                placeholder="Search tips..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  onClick={() => setSearchTerm('')}
                >
                  <i className="fas fa-times"></i>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Category Filter */}
        <div className="row mb-5">
          <div className="col-12">
            <div className="card shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-3">
                  <i className="fas fa-filter me-2"></i>
                  Filter by Category
                </h5>
                <div className="row g-2">
                  {categories.map((category) => (
                    <div key={category.id} className="col-6 col-md-4 col-lg-3">
                      <button
                        className={`btn w-100 py-2 ${
                          activeCategory === category.id
                            ? 'btn-primary'
                            : 'btn-outline-primary'
                        }`}
                        onClick={() => setActiveCategory(category.id)}
                      >
                        <i className={`${category.icon} me-2`}></i>
                        {category.name}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="text-center py-5">
            <div
              className="spinner-border text-primary mb-3"
              role="status"
              style={{ width: '3rem', height: '3rem' }}
            >
              <span className="visually-hidden">Loading...</span>
            </div>
            <h5 className="text-muted">Loading Safety Tips...</h5>
          </div>
        ) : (
          <>
            {/* Tips Grid */}
            <div className="row g-4">
              {filteredTips.map((tip) => (
                <div key={tip._id || tip.id} className="col-md-6 col-lg-4">
                  <div
                    className="card h-100 shadow-sm border-0 tip-card"
                    id={`tip-${tip._id || tip.id}`}
                  >
                    <div className="card-body">
                      <div className="text-center mb-3">
                        <div className="tip-icon bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3">
                          <i className={tip.icon}></i>
                        </div>
                        <h5 className="card-title fw-bold">{tip.title}</h5>
                        <p className="card-text text-muted">
                          {tip.description}
                        </p>
                      </div>

                      <div className="tip-details">
                        <h6 className="fw-semibold mb-2">
                          <i className="fas fa-check-circle text-success me-2"></i>
                          Key Points:
                        </h6>
                        <ul className="list-unstyled">
                          {tip.details.map((detail, index) => (
                            <li key={index} className="mb-2">
                              <i className="fas fa-chevron-right text-primary me-2"></i>
                              <small>{detail}</small>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="card-footer bg-transparent border-0 pt-0">
                      <div className="d-flex justify-content-between align-items-center">
                        <div className="d-flex gap-2">
                          <span className="badge bg-primary">
                            {categories.find((cat) => cat.id === tip.category)
                              ?.name || 'General'}
                          </span>
                        </div>
                        <div className="d-flex gap-1">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            title="Share tip"
                            onClick={() => handleShareTip(tip)}
                          >
                            <i className="fas fa-share-alt"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* No results message */}
            {filteredTips.length === 0 && !loading && (
              <div className="text-center py-5">
                <i className="fas fa-search fa-3x text-muted mb-3"></i>
                <h4 className="text-muted">No tips found</h4>
                <p className="text-muted">
                  {searchTerm
                    ? `No tips match "${searchTerm}". Try a different search term.`
                    : 'Try selecting a different category or check back later.'}
                </p>
                {searchTerm && (
                  <button
                    className="btn btn-primary mt-2"
                    onClick={() => setSearchTerm('')}
                  >
                    Clear Search
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* Call to Action */}
        <div className="row mt-5">
          <div className="col-12">
            <div className="card bg-primary text-white">
              <div className="card-body text-center py-4">
                <h3 className="fw-bold mb-3">
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  Encountered Fraud?
                </h3>
                <p className="lead mb-4">
                  If you&apos;ve been a victim of fraud or encountered
                  suspicious activity, report it immediately.
                </p>
                <div className="d-flex gap-3 justify-content-center flex-wrap">
                  <a href="/register" className="btn btn-light btn-lg">
                    <i className="fas fa-flag me-2"></i>
                    Report Fraud
                  </a>
                  <a
                    href="tel:+233544588204"
                    className="btn btn-outline-light btn-lg"
                  >
                    <i className="fas fa-phone me-2"></i>
                    Emergency Line
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
