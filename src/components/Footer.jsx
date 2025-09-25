// 'use client';

// import Link from 'next/link';
// import { useEffect } from 'react';
// import Image from 'next/image';
// import Logo from '/public/images/logo_light.png';

// const Footer = () => {
// 	useEffect(() => {
// 		const yearSpan = document.getElementById('currentYear');
// 		if (yearSpan) {
// 			yearSpan.textContent = new Date().getFullYear();
// 		}
// 	}, []);

// 	return (
// 		<footer>
// 			{/* Info Section */}
// 			<section className='info_section bg-dark text-white py-5'>
// 				<div className='container'>
// 					<div className='row gy-4'>
// 						{/* Contact Info */}
// 						<div className='col-md-4'>
// 							<div className='info_contact'>
// 								<div className='logo mb-3'>
// 									<Link href='/'>
// 										<Image
// 											src={Logo}
// 											alt='Smart Waste System Logo'
// 											className='img-fluid'
// 											style={{ maxWidth: '150px' }}
// 										/>
// 									</Link>
// 								</div>

// 								<div className='d-flex align-items-start mb-2'>
// 									<i className='fas fa-map-marker-alt me-2 mt-1'></i>
// 									<p className='mb-0'>Accra, Ghana</p>
// 								</div>

// 								<div className='d-flex align-items-start mb-2'>
// 									<i className='fas fa-phone-alt me-2 mt-1'></i>
// 									<p className='mb-0'>+233 54 458 8204</p>
// 								</div>

// 								<div className='d-flex align-items-start'>
// 									<i className='fas fa-envelope me-2 mt-1'></i>
// 									<p className='mb-0'>neatcyclesmartwaste@gmail.com</p>
// 								</div>
// 							</div>
// 						</div>

// 						{/* Navigation */}
// 						<div className='col-md-4'>
// 							<div className='info_links'>
// 								<h4 className='mb-3'>Quick Links</h4>
// 								<ul className='list-unstyled'>
// 									<li>
// 										<Link
// 											href='/about'
// 											className='text-white text-decoration-none'>
// 											<i className='fas fa-angle-right me-2'></i> About the
// 											Project
// 										</Link>
// 									</li>
// 									<li>
// 										<Link
// 											href='/login'
// 											className='text-white text-decoration-none'>
// 											<i className='fas fa-angle-right me-2'></i> Dashboard
// 											Login
// 										</Link>
// 									</li>
// 									<li>
// 										<Link
// 											href='/contact'
// 											className='text-white text-decoration-none'>
// 											<i className='fas fa-angle-right me-2'></i> Contact Us
// 										</Link>
// 									</li>
// 								</ul>
// 							</div>
// 						</div>

// 						{/* Social Media */}
// 						<div className='col-md-4'>
// 							<div className='info_social'>
// 								<h4 className='mb-3'>Connect with Us</h4>
// 								<div className='social-icons d-flex justify-content-start gap-4'>
// 									<a href='#' aria-label='Facebook'>
// 										<i className='fab fa-facebook fa-2x'></i>
// 									</a>
// 									<a href='#' aria-label='Twitter'>
// 										<i className='fab fa-twitter fa-2x'></i>
// 									</a>
// 									<a href='#' aria-label='LinkedIn'>
// 										<i className='fab fa-linkedin fa-2x'></i>
// 									</a>
// 								</div>
// 							</div>
// 						</div>
// 					</div>
// 				</div>
// 			</section>

// 			{/* Footer Bottom */}
// 			<section className='footer_section bg-secondary text-white text-center py-3'>
// 				<div className='container'>
// 					<p className='mb-0'>
// 						&copy; <span id='currentYear'></span> Smart Waste Monitoring System.
// 						All rights reserved.
// 					</p>
// 				</div>
// 			</section>
// 		</footer>
// 	);
// };

// export default Footer;

'use client';

import Link from 'next/link';
import Image from 'next/image';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer>
      {/* Info Section */}
      <section className="info_section bg-dark text-white py-5">
        <div className="container">
          <div className="row gy-4">
            {/* Contact Info */}
            <div className="col-md-4">
              <div className="info_contact">
                <div className="logo mb-3">
                  <Link href="/">
                    <Image
                      src="/images/safepoint.svg"
                      alt="Fraud Reporting Logo"
                      width={150}
                      height={45}
                      className="img-fluid"
                      style={{ maxWidth: '150px' }}
                    />
                  </Link>
                </div>

                <div className="d-flex align-items-start mb-2">
                  <i className="fas fa-map-marker-alt me-2 mt-1"></i>
                  <p className="mb-0">Accra, Ghana</p>
                </div>

                <div className="d-flex align-items-start mb-2">
                  <i className="fas fa-phone-alt me-2 mt-1"></i>
                  <p className="mb-0">+233 54 458 8204</p>
                </div>

                <div className="d-flex align-items-start">
                  <i className="fas fa-envelope me-2 mt-1"></i>
                  <p className="mb-0">support@fraudwatchgh.org</p>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="col-md-3">
              <div className="info_links">
                <h4 className="mb-3">Quick Links</h4>
                <ul className="list-unstyled">
                  <li>
                    <Link
                      href="/trends"
                      className="text-white text-decoration-none"
                    >
                      <i className="fas fa-angle-right me-2"></i> Fraud Trends
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/tips"
                      className="text-white text-decoration-none"
                    >
                      <i className="fas fa-angle-right me-2"></i> Safety Tips
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/login"
                      className="text-white text-decoration-none"
                    >
                      <i className="fas fa-angle-right me-2"></i> User Login
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/register"
                      className="text-white text-decoration-none"
                    >
                      <i className="fas fa-angle-right me-2"></i> Register
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Professional Access */}
            <div className="col-md-2">
              <div className="info_links">
                <h4 className="mb-3">Professional</h4>
                <ul className="list-unstyled">
                  <li>
                    <Link
                      href="/investigator/login"
                      className="text-white text-decoration-none"
                    >
                      <i className="fas fa-shield-alt me-2"></i> Investigator
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/admin/login"
                      className="text-white text-decoration-none"
                    >
                      <i className="fas fa-user-cog me-2"></i> Admin
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Social Media */}
            <div className="col-md-3">
              <div className="info_social">
                <h4 className="mb-3">Connect with Us</h4>
                <div className="social-icons d-flex justify-content-start gap-4">
                  <a href="#" aria-label="Facebook">
                    <i className="fab fa-facebook fa-2x"></i>
                  </a>
                  <a href="#" aria-label="Twitter">
                    <i className="fab fa-twitter fa-2x"></i>
                  </a>
                  <a href="#" aria-label="LinkedIn">
                    <i className="fab fa-linkedin fa-2x"></i>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Bottom */}
      <section className="footer_section bg-secondary text-white text-center py-3">
        <div className="container">
          <p className="mb-0">
            &copy; {currentYear} Fraud Reporting and Analysis System. All rights
            reserved.
          </p>
        </div>
      </section>
    </footer>
  );
};

export default Footer;
