'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserAuth } from '../contexts/UserAuthContext';

export default function NotificationPanel({ className = '' }) {
  const { user, getToken } = useUserAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Helper function for authenticated API calls
  const investigatorFetch = async (url, options = {}) => {
    const token = getToken();

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return fetch(url, {
      ...options,
      headers,
    });
  };

  // Load notifications
  useEffect(() => {
    const loadNotifications = async () => {
      if (!user || user.role !== 'investigator') return;

      try {
        setLoading(true);
        setError(null);

        // For now, create mock notifications based on user data
        // TODO: Replace with actual API call when notification system is implemented
        const mockNotifications = [
          {
            id: 1,
            type: 'new_case',
            title: 'New Case Assigned',
            message: `New fraud report #FR-${new Date().getFullYear()}-${String(
              Math.floor(Math.random() * 1000)
            ).padStart(3, '0')} has been assigned to you for investigation.`,
            timestamp: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
            read: false,
            priority: 'medium',
          },
          {
            id: 2,
            type: 'overdue',
            title: 'Case Overdue Alert',
            message:
              'Case #688c404f4c7a25fed81452ee has been pending for more than 5 days. Please provide an update.',
            timestamp: new Date(Date.now() - 45 * 60 * 1000), // 45 minutes ago
            read: false,
            priority: 'high',
          },
          {
            id: 3,
            type: 'comment',
            title: 'Admin Comment Added',
            message:
              'System Administrator has added priority instructions to one of your cases.',
            timestamp: new Date(Date.now() - 90 * 60 * 1000), // 1.5 hours ago
            read: true,
            priority: 'medium',
          },
          {
            id: 4,
            type: 'evidence',
            title: 'New Evidence Uploaded',
            message:
              'Additional evidence has been submitted for case #FR-2025-147. Review required.',
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
            read: false,
            priority: 'medium',
          },
          {
            id: 5,
            type: 'deadline',
            title: 'Case Deadline Reminder',
            message:
              'You have 2 cases with deadlines approaching within the next 24 hours.',
            timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
            read: true,
            priority: 'low',
          },
          {
            id: 6,
            type: 'system',
            title: 'System Maintenance',
            message:
              'Scheduled maintenance will occur tonight at 11:00 PM. Please save your work.',
            timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
            read: true,
            priority: 'low',
          },
        ];

        setNotifications(mockNotifications);
      } catch (err) {
        console.error('Error loading notifications:', err);
        setError('Failed to load notifications');
      } finally {
        setLoading(false);
      }
    };

    loadNotifications();
  }, [user]);

  // Mark notification as read
  const markAsRead = (notificationId) => {
    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === notificationId
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  // Handle notification click and navigation
  const handleNotificationClick = (notification, event) => {
    event.preventDefault();
    event.stopPropagation();

    // Mark as read
    markAsRead(notification.id);

    // Navigate based on notification type
    switch (notification.type) {
      case 'new_case':
        // Navigate to all reports/cases
        router.push('/investigator/reports');
        break;
      case 'overdue':
        // Navigate to specific case if case ID is in message, otherwise all reports
        const caseId = notification.message.match(/#([a-f0-9]+)/);
        if (caseId) {
          router.push(`/investigator/reports/${caseId[1]}`);
        } else {
          router.push('/investigator/reports');
        }
        break;
      case 'comment':
        // Navigate to reports to see admin comments
        router.push('/investigator/reports');
        break;
      case 'evidence':
        // Navigate to specific case or all reports
        const evidenceCaseId = notification.message.match(/#FR-\d{4}-(\d+)/);
        if (evidenceCaseId) {
          router.push('/investigator/reports');
        } else {
          router.push('/investigator/reports');
        }
        break;
      case 'deadline':
        // Navigate to reports to see pending cases
        router.push('/investigator/reports');
        break;
      case 'system':
        // Navigate to investigator dashboard
        router.push('/investigator');
        break;
      default:
        router.push('/investigator');
    }
  };

  // Get unread count
  const unreadCount = notifications.filter((n) => !n.read).length;

  if (!user || user.role !== 'investigator') {
    return null;
  }

  return (
    <div className={`notification-panel ${className}`}>
      <div className="card">
        <div className="card-header bg-white">
          <div className="d-flex justify-content-between align-items-center">
            <h6 className="mb-0">
              <i className="fas fa-bell text-warning me-2"></i>
              Notifications
            </h6>
            {unreadCount > 0 && (
              <span className="badge bg-danger">{unreadCount}</span>
            )}
          </div>
        </div>
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-3">
              <div
                className="spinner-border spinner-border-sm text-primary"
                role="status"
              >
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : error ? (
            <div className="text-center py-3 text-danger">
              <small>{error}</small>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-3">
              <i className="fas fa-bell-slash text-muted mb-2"></i>
              <br />
              <small className="text-muted">No new notifications</small>
            </div>
          ) : (
            <div className="list-group list-group-flush">
              {notifications.slice(0, 5).map((notification) => (
                <div
                  key={notification.id}
                  className={`list-group-item list-group-item-action ${
                    !notification.read ? 'list-group-item-light' : ''
                  }`}
                  style={{ cursor: 'pointer' }}
                  onClick={(e) => handleNotificationClick(notification, e)}
                  title="Click to view details"
                >
                  <div className="notification-content">
                    <div className="d-flex w-100 justify-content-between">
                      <div className="flex-grow-1">
                        <div className="d-flex align-items-center mb-1">
                          <i
                            className={`fas ${
                              notification.type === 'new_case'
                                ? 'fa-file-plus text-info'
                                : notification.type === 'overdue'
                                ? 'fa-exclamation-triangle text-danger'
                                : notification.type === 'comment'
                                ? 'fa-comment-dots text-primary'
                                : notification.type === 'evidence'
                                ? 'fa-paperclip text-success'
                                : notification.type === 'deadline'
                                ? 'fa-clock text-warning'
                                : notification.type === 'system'
                                ? 'fa-cog text-secondary'
                                : 'fa-bell text-secondary'
                            } me-2`}
                          ></i>
                          <h6 className="mb-0 small fw-bold">
                            {notification.title}
                          </h6>
                          {!notification.read && (
                            <span className="badge bg-primary ms-auto">
                              New
                            </span>
                          )}
                        </div>
                        <p className="mb-1 small text-muted">
                          {notification.message}
                        </p>
                        <small className="text-muted">
                          {notification.timestamp.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </small>
                      </div>
                    </div>
                    {notification.priority === 'high' && (
                      <div className="mt-1">
                        <span className="badge bg-danger small">
                          🚨 High Priority
                        </span>
                      </div>
                    )}
                    {notification.priority === 'medium' && (
                      <div className="mt-1">
                        <span className="badge bg-warning small">
                          ⚡ Medium Priority
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {notifications.length > 5 && (
            <div className="card-footer bg-light text-center">
              <button
                className="btn btn-link text-decoration-none small p-0"
                onClick={() => router.push('/investigator/notifications')}
              >
                View all notifications
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
