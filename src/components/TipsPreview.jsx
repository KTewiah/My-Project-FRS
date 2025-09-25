'use client';

import { useState, useEffect } from 'react';
import { tipsAPI, handleAPIError } from '../lib/api';
import Link from 'next/link';

const TipsPreview = ({
  limit = 3,
  category = null,
  showHeader = true,
  sectionStyle = false,
}) => {
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Static fallback tips
  const staticTips = [
    {
      id: 1,
      icon: 'fas fa-shield-alt',
      title: 'Protect Your OTP',
      description:
        'Never share your OTP or PIN with anyone, including bank representatives.',
      category: 'banking',
      priority: 'high',
    },
    {
      id: 2,
      icon: 'fas fa-briefcase',
      title: 'Job Offer Red Flags',
      description:
        'Be cautious of job offers that request payment or personal banking details.',
      category: 'online',
      priority: 'medium',
    },
    {
      id: 3,
      icon: 'fas fa-chart-line',
      title: 'Verify Investments',
      description:
        'Always verify investment platforms with official regulatory bodies.',
      category: 'investment',
      priority: 'high',
    },
  ];

  useEffect(() => {
    fetchTips();
  }, [category, limit]);

  const fetchTips = async () => {
    try {
      setLoading(true);
      setError(null);

      let attempts = 0;
      const maxAttempts = 2;

      while (attempts < maxAttempts) {
        try {
          const response = await tipsAPI.getTips(category, { limit });
          console.log('TipsPreview API response:', response);

          if (response.success) {
            setTips(response.data.tips.slice(0, limit));
            return;
          } else {
            throw new Error(response.message || 'Failed to fetch tips');
          }
        } catch (attemptError) {
          console.error('TipsPreview API error:', attemptError);
          attempts++;
          if (attempts >= maxAttempts) {
            throw attemptError;
          }
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
    } catch (err) {
      console.error('Error fetching tips preview (outer catch):', err);
      setError(handleAPIError(err));
      setTips(staticTips.slice(0, limit));
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'text-danger';
      case 'medium':
        return 'text-warning';
      case 'low':
        return 'text-secondary';
      default:
        return 'text-primary';
    }
  };

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading tips...</span>
        </div>
      </div>
    );
  }

  const content = (
    <div className={sectionStyle ? 'container' : ''}>
      {showHeader && (
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h3>
            <i className="fas fa-lightbulb text-warning me-2"></i>
            Safety Tips
          </h3>
          <Link href="/tips" className="btn btn-outline-primary btn-sm">
            <i className="fas fa-arrow-right me-1"></i>
            View All Tips
          </Link>
        </div>
      )}

      {sectionStyle && <h2 className="text-center mb-4">Safety Tips</h2>}

      {error && (
        <div className="alert alert-warning mb-3">
          <i className="fas fa-exclamation-triangle me-2"></i>
          {error} (Showing cached tips)
        </div>
      )}

      <div className="row g-3">
        {tips.map((tip) => (
          <div
            key={tip._id || tip.id}
            className={sectionStyle ? 'col-md-4 mb-4' : 'col-lg-4 col-md-6'}
          >
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body">
                {sectionStyle ? (
                  // Original layout for section style
                  <>
                    <h5 className="card-title">{tip.title}</h5>
                    <p className="card-text text-muted">{tip.description}</p>
                  </>
                ) : (
                  // Enhanced layout for component style
                  <div className="d-flex align-items-start">
                    <div
                      className={`${getPriorityColor(tip.priority)} me-3`}
                      style={{ fontSize: '2rem' }}
                    >
                      <i className={tip.icon}></i>
                    </div>
                    <div className="flex-grow-1">
                      <h6 className="card-title fw-bold mb-1">{tip.title}</h6>
                      <p className="card-text text-muted small mb-2">
                        {tip.description}
                      </p>
                      <div className="d-flex justify-content-between align-items-center">
                        <span className="badge bg-primary small">
                          {tip.category
                            ? tip.category.charAt(0).toUpperCase() +
                              tip.category.slice(1)
                            : 'General'}
                        </span>
                        {tip.priority && (
                          <span
                            className={`badge ${
                              tip.priority === 'high'
                                ? 'bg-danger'
                                : tip.priority === 'medium'
                                ? 'bg-warning'
                                : 'bg-secondary'
                            } small`}
                          >
                            {tip.priority}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {!sectionStyle && (
                <div className="card-footer bg-transparent border-0 pt-0 pb-3">
                  <Link
                    href="/tips"
                    className="btn btn-outline-primary btn-sm w-100"
                  >
                    <i className="fas fa-arrow-right me-1"></i>
                    Read More
                  </Link>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {sectionStyle && (
        <div className="text-center mt-4">
          <Link href="/tips" className="btn btn-outline-primary">
            View All Tips
          </Link>
        </div>
      )}

      {tips.length === 0 && !loading && (
        <div className="text-center py-4">
          <i className="fas fa-shield-alt fa-2x text-muted mb-2"></i>
          <p className="text-muted">No tips available at the moment</p>
        </div>
      )}
    </div>
  );

  if (sectionStyle) {
    return <section className="py-5 bg-light">{content}</section>;
  }

  return content;
};

export default TipsPreview;
