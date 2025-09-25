'use client';
import { useState, useEffect } from 'react';

export default function DataView() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/data/view');
      const result = await response.json();
      
      if (result.success) {
        setData(result.data);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Failed to fetch data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mt-5">
        <div className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mt-5">
        <div className="alert alert-danger">
          <h4>Error</h4>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={fetchData}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-5">
      <div className="row">
        <div className="col-12">
          <h1 className="mb-4">Database Data View</h1>
          
          {/* Summary Cards */}
          <div className="row mb-4">
            <div className="col-md-6">
              <div className="card bg-primary text-white">
                <div className="card-body">
                  <h5 className="card-title">Registered Users</h5>
                  <h2 className="card-text">{data?.counts?.users || 0}</h2>
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card bg-success text-white">
                <div className="card-body">
                  <h5 className="card-title">Submitted Reports</h5>
                  <h2 className="card-text">{data?.counts?.reports || 0}</h2>
                </div>
              </div>
            </div>
          </div>

          {/* Users Table */}
          <div className="card mb-4">
            <div className="card-header">
              <h3>Registered Users</h3>
            </div>
            <div className="card-body">
              {data?.users?.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-striped">
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>First Name</th>
                        <th>Last Name</th>
                        <th>Phone Number</th>
                        <th>Created At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.users.map((user, index) => (
                        <tr key={index}>
                          <td>{user.email}</td>
                          <td>{user.firstName}</td>
                          <td>{user.lastName}</td>
                          <td>{user.phoneNumber}</td>
                          <td>{user.createdAt ? new Date(user.createdAt).toLocaleString() : 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted">No users registered yet.</p>
              )}
            </div>
          </div>

          {/* Reports Table */}
          <div className="card mb-4">
            <div className="card-header">
              <h3>Fraud Reports</h3>
            </div>
            <div className="card-body">
              {data?.reports?.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-striped">
                    <thead>
                      <tr>
                        <th>Report Number</th>
                        <th>Fraud Type</th>
                        <th>Title</th>
                        <th>Region</th>
                        <th>City</th>
                        <th>Amount Lost</th>
                        <th>Currency</th>
                        <th>Incident Date</th>
                        <th>Submitted At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.reports.map((report, index) => (
                        <tr key={index}>
                          <td><small>{report.reportNumber}</small></td>
                          <td>{report.fraudType}</td>
                          <td>{report.title}</td>
                          <td>{report.region}</td>
                          <td>{report.city}</td>
                          <td>{report.amountLost}</td>
                          <td>{report.currency}</td>
                          <td>{report.incidentDate ? new Date(report.incidentDate).toLocaleDateString() : 'N/A'}</td>
                          <td>{report.submittedAt ? new Date(report.submittedAt).toLocaleString() : 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted">No reports submitted yet.</p>
              )}
            </div>
          </div>

          {/* Refresh Button */}
          <div className="text-center mb-4">
            <button className="btn btn-primary" onClick={fetchData}>
              <i className="fas fa-sync-alt me-2"></i>
              Refresh Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
