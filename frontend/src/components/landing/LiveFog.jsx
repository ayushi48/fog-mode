// Live strip: real visibility right now at busy stations, from the free
// Open-Meteo forecast (no key, CC BY 4.0). The browser asks Open-Meteo directly,
// so it costs nothing and never touches the RailRadar quota.
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CloudFog, Cloud, CloudSun, MoonStar, Radar, Search, TrainFront } from 'lucide-react';
import { useLang } from '../../lib/i18n.jsx';
import { stn } from '../../lib/stations.js';
import { reveal } from './shared.jsx';

const SPOTS = [
  ['NDLS', 28.64, 77.22], ['CNB', 26.45, 80.33], ['LKO', 26.85, 80.95], ['PRYJ', 25.44, 81.85],
  ['BSB', 25.32, 82.97], ['PNBE', 25.61, 85.14], ['AGC', 27.18, 78.01], ['ASR', 31.63, 74.87],
];
const CACHE = 'fm-livefog';
const MAX_AGE = 20 * 60 * 1000;

// Same levels as the app's fog card (under 200 m thick fog, under 1 km fog).
function level(v) {
  if (v < 200) return { k: 'ld_visDense', icon: CloudFog, cls: 'text-red-300', bg: 'bg-miss/15' };
  if (v < 1000) return { k: 'ld_visFog', icon: CloudFog, cls: 'text-amber-300', bg: 'bg-risk/15' };
  if (v < 4000) return { k: 'ld_visHaze', icon: Cloud, cls: 'text-lamp-300', bg: 'bg-lamp-400/15' };
  const night = new Date().getHours() >= 18 || new Date().getHours() < 6;
  return { k: 'ld_visClear', icon: night ? MoonStar : CloudSun, cls: 'text-green-300', bg: 'bg-safe/15' };
}

async function loadFog() {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE) || 'null');
    if (c && Date.now() - c.at < MAX_AGE) return c;
  } catch { /* ignore */ }
  const lat = SPOTS.map((s) => s[1]).join(',');
  const lon = SPOTS.map((s) => s[2]).join(',');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=visibility&timezone=Asia%2FKolkata`, { signal: ctrl.signal });
    if (!r.ok) throw new Error(String(r.status));
    const j = await r.json();
    const list = Array.isArray(j) ? j : [j];
    const data = { at: Date.now(), vis: SPOTS.map((s, i) => list[i]?.current?.visibility ?? null) };
    if (data.vis.every((v) => v == null)) throw new Error('empty');
    try { sessionStorage.setItem(CACHE, JSON.stringify(data)); } catch { /* ignore */ }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function Chip({ code, v }) {
  const { t, lang } = useLang();
  const l = level(v);
  const text = v >= 1000 ? t('km', { k: (v / 1000).toFixed(1) }) : t('metres', { m: Math.round(v) });
  return (
    <div className="flex min-w-[220px] items-center gap-3 rounded-2xl border border-white/10 bg-night-800/80 px-4 py-3">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${l.bg}`}><l.icon size={20} className={l.cls} /></span>
      <div className="min-w-0">
        <div className="truncate text-xs text-slate-400">{stn(code, lang)}</div>
        <div className="flex items-center gap-2">
          <b className="font-display text-lg">{text}</b>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${l.bg} ${l.cls}`}>{t(l.k)}</span>
        </div>
      </div>
    </div>
  );
}

function Extra({ icon: I, title, sub, cls, bg }) {
  return (
    <div className="flex min-w-[240px] items-center gap-3 rounded-2xl border border-lamp-400/30 bg-lamp-400/10 px-4 py-3">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${bg}`}><I size={20} className={cls} /></span>
      <div><b className="font-display">{title}</b><div className="text-xs text-slate-400">{sub}</div></div>
    </div>
  );
}

export default function LiveFog() {
  const { t, lang } = useLang();
  const [state, setState] = useState({ status: 'loading' });

  useEffect(() => {
    let on = true;
    loadFog().then((d) => on && setState({ status: 'ok', ...d })).catch(() => on && setState({ status: 'off' }));
    return () => { on = false; };
  }, []);

  const time = state.at ? new Date(state.at).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '';
  const items = state.status === 'ok' ? (
    <>
      {SPOTS.map(([code], i) => state.vis[i] != null && <Chip key={code} code={code} v={state.vis[i]} />)}
      <Extra icon={TrainFront} title={t('ld_liveTrains')} sub={t('ld_liveTrainsSub')} cls="text-green-300" bg="bg-safe/15" />
      <Extra icon={Search} title={t('ld_liveFind')} sub={t('ld_liveFindSub')} cls="text-lamp-300" bg="bg-lamp-400/15" />
    </>
  ) : null;

  return (
    <section id="live" className="relative scroll-mt-24 py-16">
      <motion.div {...reveal} className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-miss/40 bg-miss/10 px-3 py-1 text-xs font-bold tracking-widest text-red-300">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-pulseRing rounded-full bg-miss" /><span className="relative inline-flex h-2 w-2 rounded-full bg-miss" /></span>
            {t('ld_liveTag')}
          </span>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">{t('ld_liveTitle')}</h2>
        </div>
        <p className="mt-2 max-w-3xl text-slate-400">{t('ld_liveSub')}</p>
      </motion.div>

      <div className="relative mt-6 overflow-hidden border-y border-white/10 bg-night-900/50 py-4 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
        {state.status === 'loading' && (
          <div className="flex items-center justify-center gap-2 py-5 text-sm text-slate-400"><Radar size={16} className="animate-spin" /> {t('ld_liveLoading')}</div>
        )}
        {state.status === 'off' && <div className="py-5 text-center text-sm text-slate-400">{t('ld_liveOff')}</div>}
        {items && (
          <div className="group flex w-max gap-3 animate-slideLeft hover:[animation-play-state:paused]">
            <div className="flex gap-3">{items}</div>
            <div className="flex gap-3" aria-hidden="true">{items}</div>
          </div>
        )}
      </div>

      <div className="mx-auto mt-3 flex max-w-6xl flex-wrap justify-between gap-2 px-4 text-xs text-slate-500">
        <span>{state.status === 'ok' ? t('ld_liveUpdated', { time }) : ''}</span>
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="hover:text-lamp-300">{t('ld_liveSource')}</a>
      </div>
    </section>
  );
}
