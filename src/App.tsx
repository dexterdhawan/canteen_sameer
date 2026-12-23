import { useCallback, useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ToastProvider } from './components/ToastProvider';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { getFriendlyFirestoreError } from './lib/firebase';
import { fetchMenuItems } from './lib/firestoreService';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { LegalPage } from './pages/LegalPage';
import { OrdersPage } from './pages/OrdersPage';
import { Studio3DPage } from './pages/Studio3DPage';
import type { MenuItem, Order, PageRoute } from './types';

const VALID_ROUTES: PageRoute[] = [
  'home',
  'studio',
  'orders',
  'admin',
  'login',
  'signup',
  'about',
  'contact',
  'terms',
  'privacy',
];

function getRouteFromHash(): PageRoute {
  const cleaned = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (cleaned === '' || cleaned === 'menu') return 'home';
  if (VALID_ROUTES.includes(cleaned as PageRoute)) {
    return cleaned as PageRoute;
  }
  return 'home';
}

function AppContent() {
  const [route, setRoute] = useState<PageRoute>(() => getRouteFromHash());
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [recentOrder, setRecentOrder] = useState<Order | null>(null);

  const navigate = useCallback((nextRoute: PageRoute) => {
    setRoute(nextRoute);
    const hash = nextRoute === 'home' ? '#/' : `#/${nextRoute}`;
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const loadMenu = useCallback(async () => {
    setLoadingMenu(true);
    setMenuError(null);
    try {
      const items = await fetchMenuItems();
      setMenuItems(items);
    } catch (error) {
      setMenuError(getFriendlyFirestoreError(error));
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#261C15]">
      <Navbar currentRoute={route} onNavigate={navigate} />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            menuItems={menuItems}
            loadingMenu={loadingMenu}
            menuError={menuError}
            onReloadMenu={loadMenu}
            onNavigate={navigate}
          />
        )}
        {route === 'studio' && <Studio3DPage menuItems={menuItems} />}
        {route === 'orders' && (
          <OrdersPage
            recentOrder={recentOrder}
            onClearRecentOrder={() => setRecentOrder(null)}
            onNavigate={navigate}
          />
        )}
        {route === 'admin' && (
          <AdminDashboard
            menuItems={menuItems}
            onReloadMenu={loadMenu}
            onNavigate={navigate}
          />
        )}
        {route === 'login' && <AuthPage mode="login" onNavigate={navigate} />}
        {route === 'signup' && <AuthPage mode="signup" onNavigate={navigate} />}
        {route === 'about' && <AboutPage onNavigate={navigate} />}
        {route === 'contact' && <ContactPage />}
        {route === 'terms' && <LegalPage type="terms" />}
        {route === 'privacy' && <LegalPage type="privacy" />}
      </main>

      {route !== 'studio' && <Footer onNavigate={navigate} />}

      <CartDrawer
        onNavigate={navigate}
        onOrderPlaced={(order) => setRecentOrder(order)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <AppContent />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
