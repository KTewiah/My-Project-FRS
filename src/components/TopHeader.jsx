'use client';

import { useUserAuth } from '../contexts/UserAuthContext';
import { useAdminAuth } from '../contexts/AdminAuthContext';
import { useEffect } from 'react';

const TopHeader = () => {
  const { user, isAuthenticated } = useUserAuth();
  const { isAdminAuthenticated, admin } = useAdminAuth();

  // Hide TopHeader for admin, superadmin, and investigators
  const shouldHideTopHeader = () => {
    // Hide if admin is authenticated
    if (isAdminAuthenticated && admin) {
      return true;
    }

    // Hide if user is an investigator
    if (isAuthenticated && user && user.role === 'investigator') {
      return true;
    }

    return false;
  };

  // Add/remove CSS class to body based on TopHeader visibility
  useEffect(() => {
    const shouldHide = shouldHideTopHeader();
    if (shouldHide) {
      document.body.classList.add('no-top-header');
    } else {
      document.body.classList.remove('no-top-header');
    }

    // Cleanup on unmount
    return () => {
      document.body.classList.remove('no-top-header');
    };
  }, [isAdminAuthenticated, admin, isAuthenticated, user]);

  // Don't render TopHeader for admin/superadmin/investigators
  if (shouldHideTopHeader()) {
    return <></>;
  }

  return (
    <>
      <div
        style={{
          backgroundColor: '#28a745', // Green background
          color: 'white',
          padding: '0',
          fontSize: '14px',
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          zIndex: 9999,
          width: '100vw',
          height: '40px', // Smaller height
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '1200px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0 20px',
          }}
        >
          <div>
            <span style={{ fontWeight: 'bold', fontSize: '14px' }}>
              🚨 Report Fraud
            </span>
          </div>
          <div>
            <span style={{ fontSize: '14px' }}>📞 Call: 0544786476</span>
          </div>
        </div>
      </div>
      {/* Spacer to push content down */}
      <div style={{ height: '40px' }}></div>
    </>
  );
};

export default TopHeader;
