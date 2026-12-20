import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion';
import { Bell, CheckCircle2, MessageCircle, Radar, TrainFront } from 'lucide-react';
import { useLang } from '../../lib/i18n.jsx';
import { stn } from '../../lib/stations.js';
import { LEVEL } from './shared.jsx';

// What Riya's screen shows at each step (sample numbers: 18 min between trains, 8 min to change).
const STEPS = [
  { t: 'ld_j1t', d: 'ld_j1', icon: CheckCircle2, level: null, delay: 0, spare: 10 },
  { t: 'ld_j2t', d: 'ld_j2', icon: Radar, level: 'SAFE', delay: 5, spare: 5 },
  { t: 'ld_j3t', d: 'ld_j3', icon: Bell, level: 'AT_RISK', delay: 14, spare: 1 },
  { t: 'ld_j4t', d: 'ld_j4', icon: TrainFront, level: 'LIKELY_MISS', delay: 26, spare: -8 },
];

const ROUTE = 'M40 210 C 140 80, 240 80, 300 140 S 470 230, 560 70';

function RouteMap({ progress, step }) {
  const { lang } = useLang();
  const pathRef = useRef(null);
  const [pt, setPt] = useState({ x: 40, y: 210 });
  useMotionValueEvent(progress, 'change', (v) => {
    const p = pathRef.current;
    if (!p) return;
    const len = p.getTotalLength();
    const a = p.getPointAtLength(len * Math.min(1, Math.max(0, v)));
    setPt({ x: a.x, y: a.y });
  });
  const lvl = STEPS[step].level;
  const color = lvl ? LEVEL[lvl].dot : '#ffc857';
  return (
    <svg viewBox="0 0 600 260" className="mx-auto max-h-[34vh] w-full" aria-hidden="true">
      <path d={ROUTE} className="stroke-night-600" strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d={ROUTE} className="stroke-slate-600" strokeWidth="10" strokeDasharray="2 14" strokeLinecap="round" fill="none" />
      <motion.path ref={pathRef} d={ROUTE} stroke={color} strokeWidth="4" strokeLinecap="round" fill="none" style={{ pathLength: progress }} />
      {[
        { x: 40, y: 210, c: 'NDLS' },
        { x: 300, y: 140, c: 'CNB' },
        { x: 560, y: 70, c: 'PNBE' },
      ].map((s) => (
        <g key={s.c}>
          <circle cx={s.x} cy={s.y} r="9" className="fill-night-900" stroke="#ffc857" strokeWidth="3" />
          <text x={s.c === 'CNB' ? s.x + 16 : s.x} y={s.c === 'CNB' ? s.y + 26 : s.y + 30} textAnchor={s.c === 'CNB' ? 'start' : 'middle'} className="fill-slate-300" fontSize="14" fontWeight="600">{stn(s.c, lang)}</text>
        </g>
      ))}
      <g transform={`translate(${pt.x},${pt.y})`}>
        <circle r="18" fill={color} opacity=".18" className="animate-pulseRing" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
        <circle r="13" fill={color} />
        <rect x="-6" y="-6" width="12" height="10" rx="2.5" fill="#0b1220" /><rect x="-4" y="-4" width="8" height="3" rx="1" fill={color} /><circle cx="-3" cy="6" r="1.6" fill="#0b1220" /><circle cx="3" cy="6" r="1.6" fill="#0b1220" />
      </g>
    </svg>
  );
}

export default function Journey() {
  const { t } = useLang();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const routeProgress = useTransform(smooth, [0, 0.95], [0.02, 0.47]);
  const [step, setStep] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStep(Math.min(3, Math.floor(v * 4))));
  const s = STEPS[step];
  const c = s.level ? LEVEL[s.level] : null;

  return (
    <section id="how" ref={ref} className="relative scroll-mt-20" style={{ height: '340vh' }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden px-4 pt-16">
        <div className="mx-auto w-full max-w-6xl">
          {/* Smaller heading here, so everything fits on one screen while it is pinned */}
          <div className="text-center">
            <span className="chip border border-lamp-400/30 bg-lamp-400/10 text-lamp-300"><span className="h-1.5 w-1.5 rounded-full bg-lamp-400 animate-glow" /> {t('ld_howTag')}</span>
            <h2 className="shine-text mt-3 font-display text-3xl font-bold sm:text-4xl">{t('ld_howTitle')}</h2>
            <p className="mt-2 text-slate-400 [@media(max-height:760px)]:hidden">{t('ld_howSub')}</p>
          </div>
          <div className="mt-6 grid items-center gap-6 lg:grid-cols-[1.2fr_1fr] [@media(max-height:760px)]:mt-4">
            {/* Map + live card */}
            <div className="card relative overflow-hidden p-4 sm:p-6">
              <div className="fog-layer animate-fogA opacity-30" />
              <div className="relative">
                <RouteMap progress={routeProgress} step={step} />
                <AnimatePresence mode="wait">
                  <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}
                    className={`mt-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-night-900/80 p-4 ring-1 ${c ? c.ring : 'ring-lamp-400/30'}`}>
                    <div>
                      <div className={`font-display text-xl font-bold ${c ? c.text : 'text-lamp-300'}`}>{s.level ? t(s.level) : t('ld_jSaved')}</div>
                      <div className="text-sm text-slate-400">{s.delay ? t('late', { d: s.delay }) : t('onTime')} · {s.spare >= 0 ? t('ld_jSpare', { m: s.spare }) : t('ld_jShort', { m: -s.spare })}</div>
                    </div>
                    {step === 3 && (
                      <div className="flex flex-col gap-1.5 text-xs">
                        <span className="chip bg-lamp-400/15 text-lamp-300"><TrainFront size={13} /> 13213 · 4:20 pm · {t('platform')} 2</span>
                        <span className="chip bg-safe/15 text-green-300"><MessageCircle size={13} /> {t('ld_f5t')}</span>
                      </div>
                    )}
                    {step === 2 && <span className="chip bg-risk/15 text-amber-300"><Bell size={13} /> {t('ld_phAlertRisk')}</span>}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            {/* Steps */}
            <ol className="relative space-y-2">
              {/* line that fills as the trip goes on */}
              <span className="absolute bottom-6 left-[31px] top-6 hidden w-[2px] bg-white/10 sm:block" />
              <motion.span className="absolute left-[31px] top-6 hidden w-[2px] origin-top bg-lamp-400 sm:block" style={{ height: 'calc(100% - 3rem)' }} animate={{ scaleY: step / 3 }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
              {STEPS.map((x, i) => (
                <li key={x.t} className={`relative ${i === step ? '' : 'hidden sm:block'}`}>
                  <motion.div animate={{ opacity: i === step ? 1 : 0.45 }} className={`flex gap-4 rounded-2xl border px-4 py-3 transition-colors ${i === step ? 'border-lamp-400/40 bg-lamp-400/5 shadow-[0_0_40px_-12px_rgba(255,200,87,.45)]' : 'border-transparent'}`}>
                    <motion.span animate={{ scale: i === step ? 1.1 : 1 }} className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${i <= step ? 'bg-lamp-400 text-ink' : 'bg-night-800 text-slate-500'}`}><x.icon size={15} /></motion.span>
                    <div className="min-w-0">
                      <h3 className="font-display font-semibold">{i + 1}. {t(x.t)}</h3>
                      <AnimatePresence initial={false}>
                        {i === step && (
                          <motion.p key="d" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden text-sm text-slate-400">
                            <span className="block pt-1">{t(x.d)}</span>
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
