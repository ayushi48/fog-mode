import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider.jsx';
import { useLang } from '../../lib/i18n.jsx';

// Fade + slide in when the block scrolls into view.
export const reveal = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.6, ease: 'easeOut' },
};
export const later = (i, step = 0.08) => ({ ...reveal, transition: { ...reveal.transition, delay: i * step } });

export const LEVEL = {
  SAFE: { text: 'text-green-300', bg: 'bg-safe', ring: 'ring-safe/40', soft: 'bg-safe/10', dot: '#22c55e' },
  AT_RISK: { text: 'text-amber-300', bg: 'bg-risk', ring: 'ring-risk/40', soft: 'bg-risk/10', dot: '#f59e0b' },
  LIKELY_MISS: { text: 'text-red-300', bg: 'bg-miss', ring: 'ring-miss/40', soft: 'bg-miss/10', dot: '#ef4444' },
};

export function SectionHead({ tag, title, sub, center = true }) {
  return (
    <div className={center ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'}>
      {tag && (
        <motion.span {...reveal} className="chip border border-lamp-400/30 bg-lamp-400/10 text-lamp-300">
          <span className="h-1.5 w-1.5 rounded-full bg-lamp-400 animate-glow" /> {tag}
        </motion.span>
      )}
      <motion.h2 {...reveal} className="shine-text mt-4 pb-1 font-display text-3xl font-bold leading-tight sm:text-5xl">{title}</motion.h2>
      {sub && <motion.p {...later(1)} className="mt-4 text-lg text-slate-400">{sub}</motion.p>}
    </div>
  );
}

export function DemoButton({ className = 'btn-primary px-6 py-3 text-base' }) {
  const { loginDemo, user } = useAuth();
  const { t } = useLang();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div>
      <button
        className={`${className} group`}
        disabled={busy}
        onClick={async () => {
          if (user) return nav('/app');
          setBusy(true);
          setErr('');
          try {
            await loginDemo();
            nav('/app');
          } catch (e) {
            setErr(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? t('ld_opening') : user ? t('ld_openTrips') : t('ld_tryDemo')}
        <ArrowRight size={18} className="transition group-hover:translate-x-1" />
      </button>
      {err && <p className="mt-2 max-w-sm text-xs text-red-300">{err}</p>}
    </div>
  );
}

// Tilt cards and flip-in now live in ../fx.jsx (shared with the app pages).
export { Tilt, flipIn } from '../fx.jsx';
