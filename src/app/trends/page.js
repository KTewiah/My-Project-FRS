'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { analyticsAPI, handleAPIError } from '../../lib/api';

export default function TrendsPage() {
  // STUDY NOTE: State management for real data from API
  const [selectedPeriod, setSelectedPeriod] = useState('2024');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [availableYears, setAvailableYears] = useState(['2024', '2023']);
  const [yearData, setYearData] = useState([]);

  // STUDY NOTE: Generate available years from database
  const fetchAvailableYears = async () => {
    try {
      const response = await fetch('/api/analytics/years');
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data.years.length > 0) {
          const years = result.data.years.map((item) => item.year);
          setAvailableYears(years);
          setYearData(result.data.years);

          // If current selected period is not in available years, set to first available year
          if (!years.includes(selectedPeriod) && selectedPeriod !== 'all') {
            setSelectedPeriod(years[0]);
          }
        } else {
          // Fallback to current year if no data found
          const currentYear = new Date().getFullYear().toString();
          setAvailableYears([currentYear]);
          setYearData([{ year: currentYear, count: 0 }]);
        }
      } else {
        // Fallback years if API fails
        const fallbackYears = getAvailableYears();
        setAvailableYears(fallbackYears);
        setYearData(fallbackYears.map((year) => ({ year, count: 0 })));
      }
    } catch (error) {
      console.error('Error fetching available years:', error);
      // Fallback years if API fails
      const fallbackYears = getAvailableYears();
      setAvailableYears(fallbackYears);
      setYearData(fallbackYears.map((year) => ({ year, count: 0 })));
    }
  };

  // STUDY NOTE: Generate fallback years dynamically
  const getAvailableYears = () => {
    const currentYear = new Date().getFullYear();
    const years = [];

    // Add current year and last few years as fallback
    for (let year = currentYear; year >= currentYear - 3; year--) {
      years.push(year.toString());
    }

    return years;
  };

  // STUDY NOTE: Load real data from analytics API
  useEffect(() => {
    // Initialize available years from database
    fetchAvailableYears();

    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Fetch real data from public trends API (no authentication required)
        const response = await fetch(
          `/api/analytics/trends?period=${selectedPeriod}`
        );

        if (!response.ok) {
          throw new Error('Failed to fetch trends data');
        }

        const result = await response.json();

        if (result.success) {
          // Transform the API response to match expected structure
          const transformedData = {
            totalReports: result.data.overview?.totalReports || 0,
            pendingReports: 0, // Not shown in public data for security
            verifiedReports: result.data.overview?.verifiedReports || 0,
            rejectedReports: 0, // Not shown in public data for security
            totalAmountLost: result.data.overview?.totalLoss || 0,
            avgAmountLost: result.data.overview?.avgLoss || 0,
            growthRate: 0, // Not calculated in public API for simplicity
            fraudByCategory: result.data.fraudByCategory || [],
            fraudByRegion: result.data.fraudByRegion || [],
            reportsOverTime: result.data.reportsOverTime || [],
            recentActivity: [], // Not included in public data for security
            // Add calculated fields
            affectedRegions: result.data.fraudByRegion?.length || 0,
            topFraudType: result.data.fraudByCategory?.[0]?.name || 'N/A',
          };
          setAnalyticsData(transformedData);
        } else {
          throw new Error(result.message || 'Failed to load trends data');
        }
      } catch (err) {
        console.error('Error fetching trends:', err);
        setError(`Failed to load data: ${err.message}`);
        // Fallback to dummy data if API fails
        setAnalyticsData(getFallbackData());
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [selectedPeriod]);

  // STUDY NOTE: Fetch available years when component mounts
  useEffect(() => {
    fetchAvailableYears();
  }, []);

  // STUDY NOTE: Fallback data if real API is not available
  const getFallbackData = () => ({
    totalReports: 248,
    pendingReports: 45,
    verifiedReports: 203,
    affectedRegions: 12,
    topFraudType: 'Mobile Money Fraud',
    growthRate: '+15%',
    totalAmountLost: 125000,
    avgAmountLost: 504,

    fraudByCategory: [
      {
        name: 'Mobile Money Fraud',
        reports: 89,
        percentage: 36,
        color: '#dc3545',
      },
      {
        name: 'Online Shopping Scam',
        reports: 67,
        percentage: 27,
        color: '#fd7e14',
      },
      {
        name: 'Fake Investment',
        reports: 45,
        percentage: 18,
        color: '#ffc107',
      },
      { name: 'Banking Fraud', reports: 28, percentage: 11, color: '#198754' },
      { name: 'Identity Theft', reports: 19, percentage: 8, color: '#0d6efd' },
    ],

    fraudByRegion: [
      { region: 'Greater Accra', reports: 98, percentage: 40 },
      { region: 'Ashanti', reports: 52, percentage: 21 },
      { region: 'Western', reports: 31, percentage: 12 },
      { region: 'Central', reports: 25, percentage: 10 },
      { region: 'Eastern', reports: 20, percentage: 8 },
      { region: 'Northern', reports: 15, percentage: 6 },
      { region: 'Others', reports: 7, percentage: 3 },
    ],

    reportsOverTime: [
      { month: 'Jan', reports: 15 },
      { month: 'Feb', reports: 18 },
      { month: 'Mar', reports: 22 },
      { month: 'Apr', reports: 28 },
      { month: 'May', reports: 25 },
      { month: 'Jun', reports: 32 },
      { month: 'Jul', reports: 35 },
      { month: 'Aug', reports: 29 },
      { month: 'Sep', reports: 31 },
      { month: 'Oct', reports: 27 },
      { month: 'Nov', reports: 23 },
      { month: 'Dec', reports: 20 },
    ],
  });

  // STUDY NOTE: Handle period change
  const handlePeriodChange = (period) => {
    setSelectedPeriod(period);
  };

  // STUDY NOTE: Safety tips data - will be fetched from /api/tips later
  const safetyTips = [
    {
      id: 1,
      icon: 'fas fa-shield-alt',
      title: 'Protect Your OTP',
      description:
        'Never share your OTP or PIN with anyone, including bank representatives.',
      color: 'text-danger',
    },
    {
      id: 2,
      icon: 'fas fa-briefcase',
      title: 'Job Offer Red Flags',
      description:
        'Be cautious of job offers that request payment or personal banking details.',
      color: 'text-warning',
    },
    {
      id: 3,
      icon: 'fas fa-chart-line',
      title: 'Verify Investments',
      description:
        'Always verify investment platforms with official regulatory bodies.',
      color: 'text-success',
    },
  ];

  // STUDY NOTE: Component for rendering statistics cards
  const StatCard = ({ title, value, subtitle, icon, color = 'primary' }) => (
    <div className="col-md-6 col-lg-3 mb-4">
      <div className="card border-0 shadow-sm h-100">
        <div className="card-body text-center">
          <div className={`text-${color} mb-3`}>
            <i className={`${icon} fa-2x`}></i>
          </div>
          <h3 className="fw-bold mb-1">{value}</h3>
          <h6 className="text-muted mb-0">{title}</h6>
          {subtitle && <small className="text-success">{subtitle}</small>}
        </div>
      </div>
    </div>
  );

  // STUDY NOTE: Component for rendering chart bars (simple CSS-based chart)
  const BarChart = ({ data, title }) => (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white">
        <h5 className="mb-0">{title}</h5>
      </div>
      <div className="card-body">
        {data.map((item, index) => (
          <div key={index} className="mb-3">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="fw-medium">{item.name || item.region}</span>
              <span className="text-muted">{item.reports} reports</span>
            </div>
            <div className="progress" style={{ height: '8px' }}>
              <div
                className="progress-bar"
                style={{
                  width: `${item.percentage}%`,
                  backgroundColor: item.color || '#0d6efd',
                }}
              ></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // STUDY NOTE: Component for trend line chart (simplified version)
  const LineChart = ({ data, title }) => (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white">
        <h5 className="mb-0">{title}</h5>
      </div>
      <div className="card-body">
        <div
          className="d-flex align-items-end justify-content-between"
          style={{ height: '200px' }}
        >
          {data.map((item, index) => (
            <div key={index} className="d-flex flex-column align-items-center">
              <div
                className="bg-primary rounded-top"
                style={{
                  width: '20px',
                  height: `${
                    (item.reports / Math.max(...data.map((d) => d.reports))) *
                    160
                  }px`,
                  minHeight: '10px',
                }}
              ></div>
              <small className="text-muted mt-2">{item.month}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // STUDY NOTE: Component for top fraud categories
  const TopCategoryCard = ({ category, rank }) => (
    <div className="col-md-4 mb-4">
      <div className="card border-0 shadow-sm h-100">
        <div className="card-body text-center">
          <div className="position-relative mb-3">
            <span className="badge bg-danger position-absolute top-0 start-0">
              #{rank}
            </span>
            <i className="fas fa-exclamation-triangle fa-3x text-warning"></i>
          </div>
          <h6 className="fw-bold">{category.name}</h6>
          <p className="text-muted mb-2">{category.reports} reports</p>
          <div className="progress" style={{ height: '4px' }}>
            <div
              className="progress-bar bg-danger"
              style={{ width: `${category.percentage}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );

  // STUDY NOTE: Component for safety tip cards
  const TipCard = ({ tip }) => (
    <div className="col-md-4 mb-4">
      <div className="card border-0 shadow-sm h-100">
        <div className="card-body text-center">
          <div className="mb-3">
            <i className={`${tip.icon} fa-2x ${tip.color}`}></i>
          </div>
          <h6 className="fw-bold mb-2">{tip.title}</h6>
          <p className="text-muted small mb-0">{tip.description}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="container-fluid bg-light min-vh-100"
      style={{ marginTop: '85px', paddingTop: '2rem', paddingBottom: '2rem' }}
    >
      <div className="container">
        {/* Header Section */}
        <div className="text-center mb-5">
          <h1 className="display-4 fw-bold text-dark mb-3">
            {/* <i className="fas fa-chart-bar text-primary me-3"></i> */}
            Fraud Trends in Ghana
          </h1>
          <p className="lead text-muted mb-4">
            Track fraud patterns, regional hotspots, and stay informed with
            real-time analytics
          </p>

          {/* STUDY NOTE: Period selector for filtering functionality */}
          <div className="d-flex justify-content-center align-items-center gap-3">
            <label className="form-label mb-0 fw-medium">View Data For:</label>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: '150px' }}
              value={selectedPeriod}
              onChange={(e) => handlePeriodChange(e.target.value)}
              disabled={loading}
            >
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
              <option value="all">All Time</option>
            </select>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3 text-muted">Loading analytics data...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="alert alert-danger" role="alert">
            <i className="fas fa-exclamation-triangle me-2"></i>
            {error}
            <button
              className="btn btn-outline-danger btn-sm ms-3"
              onClick={() => handlePeriodChange(selectedPeriod)}
            >
              Retry
            </button>
          </div>
        )}

        {/* Content - Show only when data is loaded */}
        {!loading && !error && analyticsData && (
          <>
            {/* Quick Stats Summary */}
            <div className="row justify-content-center mb-5">
              <StatCard
                title="Total Reports"
                value={analyticsData.totalReports}
                subtitle={analyticsData.growthRate + ' this year'}
                icon="fas fa-chart-line"
                color="primary"
              />
              <StatCard
                title="Affected Regions"
                value={analyticsData.affectedRegions}
                subtitle="Out of 16 regions"
                icon="fas fa-map-marker-alt"
                color="warning"
              />
              <StatCard
                title="Amount Lost"
                value={`₵${
                  analyticsData.totalAmountLost
                    ? (analyticsData.totalAmountLost / 1000).toFixed(0) + 'K'
                    : '0'
                }`}
                subtitle={`₵${analyticsData.avgAmountLost || 0} average`}
                icon="fas fa-money-bill-wave"
                color="danger"
              />
            </div>

            {/* Charts Section */}
            <div className="row mb-5">
              {/* Fraud by Category Chart */}
              <div className="col-lg-6 mb-4">
                <BarChart
                  data={analyticsData.fraudByCategory}
                  title=" Reports by Fraud Category"
                />
              </div>

              {/* Fraud by Region Chart */}
              <div className="col-lg-6 mb-4">
                <BarChart
                  data={analyticsData.fraudByRegion}
                  title=" Reports by Region"
                />
              </div>
            </div>

            {/* Incidents Over Time */}
            <div className="row mb-5">
              <div className="col-12">
                <LineChart
                  data={analyticsData.reportsOverTime}
                  title={`📈 Fraud Incidents Over Time (${
                    selectedPeriod === 'all' ? 'All Time' : selectedPeriod
                  })`}
                />
              </div>
            </div>

            {/* Top 3 Fraud Categories */}
            <div className="mb-5">
              <h3 className="text-center mb-4"> Top 3 Fraud Categories</h3>
              <div className="row">
                {analyticsData.fraudByCategory
                  .slice(0, 3)
                  .map((category, index) => (
                    <TopCategoryCard
                      key={category.name}
                      category={category}
                      rank={index + 1}
                    />
                  ))}
              </div>
            </div>

            {/* Safety Tips Section */}
            <div className="mb-5">
              <h3 className="text-center mb-4">🛡️ Stay Safe: Essential Tips</h3>
              <div className="row">
                {safetyTips.map((tip) => (
                  <TipCard key={tip.id} tip={tip} />
                ))}
              </div>
            </div>

            {/* Call to Action */}
            <div className="text-center mb-5">
              <div className="card border-0 shadow-sm bg-primary text-white">
                <div className="card-body py-5">
                  <h4 className="mb-3">Help Us Fight Fraud Together</h4>
                  <p className="lead mb-4">
                    Report suspicious activities and help protect your community
                  </p>
                  <div className="d-flex justify-content-center gap-3">
                    <Link href="/report" className="btn btn-light btn-lg">
                      <i className="fas fa-plus me-2"></i>
                      Report Fraud
                    </Link>
                    <Link href="/tips" className="btn btn-outline-light btn-lg">
                      <i className="fas fa-lightbulb me-2"></i>
                      Safety Tips
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Info */}
            <div className="text-center">
              <p className="text-muted">
                {analyticsData.dataSource ? (
                  <>
                    <a href="/tips" className="text-decoration-none">
                      View All Tips
                    </a>
                  </>
                ) : error ? (
                  <>
                    <i className="fas fa-exclamation-triangle me-1 text-warning"></i>
                    Using cached data (API unavailable) • Last update:{' '}
                    {new Date().toLocaleDateString()} •{' '}
                    <a href="/tips" className="text-decoration-none">
                      View All Tips
                    </a>
                  </>
                ) : (
                  <>
                    Data updated daily • Last update:{' '}
                    {new Date().toLocaleDateString()} •{' '}
                    <a href="/tips" className="text-decoration-none">
                      View All Tips
                    </a>
                  </>
                )}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
