import Navbar from '@/components/Navbar';
import TopHeader from '@/components/TopHeader';
import '../styles/globals.scss';
import Footer from '@/components/Footer';
import '@fortawesome/fontawesome-free/css/all.min.css';
import ClientWrapper from './ClientWrapper';

export const metadata = {
  title: 'Fraud Reporting System - Ghana',
  description: 'Report and track fraud cases in Ghana',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body suppressHydrationWarning={true}>
        <ClientWrapper>
          <TopHeader />
          <Navbar />
          {children}
          <Footer />
        </ClientWrapper>
      </body>
    </html>
  );
}
