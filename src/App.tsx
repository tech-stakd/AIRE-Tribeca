import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { WellnessFinderModal } from './components/WellnessFinderModal';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { TreatmentsPage } from './pages/TreatmentsPage';
import { TreatmentDetailPage } from './pages/TreatmentDetailPage';
import { GalleryPage } from './pages/GalleryPage';
import { ExperiencePage } from './pages/ExperiencePage';
import { BookingPage } from './pages/BookingPage';
import { VouchersPage } from './pages/VouchersPage';
import { ContactPage } from './pages/ContactPage';
import { FaqPage } from './pages/FaqPage';
import { PrivacyPolicyPage, TermsPage } from './pages/LegalPages';
import { AuthPage } from './pages/AuthPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const RouteView: React.FC = () => {
  const { currentPath } = useApp();

  if (currentPath === '/' || currentPath === '') return <HomePage />;
  if (currentPath === '/about') return <AboutPage />;
  if (currentPath === '/treatments') return <TreatmentsPage />;
  if (currentPath.startsWith('/treatments/')) {
    const slug = decodeURIComponent(currentPath.replace('/treatments/', '').split('/')[0]);
    return <TreatmentDetailPage slug={slug} />;
  }
  if (currentPath === '/gallery') return <GalleryPage />;
  if (currentPath === '/experience') return <ExperiencePage />;
  if (currentPath === '/booking') return <BookingPage />;
  if (currentPath === '/vouchers') return <VouchersPage />;
  if (currentPath === '/contact') return <ContactPage />;
  if (currentPath === '/faqs') return <FaqPage />;
  if (currentPath === '/privacy') return <PrivacyPolicyPage />;
  if (currentPath === '/terms') return <TermsPage />;
  if (currentPath === '/account/login') return <AuthPage />;
  if (currentPath === '/dashboard') return <CustomerDashboardPage />;
  if (currentPath === '/admin') return <AdminDashboardPage />;

  return <HomePage />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <Layout>
          <RouteView />
        </Layout>
        <WellnessFinderModal />
      </AppProvider>
    </ErrorBoundary>
  );
}
