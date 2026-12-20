import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { Bell, Bot, ChevronDown, Clock, Database, Globe, KeyRound, Smartphone, Zap } from 'lucide-react';
import { useLang } from '../../lib/i18n.jsx';
import { SectionHead, later, reveal } from './shared.jsx';

const FLOW = [
  { name: 'EventBridge', icon: Clock, k: 'ld_flow1', say: 'ld_awsSay1' },
  { name: 'Lambda', icon: Zap, k: 'ld_flow2', say: 'ld_awsSay2' },
  { name: 'DynamoDB', icon: Database, k: 'ld_flow3', say: 'ld_awsSay3' },
  { name: 'SNS', icon: Bell, k: 'ld_flow4', say: 'ld_awsSay4' },
  { name: null, icon: Smartphone, k: 'ld_flow5', say: 'ld_awsSay5' },
];
const LOOP_MS = 9000;

// A small train used to carry one trip check from service to service.
function MiniTrain() {
  return (
    <svg width="46" height="22" viewBox="0 0 46 22" aria-hidden="true">
      <rect x="1" y="3" width="18" height="13" rx="3" fill="#1d2a4a" stroke="#4b5d8c" />
      <rect x="4" y="6" width="5" height="4" rx="1" fill="#ffc857" /><rect x="11" y="6" width="5" height="4" rx="1" fill="#ffc857" opacity=".7" />
      <path d="M21 3 h12 q8 0 11 8 v5 h-23 z" fill="#2b3d66" stroke="#4b5d8c" />
      <rect x="21" y="12" width="23" height="2" fill="#f59e0b" />
      <circle cx="42" cy="9" r="2" fill="#fff4d6" />
      {[6, 14, 26, 38].map((cx) => <circle key={cx} cx={cx} cy="18" r="2.6" fill="#0b1220" stroke="#94a3b8" strokeWidth="1" />)}
    </svg>
  );
}

// EventBridge -> Lambda -> DynamoDB -> SNS -> phone, with a train moving along
// the line. Each stop lights up when the train reaches it, with one plain line.
function AwsFlow() {
  const { t } = useLang();
  const ref = useRef(null);
  const inView = useInView(ref, { margin: '-80px' });
  const still = useReducedMotion();
  const prog = useMotionValue(still ? 1 : 0);
  const left = useTransform(prog, (v) => `${10 + v * 80}%`);
  const width = useTransform(prog, (v) => `${v * 80}%`);
  const [stop, setStop] = useState(still ? 4 : 0);

  useEffect(() => {
    if (!inView || still) return undefined;
    let raf;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (((now - t0) % LOOP_MS) / LOOP_MS) / 0.85);
      const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      prog.set(e);
      setStop(Math.min(4, Math.round(e * 4)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, still, prog]);

  return (
    <motion.div {...reveal} ref={ref} className="card relative mt-12 overflow-hidden p-5 sm:p-8">
      <div className="relative grid grid-cols-5 gap-1 sm:gap-4">
        {/* rail */}
        <div className="absolute left-[10%] right-[10%] top-[22px] h-2 sm:top-[34px]" style={{ background: 'linear-gradient(rgb(var(--slate-600)),rgb(var(--slate-600))) top/100% 2px no-repeat, linear-gradient(rgb(var(--slate-600)),rgb(var(--slate-600))) bottom/100% 2px no-repeat, repeating-linear-gradient(90deg, rgb(var(--slate-600) / .6) 0 4px, transparent 4px 14px)' }} />
        <motion.div className="absolute left-[10%] top-[25px] h-[2px] bg-gradient-to-r from-lamp-400 to-lamp-500 shadow-[0_0_10px_rgba(255,200,87,.8)] sm:top-[37px]" style={{ width }} />
        <motion.div className="absolute top-[4px] z-20 -translate-x-1/2 drop-shadow-[0_0_8px_rgba(255,200,87,.6)] sm:top-[16px]" style={{ left }}><MiniTrain /></motion.div>
        {FLOW.map((f, i) => {
          const on = i <= stop;
          return (
            <div key={f.k} className="relative z-10 flex flex-col items-center text-center">
              <motion.span
                animate={on ? { y: -3, scale: 1.06 } : { y: 0, scale: 1 }}
                className={`grid h-12 w-12 place-items-center rounded-2xl border bg-night-900 transition-colors duration-300 sm:h-[72px] sm:w-[72px] ${on ? 'border-lamp-400 shadow-[0_0_0_6px_rgba(255,200,87,.12),0_0_28px_rgba(255,200,87,.35)]' : 'border-white/10'}`}
              >
                <motion.span animate={i === 4 && stop === 4 && !still ? { rotate: [0, -12, 12, -12, 12, 0] } : { rotate: 0 }} transition={{ duration: 0.6, repeat: i === 4 && stop === 4 ? Infinity : 0, repeatDelay: 0.4 }}>
                  <f.icon className={on ? 'text-lamp-400' : 'text-slate-500'} size={24} />
                </motion.span>
              </motion.span>
              <b className="mt-2 text-[11px] sm:mt-3 sm:text-base">{f.name || t('ld_awsPhone')}</b>
              <span className="hidden text-xs text-slate-400 sm:block">{t(f.k)}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-6 min-h-[52px] text-center sm:text-lg" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.p key={stop} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="mx-auto max-w-2xl">
            <b className="text-lamp-400">{FLOW[stop].name || t('ld_awsPhone')}</b> · {t(FLOW[stop].say)}
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

const SERVICES = [
  ['Amazon EventBridge', 'ld_aws1', Clock],
  ['AWS Lambda', 'ld_aws2', Zap],
  ['Amazon DynamoDB', 'ld_aws3', Database],
  ['Amazon SNS', 'ld_aws4', Bell],
  ['Amazon Cognito', 'ld_aws5', KeyRound],
  ['API Gateway + Amplify', 'ld_aws6', Globe],
  ['Amazon Bedrock', 'ld_aws7', Bot],
];

export function Aws() {
  const { t } = useLang();
  return (
    <section id="aws" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-24">
      <SectionHead tag={t('ld_awsTag')} title={t('ld_awsTitle')} sub={t('ld_awsSub')} />
      <AwsFlow />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICES.map(([name, k, I], i) => (
          <motion.div key={name} {...later(i % 4, 0.06)} className="flex items-center gap-3 rounded-xl border border-white/10 bg-night-900/60 px-4 py-3">
            <I size={18} className="shrink-0 text-lamp-400" />
            <div><div className="text-sm font-semibold">{name}</div><div className="text-xs text-slate-400">{t(k)}</div></div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function Faq() {
  const { t } = useLang();
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="relative mx-auto max-w-3xl scroll-mt-24 px-4 py-20">
      <SectionHead title={t('ld_faqTitle')} />
      <div className="mt-10 space-y-3">
        {[1, 2, 3, 4, 5].map((n, i) => (
          <motion.div key={n} {...later(i, 0.06)} className={`card p-0 transition ${open === i ? 'border-lamp-400/30' : ''}`}>
            <button className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              {t(`ld_q${n}`)} <ChevronDown className={`shrink-0 transition ${open === i ? 'rotate-180 text-lamp-400' : ''}`} size={18} />
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-5 pb-5 text-slate-400">{t(`ld_a${n}`)}</motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
