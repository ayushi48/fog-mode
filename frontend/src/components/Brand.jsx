import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useLang } from '../lib/i18n.jsx';
import { useTheme } from '../lib/theme.js';

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-night-800 ring-1 ring-white/10">
        <span className="absolute left-2 h-3 w-3 rounded-full bg-lamp-400 shadow-[0_0_14px_4px_rgba(255,200,87,.6)] animate-glow" />
        <span className="absolute right-2 h-3 w-3 rounded-full bg-lamp-400/60" />
      </span>
      <span className="font-display text-lg font-bold tracking-tight">Fog Mode</span>
    </Link>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="flex rounded-xl border border-white/10 p-0.5 text-xs font-semibold">
      {[['en', 'EN'], ['hi', 'हिं']].map(([k, label]) => (
        <button key={k} onClick={() => setLang(k)} className={`rounded-lg px-2.5 py-1.5 transition ${lang === k ? 'bg-lamp-400 text-ink' : 'text-slate-300 hover:text-white'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

// Sun / moon button that switches between the light and dark theme.
export function ThemeToggle() {
  const { t } = useLang();
  const [theme, setTheme] = useTheme();
  const dark = theme === 'dark';
  const label = dark ? t('themeToLight') : t('themeToDark');
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={label}
      title={label}
      className="relative grid h-[34px] w-[34px] place-items-center overflow-hidden rounded-xl border border-white/10 text-slate-300 transition hover:border-lamp-400/60 hover:text-lamp-400"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={theme} initial={{ y: 14, rotate: -90, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} exit={{ y: -14, rotate: 90, opacity: 0 }} transition={{ duration: 0.25 }}>
          {dark ? <Moon size={16} /> : <Sun size={16} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

// Theme + language buttons pinned to the top corner, for pages with no menu bar.
export function CornerToggles() {
  return (
    <div className="fixed right-3 top-3 z-50 flex items-center gap-2 rounded-2xl border border-white/10 bg-night-950/70 p-1.5 backdrop-blur-lg">
      <ThemeToggle />
      <LangToggle />
    </div>
  );
}

export function FogBackground({ strong = false }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className={`fog-layer animate-fogA ${strong ? 'opacity-100' : 'opacity-60'}`} />
      <div className={`fog-layer animate-fogB ${strong ? 'opacity-90' : 'opacity-40'}`} style={{ top: '10%' }} />
      <div className={`fog-layer animate-fogC ${strong ? 'opacity-80' : 'opacity-30'}`} style={{ top: '35%' }} />
    </div>
  );
}
