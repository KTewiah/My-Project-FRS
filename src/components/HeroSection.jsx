'use client';

import Link from 'next/link';

const HeroSection = () => {
  return (
    <section className="bg-dark text-white py-5 hero-section">
      <div className="container text-center py-6">
        <h1 className="display-5 fw-bold text-white">
          Fight Fraud. Stay Safe.
        </h1>
        <p className="lead mt-3">
          Report fraud cases, track trends, and protect yourself with verified
          insights.
        </p>
        <div className="mt-4 d-flex justify-content-center gap-3">
          {/* STUDY NOTE: Changed href from "/register" to "/report" - this button should take users directly to the fraud report form */}
          <Link href="/report" className="btn btn-primary px-4">
            Report Fraud
          </Link>
          <Link href="/trends" className="btn btn-outline-light px-4">
            View Trends
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
