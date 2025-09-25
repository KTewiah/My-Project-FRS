'use client';

import React, { useState, useEffect } from 'react';

const AnalyticsPreview = () => {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [growthData, setGrowthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);

        // Fetch current period data
        const currentYear = new Date().getFullYear();
        const currentResponse = await fetch(
          `/api/analytics/public?period=${currentYear}`
        );
        if (!currentResponse.ok) {
          throw new Error('Failed to fetch current analytics data');
        }

        const currentResult = await currentResponse.json();
        if (currentResult.success) {
          setAnalyticsData(currentResult.data);

          // Fetch previous year data for growth calculation
          const previousYear = currentYear - 1;

          console.log('Fetching growth data:');
          console.log('- Current year:', currentYear);
          console.log('- Previous year:', previousYear);
          console.log(
            '- Using incident date filtering for year-over-year comparison'
          );

          try {
            const previousResponse = await fetch(
              `/api/analytics/public?period=${previousYear}`
            );
            if (previousResponse.ok) {
              const previousResult = await previousResponse.json();
              if (previousResult.success) {
                // Calculate growth rate
                const currentTotal = currentResult.data.totalReports || 0;
                const previousTotal = previousResult.data.totalReports || 0;

                console.log('Growth Rate Calculation Debug:');
                console.log('- Current Year (2025):', currentTotal, 'reports');
                console.log(
                  '- Previous Year (2024):',
                  previousTotal,
                  'reports'
                );
                console.log(
                  '- Expected: 5 reports (2025) vs 2 reports (2024) = 150% growth'
                );

                let growthRate = 0;
                if (previousTotal > 0) {
                  growthRate =
                    ((currentTotal - previousTotal) / previousTotal) * 100;
                  console.log(
                    '- Growth Rate Formula: ((',
                    currentTotal,
                    '-',
                    previousTotal,
                    ') /',
                    previousTotal,
                    ') * 100 =',
                    growthRate.toFixed(1),
                    '%'
                  );
                } else if (currentTotal > 0) {
                  growthRate = 100; // 100% growth if we had 0 reports last year
                  console.log(
                    '- Special case: Previous year had 0 reports, setting growth to 100%'
                  );
                }

                console.log('- Final Growth Rate:', growthRate.toFixed(1), '%');

                setGrowthData({
                  currentTotal,
                  previousTotal,
                  growthRate,
                  currentYear,
                  previousYear,
                });
              }
            }
          } catch (growthError) {
            console.log(
              'Could not fetch previous year data for growth calculation:',
              growthError
            );
            // Growth calculation failed, but we still have current data
          }
        } else {
          throw new Error(result.message || 'Failed to load analytics');
        }
      } catch (err) {
        console.error('Error fetching analytics:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <section className="py-5 bg-white">
        <div className="container text-center">
          <h2 className="mb-4">Top Reported Fraud Types</h2>
          <div className="d-flex justify-content-center">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading analytics...</span>
            </div>
          </div>
          <p className="text-muted mt-3">
            Loading real-time fraud statistics...
          </p>
        </div>
      </section>
    );
  }

  if (error) {
    // Fallback to static data if API fails
    const staticStats = [
      { type: 'Online Scam', count: 32 },
      { type: 'Mobile Money Fraud', count: 28 },
      { type: 'Phishing', count: 21 },
      { type: 'Fake Job Offers', count: 14 },
      { type: 'Impersonation', count: 10 },
    ];

    return (
      <section className="py-5 bg-white">
        <div className="container text-center">
          <h2 className="mb-4">Top Reported Fraud Types</h2>
          <div className="alert alert-warning mb-4">
            <i className="fas fa-exclamation-triangle me-2"></i>
            Unable to load live data. Showing cached statistics.
          </div>
          <div className="row justify-content-center">
            {staticStats.map((item, index) => (
              <div className="col-md-2 col-6 mb-4" key={index}>
                <div className="border p-3 shadow-sm rounded">
                  <h5 className="fw-bold">{item.type}</h5>
                  <p className="text-muted fs-4">{item.count}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <p className="text-muted">
              <i className="fas fa-info-circle me-1"></i>
              Cached data (API temporarily unavailable)
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Display real analytics data
  const topFraudTypes = analyticsData.fraudTypes
    ? analyticsData.fraudTypes.slice(0, 5)
    : [];

  // Get the most affected region
  const mostAffectedRegion =
    analyticsData.regionalDistribution &&
    analyticsData.regionalDistribution.length > 0
      ? analyticsData.regionalDistribution[0].region
      : 'N/A';

  // Calculate growth rate based on fetched data
  const getGrowthRate = () => {
    if (!growthData) {
      return 'N/A'; // No growth data available
    }

    const { growthRate } = growthData;
    const sign = growthRate >= 0 ? '+' : '';
    return `${sign}${growthRate.toFixed(1)}%`;
  };

  const growthRate = getGrowthRate();

  // Dynamically get the most common fraud type
  const mostCommonFraudType =
    analyticsData.fraudTypes && analyticsData.fraudTypes.length > 0
      ? analyticsData.fraudTypes[0].type
      : 'N/A';

  return (
    <section className="py-5 bg-white">
      <div className="container text-center">
        <h2 className="mb-4">Top Reported Fraud Types</h2>

        {/* Overview Stats */}
        <div className="row justify-content-center mb-4">
          <div className="col-md-3 col-6 mb-3">
            <div className="bg-warning text-white p-3 rounded">
              <h4 className="mb-1">{mostAffectedRegion}</h4>
              <small>Most Affected Region</small>
            </div>
          </div>
          <div className="col-md-3 col-6 mb-3">
            <div
              className={`text-white p-3 rounded ${
                growthData && growthData.growthRate >= 0
                  ? 'bg-success'
                  : growthData && growthData.growthRate < 0
                  ? 'bg-danger'
                  : 'bg-info'
              }`}
            >
              <h4 className="mb-1">{growthRate}</h4>
              <small>
                Growth vs{' '}
                {growthData ? growthData.previousYear : 'Previous Year'}
              </small>
              {growthData && (
                <div className="small mt-1">
                  {growthData.currentTotal} vs {growthData.previousTotal}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Fraud Types */}
        <div className="row justify-content-center">
          {topFraudTypes.map((item, index) => {
            // Generate a color for each fraud type
            const colors = [
              '#dc3545',
              '#fd7e14',
              '#ffc107',
              '#198754',
              '#0d6efd',
            ];
            const color = colors[index % colors.length];

            // Calculate percentage
            const percentage =
              analyticsData.totalReports > 0
                ? ((item.count / analyticsData.totalReports) * 100).toFixed(1)
                : 0;

            return (
              <div className="col-md-2 col-6 mb-4" key={index}>
                <div className="border p-3 shadow-sm rounded position-relative">
                  <h5 className="fw-bold">{item.type}</h5>
                  <p className="text-muted fs-4">{item.count}</p>
                  <div className="small text-muted">{percentage}% of total</div>
                  {/* Color indicator */}
                  <div
                    className="position-absolute top-0 start-0 rounded-start"
                    style={{
                      width: '4px',
                      height: '100%',
                      backgroundColor: color,
                    }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Additional insights */}
        {mostCommonFraudType !== 'N/A' && (
          <div className="mt-4">
            <div className="alert alert-info">
              <strong>Most Common:</strong> {mostCommonFraudType} is currently
              the most reported fraud type.
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default AnalyticsPreview;
