import React, { useEffect, useState } from 'react';
import UserListModal from './UserListModal';

export default function AdminUsersContent({
  onOpenInvestigators,
  users,
  handleToggleActive,
  fetchStatsRef,
}) {
  const [showUserListModal, setShowUserListModal] = useState(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalInvestigators: 0,
    activeUsers: 0,
    inactiveUsers: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const options = {
          method: 'GET',
          credentials: 'include',
          headers: {},
        };
        if (
          typeof window !== 'undefined' &&
          localStorage.getItem('adminAuth')
        ) {
          options.headers['x-admin-auth'] = localStorage.getItem('adminAuth');
        }
        const response = await fetch(
          '/api/admin/users?page=1&limit=1',
          options
        );
        if (!response.ok) throw new Error('Failed to fetch user stats');
        const result = await response.json();
        if (result.success && result.data && result.data.stats) {
          setStats({
            totalUsers: result.data.stats.users,
            totalInvestigators: result.data.stats.investigators,
            activeUsers: result.data.stats.active,
            inactiveUsers: result.data.stats.inactive,
          });
        }
      } catch (error) {
        console.error('Error fetching user stats:', error);
      }
    };
    if (fetchStatsRef) fetchStatsRef.current = fetchStats;
    fetchStats();
  }, [fetchStatsRef]);

  const cardData = [
    {
      title: 'Reporters',
      value: stats.totalUsers,
      icon: 'fas fa-users',
      color: 'primary',
      action: () => setShowUserListModal(true),
    },
    {
      title: 'Investigators',
      value: stats.totalInvestigators,
      icon: 'fas fa-user-shield',
      color: 'warning',
      action: onOpenInvestigators,
    },
    {
      title: 'Active Users',
      value: stats.activeUsers,
      icon: 'fas fa-user-check',
      color: 'success',
    },
    {
      title: 'Inactive Users',
      value: stats.inactiveUsers,
      icon: 'fas fa-user-times',
      color: 'danger',
    },
  ];

  return (
    <>
      <div className="row g-4">
        {cardData.map((card, index) => (
          <div className="col-sm-6 col-lg-3" key={index}>
            <div
              className={`card border-0 shadow-sm h-100 hover-card`}
              style={{ cursor: card.action ? 'pointer' : 'default' }}
              onClick={card.action || undefined}
            >
              <div className="card-body text-center">
                <div
                  className={`rounded-circle bg-${card.color} bg-opacity-10 d-inline-flex align-items-center justify-content-center mb-3`}
                  style={{ width: '60px', height: '60px' }}
                >
                  <i className={`${card.icon} text-${card.color} fs-4`}></i>
                </div>
                <h5 className="fw-bold">{card.value}</h5>
                <p className="mb-0 text-muted">{card.title}</p>
              </div>
            </div>
          </div>
        ))}
        <style jsx>{`
          .hover-card {
            transition: transform 0.2s ease, box-shadow 0.2s ease;
          }
          .hover-card:hover {
            transform: translateY(-5px);
            box-shadow: 0px 6px 15px rgba(0, 0, 0, 0.1);
          }
        `}</style>
      </div>
      <UserListModal
        show={showUserListModal}
        onHide={() => setShowUserListModal(false)}
        users={users}
        handleToggleActive={handleToggleActive}
      />
    </>
  );
}
