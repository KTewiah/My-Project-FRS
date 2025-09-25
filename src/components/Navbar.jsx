'use client';

import { useEffect, useState } from 'react';
import { Navbar, Nav, Container } from 'react-bootstrap';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAdminAuth } from '../contexts/AdminAuthContext';
import { useUserAuth } from '../contexts/UserAuthContext';

const CustomNavbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // User authentication context
  const {
    user,
    isAuthenticated,
    logout: userLogout,
    isAdmin,
    isSuperAdmin,
  } = useUserAuth();

  // Admin authentication context (safely handled)
  let isAdminAuthenticated = false;
  let adminUser = null;
  let adminLogout = () => {};

  try {
    const adminAuth = useAdminAuth();
    isAdminAuthenticated = adminAuth.isAdminAuthenticated;
    adminUser = adminAuth.adminUser;
    adminLogout = adminAuth.adminLogout;
  } catch (error) {
    // AdminAuthProvider not available, use default values
    console.log('AdminAuthProvider not available, using default values');
  }

  const pathname = usePathname();

  // Check if we're on an admin or investigator page
  const isAdminPage = pathname?.startsWith('/admin');
  const isInvestigatorPage = pathname?.startsWith('/investigator');

  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      const currentScroll = window.scrollY;
      const scrollingDown = currentScroll > lastScrollY;

      setIsScrolled(currentScroll > 50);

      if (expanded && scrollingDown && currentScroll - lastScrollY > 10) {
        setExpanded(false);
      }

      lastScrollY = currentScroll;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(handleScroll);
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, [expanded]);

  const handleNavItemClick = () => setExpanded(false);

  return (
    <Navbar
      expand="lg"
      variant="dark"
      fixed="top"
      expanded={expanded}
      onToggle={(val) => setExpanded(val)}
      className="navbar bg-dark"
    >
      <Container>
        <Navbar.Brand as={Link} href="/" className="d-flex align-items-center">
          <Image
            src="/images/safepoint.svg"
            alt="Fraud Reporting Logo"
            width={130}
            height={40}
            priority
          />
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="main-navbar" />
        <Navbar.Collapse id="main-navbar">
          <Nav className="ms-auto align-items-center gap-3">
            {/* Navigation based on page context, not user role */}
            {isAdminPage ? (
              // Admin Page Navigation (only show when on admin pages)
              isAdminAuthenticated ? (
                <>
                  <Nav.Link
                    as={Link}
                    href="/admin"
                    onClick={handleNavItemClick}
                  >
                    Dashboard
                  </Nav.Link>

                  <Nav.Link
                    as={Link}
                    href="/admin/reports"
                    onClick={handleNavItemClick}
                  >
                    Reports
                  </Nav.Link>

                  <Nav.Link
                    as={Link}
                    href="/admin/users"
                    onClick={handleNavItemClick}
                  >
                    Users
                  </Nav.Link>

                  <Nav.Link
                    as={Link}
                    href="/admin/analytics"
                    onClick={handleNavItemClick}
                  >
                    Analytics
                  </Nav.Link>

                  <Nav.Link
                    as={Link}
                    href="/admin/tips"
                    onClick={handleNavItemClick}
                  >
                    Tips
                  </Nav.Link>

                  <Nav.Link
                    as={Link}
                    href="/admin/data"
                    onClick={handleNavItemClick}
                  >
                    Data
                  </Nav.Link>
                </>
              ) : null
            ) : isInvestigatorPage ? (
              // Investigator-specific navigation
              isAuthenticated && user?.role === 'investigator' ? (
                <>
                  <Nav.Link
                    as={Link}
                    href="/investigator"
                    onClick={handleNavItemClick}
                  >
                    Dashboard
                  </Nav.Link>
                  <Nav.Link
                    as={Link}
                    href="/investigator/reports"
                    onClick={handleNavItemClick}
                  >
                    My Cases
                  </Nav.Link>
                  <Nav.Link
                    as={Link}
                    href="/investigator/search"
                    onClick={handleNavItemClick}
                  >
                    Search
                  </Nav.Link>
                  <Nav.Link
                    as={Link}
                    href="/investigator/profile"
                    onClick={handleNavItemClick}
                  >
                    Profile
                  </Nav.Link>
                </>
              ) : null
            ) : (
              // Regular User Navigation (for main site)
              <>
                <Nav.Link as={Link} href="/" onClick={handleNavItemClick}>
                  Home
                </Nav.Link>

                <Nav.Link as={Link} href="/report" onClick={handleNavItemClick}>
                  Report Fraud
                </Nav.Link>

                <Nav.Link as={Link} href="/trends" onClick={handleNavItemClick}>
                  Trends
                </Nav.Link>

                <Nav.Link as={Link} href="/tips" onClick={handleNavItemClick}>
                  Tips
                </Nav.Link>

                {/* My Reports link for authenticated users */}
                {isAuthenticated && user?.role === 'user' && (
                  <Nav.Link
                    as={Link}
                    href="/user/my-reports"
                    onClick={handleNavItemClick}
                  >
                    My Reports
                  </Nav.Link>
                )}
              </>
            )}

            {/* Authentication section */}
            {isAdminPage ? (
              // Admin authentication section
              isAdminAuthenticated ? (
                <>
                  <Nav.Link
                    as={Link}
                    href="/admin"
                    onClick={handleNavItemClick}
                  >
                    {adminUser?.name || adminUser?.email || 'Admin'}
                  </Nav.Link>

                  <Nav.Link
                    onClick={() => {
                      adminLogout();
                      handleNavItemClick();
                    }}
                    className="text-danger"
                    style={{ cursor: 'pointer' }}
                  >
                    Logout
                  </Nav.Link>
                </>
              ) : (
                <Nav.Link
                  as={Link}
                  href="/admin/login"
                  onClick={handleNavItemClick}
                >
                  Admin Login
                </Nav.Link>
              )
            ) : isInvestigatorPage ? (
              // Investigator authentication section
              isAuthenticated && user?.role === 'investigator' ? (
                <>
                  <Nav.Link
                    as={Link}
                    href="/investigator/profile"
                    onClick={handleNavItemClick}
                  >
                    {user?.firstName || user?.name || 'Investigator'}
                  </Nav.Link>

                  <Nav.Link
                    onClick={() => {
                      userLogout();
                      handleNavItemClick();
                    }}
                    className="text-danger"
                    style={{ cursor: 'pointer' }}
                  >
                    Logout
                  </Nav.Link>
                </>
              ) : (
                <Nav.Link
                  as={Link}
                  href="/investigator/login"
                  onClick={handleNavItemClick}
                >
                  Investigator Login
                </Nav.Link>
              )
            ) : // Regular user authentication section
            isAuthenticated ? (
              <>
                <Nav.Link
                  as={Link}
                  href="/profile"
                  onClick={handleNavItemClick}
                >
                  {user?.firstName || user?.name || 'User'}
                </Nav.Link>

                <Nav.Link
                  onClick={() => {
                    userLogout();
                    handleNavItemClick();
                  }}
                  className="text-danger"
                  style={{ cursor: 'pointer' }}
                >
                  Logout
                </Nav.Link>
              </>
            ) : (
              <>
                <Nav.Link
                  as={Link}
                  href="/login"
                  onClick={handleNavItemClick}
                  className="fw-semibold"
                >
                  Login
                </Nav.Link>

                <Nav.Link
                  as={Link}
                  href="/register"
                  onClick={handleNavItemClick}
                  className="btn btn-outline-light px-3 fw-semibold"
                >
                  Register
                </Nav.Link>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default CustomNavbar;
