import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { BellRing, Clock3, Cpu, Footprints, Gauge, Hourglass, Scale, ShieldCheck, Signal, TrainFront, TrendingUp, VolumeX } from 'lucide-react';
import { useLang } from '../../lib/i18n.jsx';
import { LEVEL, SectionHead, Tilt, later, reveal } from './shared.jsx';

const INPUTS = [
  { k: 'ld_in1', icon: Clock3 },
  { k: 'ld_in2', icon: TrendingUp },
  { k: 'ld_in3', icon: Signal },
  { k: 'ld_in4', icon: Footprints },
  { k: 'ld_in5', icon: TrainFront },
];
const OUTPUTS = [
  { k: 'ld_out1', icon: BellRing, c: 'text-red-300 border-miss/40 bg-miss/10' },
  { k: 'ld_out2', icon: Hourglass, c: 'text-amber-300 border-risk/40 bg-risk/10' },
  { k: 'ld_out3', icon: VolumeX, c: 'text-slate-300 border-white/15 bg-white/5' },
];
const RULES = [
  { t: 'ld_r1t', d: 'ld_r1', icon: TrendingUp },
  { t: 'ld_r2t', d: 'ld_r2', icon: Signal },
  { t: 'ld_r3t', d: 'ld_r3', icon: Hourglass },
  { t: 'ld_r4t', d: 'ld_r4', icon: ShieldCheck },
  { t: 'ld_r5t', d: 'ld_r5', icon: Scale },
  { t: 'ld_r6t', d: 'ld_r6', icon: Footprints },
];

// Flowing dashed arrow: sideways on big screens, downwards on phones.
function Flow() {
  return (
    <div className="flex items-center justify-center">
      <svg className="hidden h-6 w-full lg:block" viewBox="0 0 60 12" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="6" x2="54" y2="6" stroke="#ffc857" strokeWidth="2" strokeDasharray="5 5" className="animate-dash" />
        <path d="M52 1 L60 6 L52 11" fill="#ffc857" />
      </svg>
      <svg className="h-10 w-4 lg:hidden" viewBox="0 0 12 40" aria-hidden="true">
        <line x1="6" y1="0" x2="6" y2="32" stroke="#ffc857" strokeWidth="2" strokeDasharray="5 5" className="animate-dash" />
        <path d="M1 30 L6 40 L11 30" fill="#ffc857" />
      </svg>
    </div>
  );
}

