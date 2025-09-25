'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAdminAuth } from '../../contexts/AdminAuthContext';
import { withAdminAuth } from '../../components/AdminProtectedRoute';
import { adminFetch } from '../../lib/adminUtils';

function AdminDashboardContent() {
  // Get admin info from context
  const { admin } = useAdminAuth();

  // State for API data
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // STUDY NOTE: Load real data from API on component mount with optimized loading
  useEffect(() => {
    // Set fallback data immediately for instant loading
    setDashboardData(getFallbackData());
    setLoading(false);

    const loadData = async () => {
      setError(null);

      try {
        // Load analytics first (usually faster), then reports using admin authentication
        const [analyticsResponse, reportsResponse] = await Promise.allSettled([
          adminFetch('/api/analytics').then((res) => res.json()),
          adminFetch('/api/reports?limit=5&status=all').then((res) =>
            res.json()
          ),
        ]);

        // Handle responses - even if one fails, use what we can get
        let dashboardDataResult = {
          overview: {
            totalReports: 0,
            pendingReports: 0,
            verifiedReports: 0,
            tipsPosted: 32,
          },
          latestReports: [],
          analytics: null,
        };

        // Process analytics if successful
        if (
          analyticsResponse.status === 'fulfilled' &&
          analyticsResponse.value.success
        ) {
          dashboardDataResult.overview = {
            totalReports: analyticsResponse.value.data.totalReports || 0,
            pendingReports: analyticsResponse.value.data.pendingReports || 0,
            verifiedReports: analyticsResponse.value.data.verifiedReports || 0,
            tipsPosted: 32,
          };
          dashboardDataResult.analytics = analyticsResponse.value.data;
        }

        // Process reports if successful
        if (
          reportsResponse.status === 'fulfilled' &&
          reportsResponse.value.success
        ) {
          dashboardDataResult.latestReports =
            reportsResponse.value.data.reports || [];
        }

        // Set data immediately - show what we have
        setDashboardData(dashboardDataResult);

        // If both failed, use fallback data
        if (
          analyticsResponse.status === 'rejected' &&
          reportsResponse.status === 'rejected'
        ) {
          console.warn('Both API calls failed, using fallback data');
          setDashboardData(getFallbackData());
          setError('Unable to connect to server. Showing offline data.');
        }
      } catch (error) {
        console.error('Error loading dashboard data:', error);
        setError('Unable to load fresh data. Showing cached data.');
        // Keep the fallback data that was already set
      }
    };

    // Load fresh data in background
    loadData();
  }, []);

  // STUDY NOTE: Fallback dummy data if API is not available
  const getFallbackData = () => ({
    overview: {
      totalReports: 248,
      pendingReports: 45,
      verifiedReports: 203,
      tipsPosted: 32,
    },

    latestReports: [
      {
        id: 'FR001',
        reporterName: 'Kwame Asante',
        fraudType: 'Mobile Money Fraud',
        region: 'Greater Accra',
        date: '2024-07-15',
        status: 'pending',
        description:
          'Received fake SMS asking for mobile money PIN verification...',
      },
      {
        id: 'FR002',
        reporterName: 'Ama Osei',
        fraudType: 'Online Shopping Scam',
        region: 'Ashanti',
        date: '2024-07-14',
        status: 'verified',
        description:
          'Ordered items online but never received them after payment...',
      },
      {
        id: 'FR003',
        reporterName: 'Kojo Mensah',
        fraudType: 'Fake Investment',
        region: 'Western',
        date: '2024-07-13',
        status: 'pending',
        description: 'Promised high returns on cryptocurrency investment...',
      },
    ],
  });

  // STUDY NOTE: Handle refresh data with improved error handling and faster loading
  const refreshData = async () => {
    setLoading(true);
    setError(null);

    try {
      const [analyticsResponse, reportsResponse] = await Promise.allSettled([
        adminFetch('/api/analytics').then((res) => res.json()),
        adminFetch('/api/reports?limit=5&status=all').then((res) => res.json()),
      ]);

      let dashboardDataResult = {
        overview: {
          totalReports: 0,
          pendingReports: 0,
          verifiedReports: 0,
          tipsPosted: 32,
        },
        latestReports: [],
        analytics: null,
      };

      // Process analytics if successful
      if (
        analyticsResponse.status === 'fulfilled' &&
        analyticsResponse.value.success
      ) {
        dashboardDataResult.overview = {
          totalReports: analyticsResponse.value.data.totalReports || 0,
          pendingReports: analyticsResponse.value.data.pendingReports || 0,
          verifiedReports: analyticsResponse.value.data.verifiedReports || 0,
          tipsPosted: 32,
        };
        dashboardDataResult.analytics = analyticsResponse.value.data;
      }

      // Process reports if successful
      if (
        reportsResponse.status === 'fulfilled' &&
        reportsResponse.value.success
      ) {
        dashboardDataResult.latestReports =
          reportsResponse.value.data.reports || [];
      }

      setDashboardData(dashboardDataResult);

      // Show success message if at least one API worked
      if (
        analyticsResponse.status === 'fulfilled' ||
        reportsResponse.status === 'fulfilled'
      ) {
        console.log('Data refreshed successfully');
      } else {
        setError('Unable to refresh data from server');
      }
    } catch (error) {
      console.error('Error refreshing data:', error);
      setError('Failed to refresh data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // STUDY NOTE: PDF generation function - downloads complete database records
  const generatePDF = async () => {
    try {
      // Show loading state
      setLoading(true);
      setError(null);

      // Import jsPDF dynamically to avoid SSR issues
      const jsPDF = (await import('jspdf')).default;
      const doc = new jsPDF();

      // STUDY NOTE: Fetch all reports from database
      console.log('Fetching all reports from database...');
      const allReportsResponse = await adminFetch(
        '/api/reports?limit=1000&status=all'
      );
      const allReportsData = await allReportsResponse.json();

      if (!allReportsData.success) {
        throw new Error('Failed to fetch reports from database');
      }

      const allReports = allReportsData.data || [];
      console.log(`Retrieved ${allReports.length} reports from database`);

      // STUDY NOTE: PDF Document Structure
      const currentDate = new Date().toLocaleDateString();
      const currentTime = new Date().toLocaleTimeString();

      // Header
      doc.setFontSize(20);
      doc.setTextColor(40);
      doc.text('Fraud Reporting System - Complete Database Export', 20, 20);

      doc.setFontSize(12);
      doc.setTextColor(100);
      doc.text(`Generated on: ${currentDate} at ${currentTime}`, 20, 30);
      doc.text(`Total Records: ${allReports.length}`, 20, 40);

      let yPosition = 55;

      // Database Statistics
      doc.setFontSize(16);
      doc.setTextColor(40);
      doc.text('Database Overview', 20, yPosition);
      yPosition += 15;

      // Calculate statistics from actual database records
      const statusCounts = allReports.reduce((acc, report) => {
        acc[report.status] = (acc[report.status] || 0) + 1;
        return acc;
      }, {});

      const typeCounts = allReports.reduce((acc, report) => {
        acc[report.fraudType] = (acc[report.fraudType] || 0) + 1;
        return acc;
      }, {});

      const regionCounts = allReports.reduce((acc, report) => {
        acc[report.region] = (acc[report.region] || 0) + 1;
        return acc;
      }, {});

      doc.setFontSize(12);
      doc.text('Status Distribution:', 20, yPosition);
      yPosition += 8;
      Object.entries(statusCounts).forEach(([status, count]) => {
        doc.text(`  ${status}: ${count} reports`, 25, yPosition);
        yPosition += 6;
      });

      yPosition += 5;
      doc.text('Fraud Type Distribution:', 20, yPosition);
      yPosition += 8;
      Object.entries(typeCounts).forEach(([type, count]) => {
        doc.text(`  ${type}: ${count} reports`, 25, yPosition);
        yPosition += 6;
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 20;
        }
      });

      // Add new page for detailed records table
      doc.addPage();
      yPosition = 20;

      // Table Header
      doc.setFontSize(16);
      doc.setTextColor(40);
      doc.text('Complete Database Records - Grouped by Year', 20, yPosition);
      yPosition += 15;

      // Group reports by year
      const reportsByYear = allReports.reduce((acc, report) => {
        let year = 'Unknown';
        if (report.incidentDate) {
          year = new Date(report.incidentDate).getFullYear().toString();
        } else if (report.createdAt) {
          year = new Date(report.createdAt).getFullYear().toString();
        }

        if (!acc[year]) {
          acc[year] = [];
        }
        acc[year].push(report);
        return acc;
      }, {});

      // Sort years in descending order (newest first)
      const sortedYears = Object.keys(reportsByYear).sort((a, b) => {
        if (a === 'Unknown') return 1;
        if (b === 'Unknown') return -1;
        return parseInt(b) - parseInt(a);
      });

      // Table column positions and widths for 3-column layout
      const tableConfig = {
        fraudType: { x: 20, width: 80 },
        region: { x: 100, width: 50 },
        amount: { x: 150, width: 40 },
      };

      sortedYears.forEach((year, yearIndex) => {
        const yearReports = reportsByYear[year];

        // Check if we need a new page for the year header
        if (yPosition > 260) {
          doc.addPage();
          yPosition = 20;
        }

        // Year Header
        doc.setFontSize(18);
        doc.setTextColor(220, 53, 69);
        doc.setFont(undefined, 'bold');
        doc.text(year, 20, yPosition);
        yPosition += 12;

        // Draw table headers for this year
        doc.setFontSize(12);
        doc.setTextColor(40);
        doc.setFont(undefined, 'bold');

        doc.text('Fraud Type', tableConfig.fraudType.x, yPosition);
        doc.text('Region', tableConfig.region.x, yPosition);
        doc.text('Amount Lost', tableConfig.amount.x, yPosition);

        yPosition += 8;

        // Draw header underline
        doc.setLineWidth(0.5);
        doc.setDrawColor(40);
        doc.line(20, yPosition - 2, 190, yPosition - 2);
        yPosition += 8;

        // Table data rows for this year
        doc.setFont(undefined, 'normal');
        doc.setFontSize(10);
        doc.setTextColor(60);

        yearReports.forEach((report, reportIndex) => {
          // Check if we need a new page
          if (yPosition > 270) {
            doc.addPage();
            yPosition = 20;

            // Redraw year header and table headers on new page
            doc.setFontSize(18);
            doc.setTextColor(220, 53, 69);
            doc.setFont(undefined, 'bold');
            doc.text(`${year} (continued)`, 20, yPosition);
            yPosition += 12;

            doc.setFontSize(12);
            doc.setTextColor(40);
            doc.setFont(undefined, 'bold');

            doc.text('Fraud Type', tableConfig.fraudType.x, yPosition);
            doc.text('Region', tableConfig.region.x, yPosition);
            doc.text('Amount Lost', tableConfig.amount.x, yPosition);

            yPosition += 8;
            doc.setLineWidth(0.5);
            doc.setDrawColor(40);
            doc.line(20, yPosition - 2, 190, yPosition - 2);
            yPosition += 8;

            doc.setFont(undefined, 'normal');
            doc.setFontSize(10);
            doc.setTextColor(60);
          }

          // Truncate long fraud types to fit in column
          let fraudType = report.fraudType || 'N/A';
          if (fraudType.length > 35) {
            fraudType = fraudType.substring(0, 32) + '...';
          }

          // Truncate long region names
          let region = report.region || 'N/A';
          if (region.length > 20) {
            region = region.substring(0, 17) + '...';
          }

          // Format amount with currency
          let amountLost = 'N/A';
          if (report.amountLost) {
            const currency = report.currency || 'GHS';
            const amount = parseFloat(report.amountLost).toLocaleString();
            amountLost = `${currency} ${amount}`;
            // Truncate if too long
            if (amountLost.length > 18) {
              amountLost = amountLost.substring(0, 15) + '...';
            }
          }

          // Draw table row data
          doc.text(fraudType, tableConfig.fraudType.x, yPosition);
          doc.text(region, tableConfig.region.x, yPosition);
          doc.text(amountLost, tableConfig.amount.x, yPosition);

          yPosition += 8; // Row height

          // Draw subtle row separator every 5 rows for readability within the year
          if ((reportIndex + 1) % 5 === 0) {
            doc.setLineWidth(0.1);
            doc.setDrawColor(200);
            doc.line(20, yPosition, 190, yPosition);
            yPosition += 2;
          }
        });

        // Add space between years (but not after the last year)
        if (yearIndex < sortedYears.length - 1) {
          yPosition += 15;
        }
      });

      // Save the PDF with timestamp
      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, '-')
        .slice(0, -5);
      doc.save(`fraud-database-export-${timestamp}.pdf`);

      alert(
        `PDF report generated successfully! Downloaded ${allReports.length} database records.`
      );
    } catch (error) {
      console.error('Error generating PDF:', error);
      setError('Failed to generate PDF report. Please try again.');
      alert(
        'Error generating PDF. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // STUDY NOTE: Status badge component for consistent styling
  const StatusBadge = ({ status }) => {
    const badgeClass =
      status === 'verified'
        ? 'bg-success'
        : status === 'pending'
        ? 'bg-warning text-dark'
        : 'bg-secondary';

    return (
      <span className={`badge ${badgeClass}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div
      className="container-fluid bg-light min-vh-100 py-5 admin-dashboard"
      style={{ paddingTop: '120px' }}
    >
      <div className="container">
        {/* Header Section */}
        <div className="d-flex justify-content-between align-items-center mb-5">
          <div>
            <h1 className="display-5 fw-bold text-dark mb-2">
              <i className="fas fa-tachometer-alt text-primary me-3"></i>
              Admin Dashboard
            </h1>
            <p className="lead text-muted mb-0">
              Welcome back, {admin?.firstName || admin?.name || 'Administrator'}
            </p>
          </div>

          <div className="d-flex gap-3">
            {/* STUDY NOTE: Refresh data button */}
            <button
              onClick={refreshData}
              className="btn btn-outline-primary"
              disabled={loading}
              title="Refresh dashboard data"
            >
              <i className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''}`}></i>
              {loading ? ' Loading...' : ' Refresh'}
            </button>

            {/* STUDY NOTE: PDF Generation Button */}
            <button
              onClick={generatePDF}
              className="btn btn-danger btn-lg"
              title="Download comprehensive fraud report as PDF"
            >
              <i className="fas fa-file-pdf me-2"></i>
              Download Full Report (PDF)
            </button>
          </div>
        </div>

        {/* Loading State - Only show as overlay when refreshing */}
        {loading && (
          <div
            className="position-fixed top-0 end-0 p-3"
            style={{ zIndex: 1050 }}
          >
            <div className="alert alert-info d-flex align-items-center">
              <div
                className="spinner-border spinner-border-sm me-2"
                role="status"
              >
                <span className="visually-hidden">Loading...</span>
              </div>
              Refreshing data...
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div
            className="alert alert-warning d-flex justify-content-between align-items-center"
            role="alert"
          >
            <div>
              <i className="fas fa-exclamation-triangle me-2"></i>
              {error}
            </div>
            <button
              className="btn btn-outline-warning btn-sm"
              onClick={refreshData}
              disabled={loading}
            >
              <i
                className={`fas fa-sync-alt ${loading ? 'fa-spin' : ''} me-1`}
              ></i>
              Retry
            </button>
          </div>
        )}

        {/* Content - Show when data is available */}
        {dashboardData && (
          <>
            {/* STUDY NOTE: Quick Actions Section - 5 navigation cards */}
            <div className="row mb-5">
              <div className="col-12">
                <h3 className="fw-bold mb-4">
                  <i className="fas fa-bolt text-warning me-2"></i>
                  Quick Actions
                </h3>
              </div>

              <div className="col-md-6 col-lg-3 mb-4">
                <Link href="/admin/reports" className="text-decoration-none">
                  <div className="card border-0 shadow-sm h-100 action-card">
                    <div className="card-body text-center p-4">
                      <div className="text-primary mb-3">
                        <i className="fas fa-eye fa-2x"></i>
                      </div>
                      <h5 className="fw-bold mb-2">Review New Reports</h5>
                      <p className="text-muted small mb-0">
                        Process and verify incoming fraud reports
                      </p>
                    </div>
                  </div>
                </Link>
              </div>

              <div className="col-md-6 col-lg-3 mb-4">
                <Link href="/admin/users" className="text-decoration-none">
                  <div className="card border-0 shadow-sm h-100 action-card">
                    <div className="card-body text-center p-4">
                      <div className="text-success mb-3">
                        <i className="fas fa-users fa-2x"></i>
                      </div>
                      <h5 className="fw-bold mb-2">Manage Users</h5>
                      <p className="text-muted small mb-0">
                        View and manage registered users
                      </p>
                    </div>
                  </div>
                </Link>
              </div>

              <div className="col-md-6 col-lg-3 mb-4">
                <Link href="/admin/data" className="text-decoration-none">
                  <div className="card border-0 shadow-sm h-100 action-card">
                    <div className="card-body text-center p-4">
                      <div className="text-danger mb-3">
                        <i className="fas fa-database fa-2x"></i>
                      </div>
                      <h5 className="fw-bold mb-2">Database Evidence</h5>
                      <p className="text-muted small mb-0">
                        View and export all stored data
                      </p>
                    </div>
                  </div>
                </Link>
              </div>

              <div className="col-md-6 col-lg-3 mb-4">
                <Link href="/admin/tips" className="text-decoration-none">
                  <div className="card border-0 shadow-sm h-100 action-card">
                    <div className="card-body text-center p-4">
                      <div className="text-info mb-3">
                        <i className="fas fa-shield-alt fa-2x"></i>
                      </div>
                      <h5 className="fw-bold mb-2">Post Safety Tips</h5>
                      <p className="text-muted small mb-0">
                        Create and publish fraud prevention tips
                      </p>
                    </div>
                  </div>
                </Link>
              </div>

              <div className="col-md-6 col-lg-3 mb-4">
                <Link href="/admin/analytics" className="text-decoration-none">
                  <div className="card border-0 shadow-sm h-100 action-card">
                    <div className="card-body text-center p-4">
                      <div className="text-warning mb-3">
                        <i className="fas fa-chart-bar fa-2x"></i>
                      </div>
                      <h5 className="fw-bold mb-2">Analytics Overview</h5>
                      <p className="text-muted small mb-0">
                        View detailed fraud trends and statistics
                      </p>
                    </div>
                  </div>
                </Link>
              </div>

              <div className="col-md-6 col-lg-3 mb-4">
                <Link href="/admin/activities" className="text-decoration-none">
                  <div className="card border-0 shadow-sm h-100 action-card">
                    <div className="card-body text-center p-4">
                      <div className="text-dark mb-3">
                        <i className="fas fa-history fa-2x"></i>
                      </div>
                      <h5 className="fw-bold mb-2">Admin Activities</h5>
                      <p className="text-muted small mb-0">
                        Track and audit admin actions and logs
                      </p>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Wrap the dashboard with proper admin authentication protection
export default withAdminAuth(AdminDashboardContent);
