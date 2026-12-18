import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CookieNotice } from './components/CookieNotice';
import { FavoritesDrawer } from './components/FavoritesDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LeadModal } from './components/LeadModal';
import { ScrollToTop } from './components/ScrollToTop';
import { AppProvider } from './context/AppContext';
import { AboutPage } from './pages/AboutPage';
import { CarDetailPage } from './pages/CarDetailPage';
import { CatalogPage } from './pages/CatalogPage';
import { ContactsPage } from './pages/ContactsPage';
import { CreditPage } from './pages/CreditPage';
import { CustomOrderPage } from './pages/CustomOrderPage';
import { ExpertisePage } from './pages/ExpertisePage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { RulesPage } from './pages/RulesPage';
import { TradeInPage } from './pages/TradeInPage';

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#111317] overflow-x-clip">
          <CookieNotice />
          <div className="relative flex-1 flex flex-col">
            <Header />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/catalog" element={<CatalogPage />} />
                <Route path="/catalog/:brand/:slug" element={<CarDetailPage />} />
                <Route path="/car/:id" element={<CarDetailPage />} />
                <Route path="/pravila" element={<RulesPage />} />
                <Route path="/ekspertiza" element={<ExpertisePage />} />
                <Route path="/kredit" element={<CreditPage />} />
                <Route path="/kredit-i-treid-in" element={<Navigate to="/kredit" replace />} />
                <Route path="/pod-zakaz" element={<CustomOrderPage />} />
                <Route path="/trade-in" element={<TradeInPage />} />
                <Route path="/komissiya" element={<Navigate to="/trade-in" replace />} />
                <Route path="/o-salone" element={<AboutPage />} />
                <Route path="/kontakty" element={<ContactsPage />} />
                <Route path="/politika" element={<PrivacyPage />} />
                <Route path="/privacy" element={<Navigate to="/politika" replace />} />
                <Route path="/admin" element={<Navigate to="/" replace />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
          <FavoritesDrawer />
          <LeadModal />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
