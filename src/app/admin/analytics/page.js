'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { withAdminAuth } from '../../../components/AdminProtectedRoute';
import { useAdminAuth } from '../../../contexts/AdminAuthContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

function AdminAnalyticsContent() {
  const { adminFetch } = useAdminAuth();
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(
    new Date().getFullYear().toString()
  );
  const [selectedRegion, setSelectedRegion] = useState('all');

  const periods = [
    { value: '2024', label: '2024' },
    { value: '2023', label: '2023' },
    { value: '2022', label: '2022' },
    { value: 'all', label: 'All Time' },
  ];

  const ghanaRegions = [
    'Greater Accra',
    'Ashanti',
    'Western',
    'Western North',
    'Central',
    'Eastern',
    'Northern',
    'Upper East',
    'Upper West',
    'Volta',
    'Oti',
    'Brong Ahafo',
    'Ahafo',
    'Bono East',
    'North East',
    'Savannah',
  ];

  useEffect(() => {
    fetchAnalytics();
  }, [selectedPeriod, selectedRegion]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('📊 Fetching analytics data...');

      const params = new URLSearchParams();
      params.append('period', selectedPeriod);
      if (selectedRegion !== 'all') {
        params.append('region', selectedRegion);
      }

      console.log('📤 Request URL:', `/api/analytics?${params}`);

      // Retry logic for network issues
      let attempts = 0;
      const maxAttempts = 3;
      let lastError;

      while (attempts < maxAttempts) {
        try {
          const response = await adminFetch(`/api/analytics?${params}`);
          console.log('📡 Response status:', response.status);

          if (response.ok) {
            const result = await response.json();
            console.log('📊 Analytics result:', result);
            if (result.success) {
              console.log('✅ Setting analytics data:', result.data);
              setAnalyticsData(result.data);
              setError(null); // Clear any previous errors
              console.log('📊 Analytics data set successfully!');
              return; // Success, exit the retry loop
            } else {
              throw new Error(result.message || 'Failed to fetch analytics');
            }
          } else {
            const errorData = await response.json().catch(() => ({}));
            console.error('❌ Error response:', errorData);

            // If it's a 401 error, it might be an auth issue
            if (response.status === 401) {
              throw new Error(
                'Authentication expired. Please refresh the page and try again.'
              );
            }

            throw new Error(
              errorData.message ||
                `HTTP ${response.status}: Failed to fetch analytics`
            );
          }
        } catch (err) {
          lastError = err;
          attempts++;
          console.error(`❌ Attempt ${attempts} failed:`, err.message);

          // If this isn't the last attempt and it's a network error, wait and retry
          if (
            attempts < maxAttempts &&
            (err.message.includes('fetch') ||
              err.message.includes('network') ||
              err.message.includes('timeout') ||
              err.message.includes('unreachable'))
          ) {
            console.log(
              `🔄 Retrying in 2 seconds... (attempt ${
                attempts + 1
              }/${maxAttempts})`
            );
            await new Promise((resolve) => setTimeout(resolve, 2000));
            continue;
          }

          // If it's not a retryable error or we've exhausted attempts, break
          break;
        }
      }

      // If we get here, all attempts failed
      throw lastError;
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError(err.message);
      // Show error message instead of fallback data
      setAnalyticsData(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div
        className="container-fluid bg-light min-vh-100"
        style={{ marginTop: '85px', paddingTop: '2rem' }}
      >
        <div className="container-xxl">
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading analytics...</span>
            </div>
            <p className="text-muted mt-2">Loading analytics data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!loading && error) {
    return (
      <div
        className="container-fluid bg-light min-vh-100"
        style={{ marginTop: '85px', paddingTop: '2rem' }}
      >
        <div className="container-xxl">
          <div className="text-center py-5">
            <div className="alert alert-danger">
              <h4 className="alert-heading">
                <i className="fas fa-exclamation-triangle me-2"></i>
                Unable to Load Analytics
              </h4>
              <p className="mb-3">
                {error || 'Failed to fetch analytics data'}
              </p>

              {/* Show specific guidance based on error type */}
              {error?.includes('Authentication') && (
                <div className="alert alert-warning mt-3">
                  <small>
                    <i className="fas fa-info-circle me-1"></i>
                    Your session may have expired. Please refresh the page and
                    try again.
                  </small>
                </div>
              )}

              {error?.includes('unreachable') && (
                <div className="alert alert-info mt-3">
                  <small>
                    <i className="fas fa-wifi me-1"></i>
                    This appears to be a network connectivity issue. Please
                    check your internet connection.
                  </small>
                </div>
              )}

              <div className="mt-3">
                <button
                  className="btn btn-primary me-2"
                  onClick={fetchAnalytics}
                >
                  <i className="fas fa-sync-alt me-2"></i>
                  Try Again
                </button>
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => window.location.reload()}
                >
                  <i className="fas fa-refresh me-2"></i>
                  Refresh Page
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Debug logging to check state
  console.log('🔍 Analytics component state:', {
    loading,
    error,
    analyticsData: analyticsData ? 'Data present' : 'No data',
    dataKeys: analyticsData ? Object.keys(analyticsData) : 'N/A',
  });

  // Handle case where data is null but no error
  if (!loading && !error && !analyticsData) {
    return (
      <div
        className="container-fluid bg-light min-vh-100"
        style={{ marginTop: '85px', paddingTop: '2rem' }}
      >
        <div className="container-xxl">
          <div className="text-center py-5">
            <div className="alert alert-warning">
              <h4 className="alert-heading">
                <i className="fas fa-chart-bar me-2"></i>
                No Data Available
              </h4>
              <p className="mb-3">
                No analytics data found for the selected period.
              </p>
              <button className="btn btn-primary" onClick={fetchAnalytics}>
                <i className="fas fa-sync-alt me-2"></i>
                Refresh Data
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  // Chart configurations
  const lineChartData = {
    labels: analyticsData?.reportsOverTime?.map((item) => item.period) || [],
    datasets: [
      {
        label: 'Fraud Reports',
        data: analyticsData?.reportsOverTime?.map((item) => item.count) || [],
        borderColor: '#3498db',
        backgroundColor: 'rgba(52, 152, 219, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#3498db',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
      },
    ],
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          color: '#6c757d',
        },
        grid: {
          color: 'rgba(0,0,0,0.1)',
        },
      },
      x: {
        ticks: {
          color: '#6c757d',
        },
        grid: {
          display: false,
        },
      },
    },
  };

  const doughnutChartData = {
    labels: analyticsData?.fraudByCategory?.map((item) => item.name) || [],
    datasets: [
      {
        data: analyticsData?.fraudByCategory?.map((item) => item.count) || [],
        backgroundColor: [
          '#FF6384',
          '#36A2EB',
          '#FFCE56',
          '#4BC0C0',
          '#9966FF',
          '#FF9F40',
          '#FF6384',
          '#C9CBCF',
        ],
        borderWidth: 0,
        hoverOffset: 10,
      },
    ],
  };

  const doughnutChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    cutout: '60%',
  };

  const barChartData = {
    labels: analyticsData?.fraudByRegion?.map((item) => item.region) || [],
    datasets: [
      {
        label: 'Reports',
        data: analyticsData?.fraudByRegion?.map((item) => item.count) || [],
        backgroundColor: '#34495e',
        borderRadius: 4,
        borderSkipped: false,
      },
    ],
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          color: '#6c757d',
        },
        grid: {
          color: 'rgba(0,0,0,0.1)',
        },
      },
      x: {
        ticks: {
          color: '#6c757d',
          maxRotation: 45,
        },
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <div
      className="container-fluid bg-light min-vh-100"
      style={{ marginTop: '85px', paddingTop: '2rem', paddingBottom: '2rem' }}
    >
      <div className="container-xxl">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1 className="display-5 fw-bold text-dark">
            <i className="fas fa-chart-bar text-warning me-3"></i>
            Analytics Overview
          </h1>
          <Link href="/admin" className="btn btn-outline-secondary">
            <i className="fas fa-arrow-left me-2"></i>
            Back to Dashboard
          </Link>
        </div>

        {/* Filters */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <div className="row g-3">
              <div className="col-md-3">
                <label className="form-label fw-bold">Time Period</label>
                <select
                  className="form-select"
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                >
                  {periods.map((period) => (
                    <option key={period.value} value={period.value}>
                      {period.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label fw-bold">Region</label>
                <select
                  className="form-select"
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                >
                  <option value="all">All Regions</option>
                  {ghanaRegions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-md-3">
                <label className="form-label fw-bold">Actions</label>
                <div>
                  <button
                    className="btn btn-outline-primary"
                    onClick={fetchAnalytics}
                    disabled={loading}
                  >
                    <i
                      className={`fas ${
                        loading ? 'fa-spinner fa-spin' : 'fa-sync-alt'
                      } me-2`}
                    ></i>
                    Refresh Data
                  </button>
                </div>
                {analyticsData?.generatedAt && (
                  <small className="text-muted mt-1 d-block">
                    Last updated:{' '}
                    {new Date(analyticsData.generatedAt).toLocaleString()}
                  </small>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Key Metrics */}

        <div className="row mb-4">
          <div className="col-lg-3 col-md-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="d-flex align-items-center">
                  <div className="flex-grow-1">
                    <h3 className="fw-bold text-primary mb-1">
                      {formatNumber(analyticsData?.overview?.totalReports || 0)}
                    </h3>
                    <p className="text-muted mb-0 small">Total Reports</p>
                    <small className="text-success">
                      <i className="fas fa-arrow-up me-1"></i>
                      {analyticsData?.overview?.changeFromPrevious?.reports ||
                        '+0%'}{' '}
                      vs last period
                    </small>
                  </div>
                  <div className="text-primary">
                    <i className="fas fa-file-alt fa-2x"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-3 col-md-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="d-flex align-items-center">
                  <div className="flex-grow-1">
                    <h3 className="fw-bold text-warning mb-1">
                      {formatNumber(
                        analyticsData?.overview?.pendingReports || 0
                      )}
                    </h3>
                    <p className="text-muted mb-0 small">Pending Review</p>
                    <small className="text-muted">
                      {analyticsData?.overview?.totalReports > 0
                        ? Math.round(
                            (analyticsData.overview.pendingReports /
                              analyticsData.overview.totalReports) *
                              100
                          )
                        : 0}
                      % of total reports
                    </small>
                  </div>
                  <div className="text-warning">
                    <i className="fas fa-clock fa-2x"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-3 col-md-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="d-flex align-items-center">
                  <div className="flex-grow-1">
                    <h3 className="fw-bold text-success mb-1">
                      {formatNumber(
                        analyticsData?.overview?.verifiedReports || 0
                      )}
                    </h3>
                    <p className="text-muted mb-0 small">Verified Reports</p>
                    <small className="text-muted">
                      {analyticsData?.overview?.totalReports > 0
                        ? Math.round(
                            (analyticsData.overview.verifiedReports /
                              analyticsData.overview.totalReports) *
                              100
                          )
                        : 0}
                      % verification rate
                    </small>
                  </div>
                  <div className="text-success">
                    <i className="fas fa-check-circle fa-2x"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-3 col-md-6 mb-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <div className="d-flex align-items-center">
                  <div className="flex-grow-1">
                    <h3 className="fw-bold text-danger mb-1">
                      {formatCurrency(analyticsData?.overview?.totalLoss || 0)}
                    </h3>
                    <p className="text-muted mb-0 small">Total Amount Lost</p>
                    <small className="text-muted">
                      Avg:{' '}
                      {formatCurrency(analyticsData?.overview?.avgLoss || 0)}{' '}
                      per case
                    </small>
                  </div>
                  <div className="text-danger">
                    <i className="fas fa-money-bill-wave fa-2x"></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row 1 */}
        <div className="row mb-4">
          {/* Fraud Trends Chart */}
          <div className="col-lg-8 mb-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-primary text-white">
                <h5 className="mb-0">
                  <i className="fas fa-chart-line me-2"></i>
                  Fraud Incidents Trend ({analyticsData?.period})
                </h5>
              </div>
              <div className="card-body">
                {analyticsData?.reportsOverTime &&
                analyticsData.reportsOverTime.length > 0 ? (
                  <div style={{ height: '300px' }}>
                    <Line data={lineChartData} options={lineChartOptions} />
                  </div>
                ) : (
                  <div
                    className="text-center text-muted py-5"
                    style={{ height: '300px' }}
                  >
                    <i className="fas fa-chart-line fa-3x mb-3 opacity-50"></i>
                    <h6>No trend data available</h6>
                    <p className="small">
                      Data will appear here once fraud incidents are reported
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Fraud Types Distribution */}
          <div className="col-lg-4 mb-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-info text-white">
                <h5 className="mb-0">
                  <i className="fas fa-chart-pie me-2"></i>
                  Fraud Types Distribution
                </h5>
              </div>
              <div className="card-body">
                {analyticsData?.fraudByCategory &&
                analyticsData.fraudByCategory.length > 0 ? (
                  <div style={{ height: '200px' }} className="mb-3">
                    <Doughnut
                      data={doughnutChartData}
                      options={doughnutChartOptions}
                    />
                  </div>
                ) : (
                  <div
                    className="text-center text-muted py-4"
                    style={{ height: '200px' }}
                  >
                    <i className="fas fa-chart-pie fa-3x mb-3 opacity-50"></i>
                    <h6>No category data available</h6>
                    <p className="small">
                      Categories will appear when reports are submitted
                    </p>
                  </div>
                )}
                <div className="mt-3">
                  {analyticsData?.fraudByCategory &&
                  analyticsData.fraudByCategory.length > 0 ? (
                    analyticsData.fraudByCategory
                      .slice(0, 4)
                      .map((item, index) => (
                        <div
                          key={index}
                          className="d-flex align-items-center mb-2"
                        >
                          <div
                            className="me-2"
                            style={{
                              width: '12px',
                              height: '12px',
                              backgroundColor: item.color,
                              borderRadius: '2px',
                            }}
                          ></div>
                          <small className="flex-grow-1">{item.name}</small>
                          <small className="fw-bold">{item.percentage}%</small>
                        </div>
                      ))
                  ) : (
                    <div className="text-center text-muted py-3">
                      <i className="fas fa-chart-pie fa-2x mb-2 opacity-50"></i>
                      <div>No fraud category data available</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="row mb-4">
          {/* Regional Distribution */}
          <div className="col-lg-8 mb-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-success text-white">
                <h5 className="mb-0">
                  <i className="fas fa-map-marker-alt me-2"></i>
                  Reports by Region
                </h5>
              </div>
              <div className="card-body">
                {analyticsData?.fraudByRegion &&
                analyticsData.fraudByRegion.length > 0 ? (
                  <div style={{ height: '300px' }}>
                    <Bar data={barChartData} options={barChartOptions} />
                  </div>
                ) : (
                  <div
                    className="text-center text-muted py-5"
                    style={{ height: '300px' }}
                  >
                    <i className="fas fa-map-marker-alt fa-3x mb-3 opacity-50"></i>
                    <h6>No regional data available</h6>
                    <p className="small">
                      Regional distribution will show when reports are submitted
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Key Insights */}
          <div className="col-lg-4 mb-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-warning text-white">
                <h5 className="mb-0">
                  <i className="fas fa-lightbulb me-2"></i>
                  Key Insights
                </h5>
              </div>
              <div className="card-body">
                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded">
                    <div>
                      <div className="text-muted small">Most Common Fraud</div>
                      <div className="fw-bold text-danger">
                        {analyticsData?.fraudByCategory?.[0]?.name || 'N/A'}
                      </div>
                    </div>
                    <i className="fas fa-exclamation-triangle fa-2x text-danger"></i>
                  </div>
                </div>

                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded">
                    <div>
                      <div className="text-muted small">Affected Regions</div>
                      <div className="fw-bold text-info">
                        {analyticsData?.fraudByRegion?.length || 0} of 16
                      </div>
                    </div>
                    <i className="fas fa-map fa-2x text-info"></i>
                  </div>
                </div>

                <div className="mb-3">
                  <div className="d-flex justify-content-between align-items-center p-3 bg-light rounded">
                    <div>
                      <div className="text-muted small">
                        Recent Activity (30 days)
                      </div>
                      <div className="fw-bold text-primary">
                        {analyticsData?.recentActivity?.length || 0} reports
                      </div>
                    </div>
                    <i className="fas fa-calendar fa-2x text-primary"></i>
                  </div>
                </div>

                <div className="p-3 bg-light rounded">
                  <div className="text-muted small">Processing Rate</div>
                  <div className="fw-bold text-success">
                    {analyticsData?.overview?.totalReports > 0
                      ? Math.round(
                          ((analyticsData.overview.verifiedReports || 0) /
                            analyticsData.overview.totalReports) *
                            100
                        )
                      : 0}
                    % reports verified
                  </div>
                  <div className="progress mt-2" style={{ height: '6px' }}>
                    <div
                      className="progress-bar bg-success"
                      style={{
                        width: `${
                          analyticsData?.overview?.totalReports > 0
                            ? Math.round(
                                ((analyticsData.overview.verifiedReports || 0) /
                                  analyticsData.overview.totalReports) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Export the component wrapped with admin authentication
export default withAdminAuth(AdminAnalyticsContent);
