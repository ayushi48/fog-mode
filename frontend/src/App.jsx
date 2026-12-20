import { useEffect } from 'react';
import { Route, Routes, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth/AuthProvider.jsx';
import Landing from './pages/Landing.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NewTrip from './pages/NewTrip.jsx';
import TripDetail from './pages/TripDetail.jsx';
import SharePage from './pages/SharePage.jsx';
import Privacy from './pages/Privacy.jsx';
import AppShell, { ProtectedRoute } from './components/AppShell.jsx';
import { CornerToggles } from './components/Brand.jsx';

const inApp = (el) => (
  <ProtectedRoute>
    <AppShell>{el}</AppShell>
  </ProtectedRoute>
);

// Pages without a menu bar (login, sign-up, share, not found) get the
// theme + language buttons in the top corner.
function Corner() {
  const { pathname } = useLocation();
  if (pathname === '/' || pathname.startsWith('/app')) return null;
  return <CornerToggles />;
}

// After "Continue with Google", Google brings the person back to the home page.
// As soon as they are logged in, open their dashboard (My trips).
function AfterLogin() {
  const { user } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    let target = null;
    try { target = sessionStorage.getItem('fm-after-login'); } catch { /* ignore */ }
    if (!user || !target) return;
    try { sessionStorage.removeItem('fm-after-login'); } catch { /* ignore */ }
    if (!pathname.startsWith('/app')) nav(target, { replace: true });
  }, [user, pathname, nav]);
  return null;
}

// Every new page opens at the top (not where the last page was scrolled to).
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
    <ScrollToTop />
    <Corner />
    <AfterLogin />
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route path="/share/:shareId" element={<SharePage />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/app" element={inApp(<Dashboard />)} />
      <Route path="/app/new" element={inApp(<NewTrip />)} />
      <Route path="/app/trips/:id" element={inApp(<TripDetail />)} />
      <Route path="*" element={<div className="grid min-h-screen place-items-center text-center"><div><h1 className="font-display text-4xl font-bold">Lost in the fog</h1><Link to="/" className="btn-primary mt-6">Go home</Link></div></div>} />
    </Routes>
    </>
  );
}
