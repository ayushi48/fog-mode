import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView } from 'framer-motion';
import { BellRing, CloudFog, Footprints, Quote, WifiOff } from 'lucide-react';
import { useLang } from '../../lib/i18n.jsx';
import { SectionHead, Tilt, later, reveal } from './shared.jsx';

function CountUp({ to, suffix = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return undefined;
    const c = animate(0, to, { duration: 1.2, ease: 'easeOut', onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref}>{v}{suffix}</span>;
}

export function Stats() {
  const { t } = useLang();
  const items = [[2, 'ld_st1'], [2, 'ld_st2'], [3, 'ld_st3'], [2, 'ld_st4']];
  return (
    <section className="relative border-y border-white/5 bg-night-900/40">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 md:grid-cols-4">
        {items.map(([n, k], i) => (
          <motion.div key={k} {...later(i)} className="text-center md:text-left">
            <div className="font-display text-4xl font-bold text-lamp-400 sm:text-5xl"><CountUp to={n} /></div>
            <p className="mt-1 text-sm text-slate-400">{t(k)}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

const PAINS = [
  { icon: CloudFog, t: 'ld_p1t', d: 'ld_p1', tone: 'from-slate-300/20' },
  { icon: WifiOff, t: 'ld_p2t', d: 'ld_p2', tone: 'from-amber-400/20' },
  { icon: Footprints, t: 'ld_p3t', d: 'ld_p3', tone: 'from-sky-400/20' },
  { icon: BellRing, t: 'ld_p4t', d: 'ld_p4', tone: 'from-red-400/20' },
];

export default function Problem() {
  const { t } = useLang();
  return (
    <section id="problem" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-24">
      <SectionHead tag={t('ld_probTag')} title={t('ld_probTitle')} />

      {/* The challenge, quoted */}
      <motion.div {...reveal} className="glow-border relative mx-auto mt-12 max-w-4xl rounded-3xl border border-lamp-400/25 bg-gradient-to-br from-lamp-400/10 via-night-800/80 to-night-900 p-8 sm:p-10">
        <Quote className="absolute right-6 top-6 text-lamp-400/20" size={72} />
        <p className="relative font-display text-xl leading-relaxed text-slate-100 sm:text-2xl">{t('ld_probQuote')}</p>
        <div className="relative mt-6 flex items-start gap-3 rounded-2xl border border-white/10 bg-night-950/50 p-4">
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-lamp-400 animate-glow" />
          <p className="font-semibold text-lamp-300">{t('ld_probHard')}</p>
        </div>
      </motion.div>

      {/* Four pains */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PAINS.map((p, i) => (
          <Tilt key={p.t}
            initial={{ opacity: 0, x: (1.5 - i) * 140, y: 90, rotate: (i - 1.5) * 9, scale: 0.9 }}
            whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ type: 'spring', stiffness: 70, damping: 14, delay: 0.1 + i * 0.12 }}
            className={`card overflow-hidden bg-gradient-to-b ${p.tone} to-transparent`}>
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-night-950/60 ring-1 ring-white/10"><p.icon size={20} className="text-lamp-400" /></div>
            <h3 className="mt-4 font-display text-lg font-semibold">{t(p.t)}</h3>
            <p className="mt-2 text-sm text-slate-400">{t(p.d)}</p>
            <span className="absolute -bottom-4 -right-2 font-display text-7xl font-bold text-white/[.04]">0{i + 1}</span>
          </Tilt>
        ))}
      </div>

      {/* Riya's story */}
      <div className="mx-auto mt-20 max-w-4xl text-center">
        <motion.p {...reveal} className="font-display text-2xl leading-relaxed text-slate-200 sm:text-3xl">
          {t('ld_story1')}
          <span className="text-lamp-300">{t('ld_story2')}</span>
        </motion.p>
        <motion.p {...later(1)} className="mt-5 text-slate-400">{t('ld_story3')}</motion.p>
      </div>
    </section>
  );
}


/* Station departure board: each row flips, letter by letter, to the next feature. */
const BOARD_FEATURES = ['ld_f1t', 'ld_f2t', 'ld_f3t', 'ld_f4t', 'ld_f5t', 'ld_f6t', 'ld_f7t', 'ld_f8t', 'ld_f9t', 'ld_f10t', 'ld_f11t', 'ld_f12t'];
const BOARD_STATUS = [
  ['ld_bdOnTime', 'text-green-300'],
  ['ld_bdArriving', 'text-green-300'],
  ['ld_bdBoarding', 'text-amber-300'],
  ['ld_bdOnTime', 'text-green-300'],
];
const BOARD_W = 24; // letters per row in English

function BoardRow({ text, lang }) {
  // English: one flap per letter. Hindi letters join together, so Hindi flips one word at a time.
  if (lang === 'hi') {
    return (
      <span className="flex flex-wrap gap-y-1">
        {text.split(' ').map((w, i) => (
          <span key={`${i}-${w}`} className="flap flap-word" style={{ animationDelay: `${i * 90}ms` }}>{w}</span>
        ))}
      </span>
    );
  }
  // Each word stays together, so on a phone a long row wraps to a second line instead of being cut off.
  const words = text.toUpperCase().slice(0, BOARD_W).split(' ');
  const used = words.join(' ').length;
  let n = 0;
  const flap = (ch, key) => {
    const i = n++;
    return <span key={`${key}-${ch}`} className="flap" style={{ animationDelay: `${i * 35}ms` }}>{ch === ' ' ? '\u00a0' : ch}</span>;
  };
  return (
    <span className="flex flex-wrap gap-y-1">
      {words.map((w, wi) => (
        <span key={wi} className="inline-flex whitespace-nowrap">
          {[...w].map((ch, ci) => flap(ch, `${wi}.${ci}`))}
          {wi < words.length - 1 && flap(' ', `${wi}.sp`)}
        </span>
      ))}
      <span className="hidden whitespace-nowrap sm:inline-flex">
        {Array.from({ length: Math.max(0, BOARD_W - used) }, (_, k) => flap(' ', `pad${k}`))}
      </span>
    </span>
  );
}

export function Ribbon() {
  const { t, lang } = useLang();
  const ref = useRef(null);
  const inView = useInView(ref, { margin: '-80px' });
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!inView) return undefined; // only flip while the board is on screen
    const id = setInterval(() => setIdx((n) => (n + 1) % BOARD_FEATURES.length), 3500);
    return () => clearInterval(id);
  }, [inView]);

  return (
    <motion.div ref={ref} {...reveal} className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="force-dark glow-border relative overflow-hidden rounded-3xl border border-white/10 bg-night-950/95 p-4 shadow-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <span className={`flex items-center gap-2 font-display text-sm font-bold uppercase text-lamp-400 ${lang === 'hi' ? '' : 'tracking-[0.25em]'}`}>
            <span className="h-2 w-2 animate-pulse rounded-full bg-lamp-400" />
            {t('ld_bdTitle')}
          </span>
          <span className="font-mono text-xs text-slate-500">Fog Mode</span>
        </div>
        <div className="grid grid-cols-[2.2rem_1fr] gap-x-3 border-b border-white/10 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500 sm:grid-cols-[5rem_1fr_7.5rem] sm:gap-x-4 sm:text-[11px]">
          <span><span className="sm:hidden">#</span><span className="hidden sm:inline">{t('ld_bdPlatform')}</span></span><span>{t('ld_bdFeature')}</span><span className="hidden sm:block">{t('ld_bdStatus')}</span>
        </div>
        <div className="mt-3 space-y-2" aria-live="off">
          {BOARD_STATUS.map(([st, cls], r) => (
            <div key={r} className="grid grid-cols-[2.2rem_1fr] items-center gap-x-3 sm:grid-cols-[5rem_1fr_7.5rem] sm:gap-x-4">
              <span className="font-display text-xl font-bold text-lamp-400 sm:text-2xl">{r + 1}</span>
              <span className="font-display text-xs [perspective:400px] sm:text-base">
                <BoardRow text={t(BOARD_FEATURES[(idx + r) % BOARD_FEATURES.length])} lang={lang} />
              </span>
              <span className={`hidden text-xs font-bold uppercase sm:block ${cls}`}>● {t(st)}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
