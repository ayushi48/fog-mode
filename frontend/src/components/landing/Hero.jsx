import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRightLeft, Bell, CheckCircle2, ChevronDown, CloudFog, MapPin, ShieldCheck, TrainFront } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider.jsx';
import { useLang } from '../../lib/i18n.jsx';
import { FogBackground } from '../Brand.jsx';
import TrainScene from './TrainScene.jsx';
import { DemoButton, LEVEL, Tilt } from './shared.jsx';
import { Stars } from '../fx.jsx';

const STATES = [
  { level: 'SAFE', gap: 18, d: 5, conf: 96, bar: '80%', alert: null },
  { level: 'AT_RISK', gap: 9, d: 14, conf: 88, bar: '45%', alert: 'ld_phAlertRisk' },
  { level: 'LIKELY_MISS', gap: 2, d: 26, conf: 91, bar: '12%', alert: 'ld_phAlertMiss' },
];

function LivePhone() {
  const { t } = useLang();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % STATES.length), 3000);
    return () => clearInterval(id);
  }, []);
  const s = STATES[i];
  const c = LEVEL[s.level];
  return (
    <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} className="relative mx-auto w-[300px]">
      <div className="absolute -inset-12 rounded-full bg-lamp-400/10 blur-3xl" />
      <div className="relative rounded-[2.4rem] border border-white/15 bg-night-900/90 p-4 shadow-2xl shadow-black/60 backdrop-blur">
        <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-white/15" />
        <div className="text-xs text-slate-400">{t('ld_phRoute')}</div>
        <AnimatePresence mode="wait">
          <motion.div key={s.level} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }} className={`mt-3 rounded-2xl bg-night-800 p-4 ring-1 ${c.ring}`}>
            <div className={`flex items-center gap-2 font-display text-2xl font-bold ${c.text}`}>
              <span className="relative flex h-3 w-3">
                <span className={`absolute inline-flex h-full w-full rounded-full ${c.bg} animate-pulseRing`} />
                <span className={`relative inline-flex h-3 w-3 rounded-full ${c.bg}`} />
              </span>
              {t(s.level)}
            </div>
            <div className="mt-1 text-sm text-slate-200">{t('youllHave', { gap: s.gap, need: 8 })}</div>
            <div className="mt-3 flex justify-between text-xs text-slate-400">
              <span>{t('ld_phDelay', { d: s.d })}{s.d > 5 ? ' ↗' : ''}</span>
              <span>{t('ld_phConf', { c: s.conf })}</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <motion.div className={`h-full ${c.bg}`} initial={{ width: 0 }} animate={{ width: s.bar }} transition={{ duration: 0.8 }} />
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="mt-3 space-y-2 text-xs">
          <div className="flex justify-between rounded-xl bg-night-800/70 p-3"><span className="flex items-center gap-1.5"><TrainFront size={13} className="text-lamp-400" /> {t('ld_phArr')}</span><b>2:55 pm</b></div>
          <div className="flex justify-between rounded-xl bg-night-800/70 p-3"><span className="flex items-center gap-1.5"><ArrowRightLeft size={13} className="text-lamp-400" /> {t('ld_phLeaves')}</span><b>3:20 pm · {t('ld_phPlat')}</b></div>
        </div>
        <div className="h-20">
          <AnimatePresence>
            {s.alert && (
              <motion.div key={s.alert} initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} className="mt-3 flex gap-2 rounded-xl border border-lamp-400/30 bg-lamp-400/10 p-3 text-xs">
                <Bell size={16} className="shrink-0 text-lamp-400" />
                <span>{t(s.alert)}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

// Little alert cards that float around the phone, one after another.
const NOTES = [
  { k: 'ld_n1', icon: MapPin, pos: '-left-24 top-10', c: 'text-sky-300' },
  { k: 'ld_n2', icon: CloudFog, pos: '-right-20 top-36', c: 'text-amber-300' },
  { k: 'ld_n3', icon: CheckCircle2, pos: '-left-28 bottom-24', c: 'text-green-300' },
  { k: 'ld_n4', icon: ShieldCheck, pos: '-right-24 bottom-6', c: 'text-green-300' },
];
function FloatingNotes() {
  const { t } = useLang();
  return NOTES.map((n, i) => (
    <motion.div key={n.k} className={`absolute z-20 hidden xl:block ${n.pos}`}
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 0.9], y: [10, 0, -8, -16] }}
      transition={{ duration: 6, times: [0, 0.12, 0.8, 1], repeat: Infinity, delay: 1.5 + i * 1.5, repeatDelay: 0 }}>
      <div className="flex max-w-[210px] items-center gap-2 rounded-2xl border border-white/10 bg-night-800/90 px-3 py-2 text-xs shadow-xl shadow-black/40 backdrop-blur">
        <n.icon size={15} className={`shrink-0 ${n.c}`} /> <span className="text-slate-200">{t(n.k)}</span>
      </div>
    </motion.div>
  ));
}

// Words of the title appear one by one.
function Words({ text, wordClass = '', delay = 0 }) {
  return (
    <span>
      {text.split(' ').map((w, i) => (
        <motion.span key={i} className={`inline-block ${wordClass}`} initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: delay + i * 0.07, duration: 0.5 }}>
          {w}&nbsp;
        </motion.span>
      ))}
    </span>
  );
}

export default function Hero() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  return (
    <section className="relative flex min-h-screen items-center overflow-hidden pt-24">
      <Stars />
      <FogBackground strong />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-lamp-400/5 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-56 lg:grid-cols-[1.15fr_1fr]">
        <div key={lang}>
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="chip border border-white/10 bg-white/5 text-slate-300">
            <CloudFog size={14} /> {t('ld_chip')}
          </motion.span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-tight sm:text-6xl">
            <Words text={t('ld_h1a')} />
            <br />
            <Words text={t('ld_h1b')} delay={0.35} wordClass="bg-gradient-to-r from-lamp-300 to-lamp-500 bg-clip-text pb-1 text-transparent" />
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-5 max-w-xl text-lg text-slate-300">{t('ld_heroP')}</motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="mt-8 flex flex-wrap items-start gap-3">
            <DemoButton />
            {!user && <Link to="/signup" className="btn-ghost px-6 py-3 text-base">{t('ld_createAcc')}</Link>}
          </motion.div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mt-4 text-xs text-slate-500">{t('ld_demoNote')}</motion.p>
        </div>
        <Tilt max={7} outerClass="relative" initial={{ opacity: 0, scale: 0.9, rotate: 2 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.9, delay: 0.3 }}>
          <LivePhone />
          <FloatingNotes />
        </Tilt>
      </div>
      <a href="#problem" className="absolute bottom-56 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center text-xs text-slate-500 hover:text-slate-300 md:flex">
        {t('ld_scroll')}
        <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}><ChevronDown size={18} /></motion.span>
      </a>
      <TrainScene />
    </section>
  );
}
