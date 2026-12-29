import { NotificationsPage } from './components/MarketplaceTrust';
import { useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { SiteProvider } from './context/SiteContext';
import { ToastProvider } from './components/Toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { BuyPage } from './pages/BuyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { WtbPage } from './pages/WtbPage';
import { WtsPage } from './pages/WtsPage';
import { ServicesPage } from './pages/ServicesPage';
import { TspcPage } from './pages/TspcPage';
import { AboutPage } from './pages/AboutPage';
import { PolicyPage } from './pages/PolicyPage';
import { ContactPage } from './pages/ContactPage';
import { MarketplaceGuidePage } from './pages/MarketplaceGuidePage';
import { AccountPage, MessagesPage, SellerProfilePage } from './pages/MarketplaceAccountPages';
import { AdminPage } from './pages/AdminPage';

function RouterApp() {
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (path: string) => {
    const [pathname] = path.split('?');
    window.history.pushState({}, '', path);
    setRoute(pathname || '/');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const renderPage = () => {
    if (route === '/' || route === '') return <HomePage onNavigate={navigate} />;
    if (route === '/marketplace-guide') return <MarketplaceGuidePage onNavigate={navigate} />;
    if (route === '/notifications') return <NotificationsPage onNavigate={navigate} />;
    if (route === '/account') return <AccountPage onNavigate={navigate} />;
    if (route === '/messages' || route.startsWith('/messages/')) {
      return <MessagesPage threadId={route.startsWith('/messages/') ? route.slice(10) : undefined} onNavigate={navigate} />;
    }
    if (route.startsWith('/seller/')) return <SellerProfilePage uid={route.slice(8)} onNavigate={navigate} />;
    if (route === '/buy') return <BuyPage onNavigate={navigate} />;
    if (route.startsWith('/product/')) {
      const id = decodeURIComponent(route.replace('/product/', ''));
      return <ProductDetailPage productId={id} onNavigate={navigate} />;
    }
    if (route === '/wtb') return <WtbPage onNavigate={navigate} />;
    if (route === '/sell') return <WtsPage onNavigate={navigate} />;
    if (route === '/services' || route === '/services/pc') {
      return <ServicesPage group="PC" onNavigate={navigate} />;
    }
    if (route === '/services/console') {
      return <ServicesPage group="CONSOLE" onNavigate={navigate} />;
    }
    if (route === '/tspc') return <TspcPage />;
    if (route === '/about') return <AboutPage />;
    if (route === '/contact') return <ContactPage onNavigate={navigate} />;
    if (route === '/terms') return <PolicyPage slug="terms" onNavigate={navigate} />;
    if (route === '/warranty') return <PolicyPage slug="warranty" onNavigate={navigate} />;
    if (route === '/returns') return <PolicyPage slug="returns" onNavigate={navigate} />;
    if (route === '/shipping') return <PolicyPage slug="shipping" onNavigate={navigate} />;
    if (route === '/repair-agreement') return <PolicyPage slug="repair-agreement" onNavigate={navigate} />;
    if (route === '/privacy') return <PolicyPage slug="privacy" onNavigate={navigate} />;
    if (route === '/admin') return <AdminPage />;
    return <HomePage onNavigate={navigate} />;
  };

  return (
    <Layout route={route} onNavigate={navigate}>
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SiteProvider>
          <ToastProvider>
            <RouterApp />
          </ToastProvider>
        </SiteProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