function Diagram() {
  const { t } = useLang();
  const levels = ['SAFE', 'AT_RISK', 'LIKELY_MISS'];
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % 3), 2200);
    return () => clearInterval(id);
  }, []);
  const lv = levels[i];
  return (
    <motion.div {...reveal} className="card mt-12 overflow-hidden p-6 sm:p-8">
      <div className="grid items-center gap-3 lg:grid-cols-[1fr_60px_1.1fr_60px_1.1fr_60px_1fr]">
        <div className="space-y-2">
          {INPUTS.map((x, k) => (
            <motion.div key={x.k} {...later(k, 0.06)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-night-900/70 px-3 py-2 text-sm">
              <x.icon size={15} className="text-lamp-400" /> {t(x.k)}
            </motion.div>
          ))}
        </div>
        <Flow />
        <div className="relative rounded-2xl border border-lamp-400/40 bg-lamp-400/5 p-5 text-center">
          <span className="absolute inset-0 rounded-2xl ring-2 ring-lamp-400/20 animate-glow" />
          <Gauge className="mx-auto text-lamp-400" size={28} />
          <div className="mt-2 font-display text-lg font-bold">{t('ld_eng1t')}</div>
          <p className="mt-1 text-xs text-slate-400">{t('ld_eng1')}</p>
          <AnimatePresence mode="wait">
            <motion.div key={lv} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className={`chip mx-auto mt-3 ${LEVEL[lv].soft} ${LEVEL[lv].text}`}>
              <span className={`h-2 w-2 rounded-full ${LEVEL[lv].bg}`} /> {t(lv)}
            </motion.div>
          </AnimatePresence>
        </div>
        <Flow />
        <div className="relative rounded-2xl border border-lamp-400/40 bg-lamp-400/5 p-5 text-center">
          <Cpu className="mx-auto text-lamp-400" size={28} />
          <div className="mt-2 font-display text-lg font-bold">{t('ld_eng2t')}</div>
          <p className="mt-1 text-xs text-slate-400">{t('ld_eng2')}</p>
        </div>
        <Flow />
        <div className="space-y-2">
          {OUTPUTS.map((x, k) => (
            <motion.div key={x.k} animate={{ scale: k === i ? 1.05 : 1, opacity: k === i ? 1 : 0.55 }} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${x.c}`}>
              <x.icon size={15} /> {t(x.k)}
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// Same rules as backend/src/lib/riskEngine.js, without the trend and Train 2 parts.
function check({ gap, delay, age, need }) {
  const spare = gap - delay - need;
  const margin = age > 15 ? Math.min(20, Math.round((age - 15) * 0.5)) : 0;
  const confidence = Math.round(Math.max(5, 100 - (age > 10 ? Math.min(55, (age - 10) * 1.5) : 0)));
  const uncertain = confidence < 50 || age > 30;
  const level = spare < 0 ? 'LIKELY_MISS' : spare - margin >= 5 && !uncertain ? 'SAFE' : 'AT_RISK';
  return { spare, margin, confidence, level };
}

function Playground() {
  const { t } = useLang();
  const GAP = 30;
  const [delay, setDelay] = useState(8);
  const [age, setAge] = useState(4);
  const [need, setNeed] = useState(8);
  const r = check({ gap: GAP, delay, age, need });
  const c = LEVEL[r.level];
  const why = { SAFE: 'ld_playWhySafe', AT_RISK: 'ld_playWhyRisk', LIKELY_MISS: 'ld_playWhyMiss' }[r.level];
  const used = Math.min(100, ((delay + need) / GAP) * 100);
  return (
    <motion.div {...reveal} className="mt-16 grid gap-6 lg:grid-cols-2">
      <div className="card">
        <h3 className="font-display text-2xl font-bold">{t('ld_playTitle')}</h3>
        <p className="mt-1 text-sm text-slate-400">{t('ld_playSub')}</p>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{t('ld_playGap', { m: GAP })}</p>
        <div className="mt-5 space-y-5">
          <label className="block">
            <span className="flex justify-between text-sm"><span>{t('ld_playDelay')}</span><b className="text-lamp-300">{delay ? t('late', { d: delay }) : t('onTime')}</b></span>
            <input type="range" min="0" max="40" value={delay} onChange={(e) => setDelay(+e.target.value)} className="mt-2 w-full" />
          </label>
          <label className="block">
            <span className="flex justify-between text-sm"><span>{t('ld_playAge')}</span><b className="text-lamp-300">{t('ld_playAgo', { m: age })}</b></span>
            <input type="range" min="0" max="45" value={age} onChange={(e) => setAge(+e.target.value)} className="mt-2 w-full" />
          </label>
          <div>
            <span className="text-sm">{t('ld_playChange')}</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[[2, 'trSame'], [8, 'trBridge'], [15, 'trAssist']].map(([m, k]) => (
                <button type="button" key={k} onClick={() => setNeed(m)} className={`rounded-xl border px-2 py-2 text-xs transition ${need === m ? 'border-lamp-400 bg-lamp-400/10 text-white' : 'border-white/10 text-slate-400 hover:border-white/25'}`}>
                  {t(k)}<br /><b>{t('mins', { m })}</b>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className={`card glow-border relative overflow-hidden ring-1 ${c.ring}`}>
        <div className={`absolute -right-20 -top-20 h-60 w-60 rounded-full ${c.bg} opacity-10 blur-3xl transition-colors`} />
        <AnimatePresence mode="wait">
          <motion.div key={r.level} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className={`font-display text-5xl font-bold ${c.text}`}>
            {t(r.level)}
          </motion.div>
        </AnimatePresence>
        <p className="mt-2 text-slate-300">{t(why)}</p>
        <div className="mt-6 h-4 overflow-hidden rounded-full bg-white/10">
          <motion.div className={`h-full ${c.bg}`} animate={{ width: `${used}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
        </div>
        <p className="mt-3 rounded-xl bg-night-900/60 px-3 py-2 text-xs text-slate-400">{t('ld_playFormula', { gap: GAP, d: delay, n: need, s: r.spare })}</p>
        <div className="mt-4 grid grid-cols-3 gap-3 text-center">
          {[
            [t('ld_playSpare'), t('mins', { m: r.spare })],
            [t('ld_playMargin'), t('mins', { m: r.margin })],
            [t('ld_playConf'), `${r.confidence}%`],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-night-900/70 p-3">
              <div className="font-display text-2xl font-bold">{v}</div>
              <div className="mt-1 text-[11px] leading-tight text-slate-400">{k}</div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// The six rules slide sideways while you scroll down.
function RuleSlider() {
  const { t, lang } = useLang();
  const ref = useRef(null);
  const track = useRef(null);
  const [dist, setDist] = useState(0);
  useEffect(() => {
    const measure = () => track.current && setDist(Math.max(0, track.current.scrollWidth - window.innerWidth + 48));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [lang]);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
  const x = useTransform(p, [0, 1], [0, -dist]);
  const bar = useTransform(p, [0, 1], ['0%', '100%']);
  return (
    <div ref={ref} id="rules" className="relative" style={{ height: `calc(100vh + ${dist}px)` }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-4">
          <motion.h3 {...reveal} className="font-display text-2xl font-bold sm:text-4xl">{t('ld_rulesTitle')}</motion.h3>
          <p className="mt-2 text-sm text-slate-400">{t('ld_rulesHint')}</p>
        </div>
        <motion.div ref={track} style={{ x }} className="mt-8 flex w-max gap-5 px-4 lg:px-[max(1rem,calc((100vw-72rem)/2+1rem))]">
          {RULES.map((r, i) => (
            <Tilt key={r.t} outerClass={`w-[300px] shrink-0 sm:w-[360px] ${i % 2 ? 'rotate-1' : '-rotate-1'}`} className="card min-h-[260px] overflow-hidden p-6">
              <span className="absolute -right-2 -top-6 font-display text-[110px] font-bold leading-none text-white/[.04]">{i + 1}</span>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lamp-400/10 text-lamp-400 transition group-hover:bg-lamp-400 group-hover:text-night-950"><r.icon size={22} /></span>
              <h4 className="mt-5 font-display text-xl font-semibold">{t(r.t)}</h4>
              <p className="mt-2 text-slate-400">{t(r.d)}</p>
            </Tilt>
          ))}
        </motion.div>
        <div className="mx-auto mt-8 h-1 w-full max-w-6xl px-4">
          <div className="h-1 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full bg-lamp-400" style={{ width: bar }} /></div>
        </div>
      </div>
    </div>
  );
}

export default function AlertBrain() {
  const { t } = useLang();
  return (
    <section id="brain" className="relative scroll-mt-24 overflow-x-clip py-24">
      <div className="pointer-events-none absolute left-1/2 top-40 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-lamp-400/5 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4">
        <SectionHead tag={t('ld_brainTag')} title={t('ld_brainTitle')} sub={t('ld_brainSub')} />
        <Diagram />
      </div>
      <RuleSlider />
      <div className="relative mx-auto max-w-6xl px-4">
        <Playground />
      </div>
    </section>
  );
}
