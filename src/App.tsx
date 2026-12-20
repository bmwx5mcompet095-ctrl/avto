import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CookieNotice } from './components/CookieNotice';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ScrollToTop } from './components/ScrollToTop';
import { Toast } from './components/Toast';
import { ViewingBooking } from './components/ViewingBooking';
import { AppProvider } from './context/AppContext';
import { ADMIN_PATH } from './data/config';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { CarDetailPage } from './pages/CarDetailPage';
import { CatalogPage } from './pages/CatalogPage';
import { ComparePage } from './pages/ComparePage';
import { ContactsPage } from './pages/ContactsPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { FinancePage } from './pages/FinancePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#F4F2EE] text-[#0B0B0C] overflow-x-clip">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/catalog" element={<CatalogPage />} />
              <Route path="/car/:id" element={<CarDetailPage />} />
              <Route path="/catalog/:brand/:slug" element={<CarDetailPage />} />
              <Route path="/finance" element={<FinancePage />} />
              <Route path="/kredit" element={<Navigate to="/finance" replace />} />
              <Route path="/trade-in" element={<Navigate to="/finance?tab=tradein" replace />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/o-salone" element={<Navigate to="/about" replace />} />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/kontakty" element={<Navigate to="/contacts" replace />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/favorites" element={<FavoritesPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/politika" element={<Navigate to="/privacy" replace />} />
              <Route path={`/${ADMIN_PATH}`} element={<AdminPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
          <Footer />
          <CookieNotice />
          <ViewingBooking />
          <Toast />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
