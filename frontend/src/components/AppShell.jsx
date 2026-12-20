import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, Plus, Train } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { useLang } from '../lib/i18n.jsx';
import { Logo, LangToggle, ThemeToggle, FogBackground } from './Brand.jsx';
import { CursorLight, Stars } from './fx.jsx';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLang();
  if (loading) return <div className="grid min-h-screen place-items-center text-slate-400">{t('loading')}</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function AppShell({ children }) {
  const { user, logout, isDemo } = useAuth();
  const { t } = useLang();
  const nav = useNavigate();
  const loc = useLocation();
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Stars />
      <FogBackground />
      <CursorLight />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-night-950/75 backdrop-blur-lg">
        <div className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-lamp-400/60 to-transparent" />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <Logo to="/app" />
            <nav className="hidden items-center gap-1 sm:flex">
              <NavLink to="/app" end className={({ isActive }) => `rounded-lg px-3 py-1.5 text-sm ${isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}>
                <span className="flex items-center gap-1.5"><Train size={15} /> {t('myTrips')}</span>
              </NavLink>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            {isDemo && <span className="chip hidden bg-lamp-400/15 text-lamp-300 md:inline-flex">{t('demoAccount')}</span>}
            <ThemeToggle />
            <LangToggle />
            <Link to="/app/new" className="btn-primary group hidden shadow-[0_0_24px_-6px_rgba(255,200,87,.7)] sm:inline-flex"><Plus size={16} className="transition group-hover:rotate-90" /> {t('newTrip')}</Link>
            <span className="hidden text-sm text-slate-400 lg:block">{user?.name}</span>
            <button onClick={async () => { await logout(); nav('/'); }} className="btn-ghost px-3" title={t('logout')}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="relative mx-auto max-w-6xl px-4 py-6">
        {/* Fade-in only. No exit animation: waiting for the old page to leave could leave the screen blank,
            and the old page kept running (e.g. asking for /trips/undefined). */}
        <motion.div key={loc.pathname} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          {children}
        </motion.div>
      </main>
    </div>
  );
}
