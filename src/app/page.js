'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import HeroSection from '@/components/HeroSection';
import HowItWorks from '@/components/HowItWorks';
import AnalyticsPreview from '@/components/AnalyticsPreview';
import TipsPreview from '@/components/TipsPreview';

export default function HomePage() {
  const searchParams = useSearchParams();
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);

  useEffect(() => {
    // Check if user was redirected here after successful report submission
    if (searchParams.get('success') === 'report_submitted') {
      setShowSuccessAlert(true);

      // Auto-hide alert after 8 seconds
      setTimeout(() => {
        setShowSuccessAlert(false);
      }, 8000);
    }
  }, [searchParams]);

  return (
    <>
      {/* Success Alert Banner */}
      {showSuccessAlert && (
        <div
          className="alert alert-success alert-dismissible fade show m-0 border-0 rounded-0"
          role="alert"
        >
          <div className="container">
            <div className="d-flex align-items-center">
              <i className="fas fa-check-circle fa-2x me-3 text-success"></i>
              <div className="flex-grow-1">
                <h5 className="alert-heading mb-1">
                  🎉 Report Submitted Successfully!
                </h5>
                <p className="mb-0">
                  Thank you for reporting fraud! Your submission helps protect
                  others in Ghana. Our team will review your report and may
                  contact you if additional information is needed.
                </p>
              </div>
              <button
                type="button"
                className="btn-close"
                onClick={() => setShowSuccessAlert(false)}
                aria-label="Close"
              ></button>
            </div>
          </div>
        </div>
      )}

      <main>
        <HeroSection />
        {/* <HowItWorks /> */}
        <AnalyticsPreview />
        <TipsPreview />
      </main>
    </>
  );
}
