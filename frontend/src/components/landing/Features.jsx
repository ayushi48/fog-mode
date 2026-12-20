import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Bot, CloudFog, Footprints, Gauge, History, Languages, Luggage, WifiOff, MapPin, MessageCircle, SlidersHorizontal, TrainFront, Timer } from 'lucide-react';
import { useLang } from '../../lib/i18n.jsx';
import { STATIONS, stn } from '../../lib/stations.js';
import { LEVEL, SectionHead, Tilt, flipIn } from './shared.jsx';

function useTick(ms, n) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % n), ms);
    return () => clearInterval(id);
  }, [ms, n]);
  return i;
}

function Tile({ icon: Icon, title, text, className = '', children, i = 0 }) {
  return (
    <Tilt {...flipIn(i)} outerClass={className} className="card flex flex-col overflow-hidden">
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-lamp-400/0 blur-3xl transition duration-500 group-hover:bg-lamp-400/15" />
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lamp-400/10 text-lamp-400 transition group-hover:bg-lamp-400 group-hover:text-ink"><Icon size={19} /></span>
        <h3 className="font-display font-semibold">{title}</h3>
      </div>
      <p className="mt-2 text-sm text-slate-400">{text}</p>
      {children && <div className="mt-4 flex-1">{children}</div>}
    </Tilt>
  );
}

function StatusDemo() {
  const { t } = useLang();
  const L = ['SAFE', 'AT_RISK', 'LIKELY_MISS'];
  const i = useTick(2400, 3);
  const data = [[18, '80%'], [9, '45%'], [2, '10%']][i];
  const c = LEVEL[L[i]];
  return (
    <div className={`rounded-2xl bg-night-900/80 p-5 ring-1 ${c.ring}`}>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className={`font-display text-4xl font-bold ${c.text}`}>{t(L[i])}</motion.div>
      </AnimatePresence>
      <p className="mt-1 text-sm text-slate-300">{t('youllHave', { gap: data[0], need: 8 })}</p>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/10">
        <motion.div className={`h-full ${c.bg}`} animate={{ width: data[1] }} transition={{ duration: 0.8 }} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        {[[t('train1'), t('late', { d: [5, 14, 26][i] })], [t('trend'), t(['steady', 'rising', 'rising'][i])], [t('confidence'), `${[96, 88, 91][i]}%`]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-night-800 p-2"><div className="text-slate-500">{k}</div><b>{v}</b></div>
        ))}
      </div>
    </div>
  );
}

function NextTrainsDemo() {
  const { t } = useLang();
  const list = [['13213', 'Magadh Link', '4:20 pm', 2], ['12309', 'Rajdhani', '5:05 pm', 4], ['15645', 'Express', '6:40 pm', 1]];
  return (
    <div className="space-y-2">
      {list.map(([no, name, at, p], k) => (
        <motion.div key={no} initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + k * 0.15 }}
          className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${k === 0 ? 'bg-lamp-400/10 ring-1 ring-lamp-400/30' : 'bg-night-900/70'}`}>
          <span className="flex items-center gap-2"><TrainFront size={14} className="text-lamp-400" /> <b>{no}</b> <span className="text-slate-400">{name}</span></span>
          <span className="text-xs text-slate-300">{at} · {t('platform')} {p}</span>
        </motion.div>
      ))}
    </div>
  );
}

function AlertsDemo() {
  const { t } = useLang();
  const i = useTick(2000, 3);
  const items = [t('ld_phAlertRisk'), t('ld_phAlertMiss'), t('SAFE')];
  return (
    <div className="relative h-24">
      <AnimatePresence>
        <motion.div key={i} initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.95 }} transition={{ duration: 0.4 }}
          className="absolute inset-x-0 top-2 flex gap-2 rounded-xl border border-lamp-400/30 bg-night-900/90 p-3 text-xs shadow-lg">
          <Bell size={15} className="shrink-0 text-lamp-400" /> {items[i]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function TimelineDemo() {
  const { t } = useLang();
  return (
    <ol className="relative ml-2 space-y-3 border-l border-white/10 pl-4 text-xs">
      {[['ld_tlA', '#22c55e'], ['ld_tlB', '#94a3b8'], ['ld_tlC', '#f59e0b']].map(([k, col], i) => (
        <motion.li key={k} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.25 }} className="relative">
          <span className="absolute -left-[21px] top-0.5 h-2.5 w-2.5 rounded-full" style={{ background: col }} />
          {t(k)}
        </motion.li>
      ))}
    </ol>
  );
}

function WhatsAppDemo() {
  const { t, lang } = useLang();
  const lines = [
    t('shDelay', { d: 26, unit: t('shMinutes') }),
    t('shTrain', { train: '12407 Saryu Intercity', from: stn('NDLS', lang), to: stn('CNB', lang) }),
    t('shBackup', { train: '13213 Magadh Link', at: '4:20 pm' }),
    t('shReach', { s: stn('PNBE', lang), t: '9:55 pm' }),
    t('shLive'),
  ];
  return (
    <div className="force-dark rounded-2xl bg-[#0b141a] p-3">
      <motion.div initial={{ opacity: 0, y: 14, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.2 }}
        className="ml-auto max-w-[92%] rounded-2xl rounded-tr-sm bg-[#005c4b] p-3 text-[13px] leading-relaxed text-slate-100 shadow">
        <div className="mb-1 text-[11px] font-semibold text-emerald-200">{t('ld_bubbleFrom')}</div>
        {lines.map((l, i) => <div key={i}>{l}</div>)}
        <div className="text-sky-300 underline">fogmode.app/share/rAoSWC2B</div>
        <div className="mt-1 text-right text-[10px] text-emerald-200/70">8:12 pm ✓✓</div>
      </motion.div>
    </div>
  );
}

function FogMeter() {
  const { t } = useLang();
  return (
    <div className="rounded-xl bg-night-900/70 p-3">
      <div className="flex justify-between text-xs"><span className="text-slate-400">{t('ld_fogLevel')}</span><b className="text-amber-300">{t('ld_fogHigh')}</b></div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full bg-gradient-to-r from-slate-300 via-amber-300 to-red-400" initial={{ width: 0 }} whileInView={{ width: '78%' }} viewport={{ once: true }} transition={{ duration: 1.2, delay: 0.2 }} />
      </div>
    </div>
  );
}

function LeaveNow() {
  const { t } = useLang();
  const [s, setS] = useState(14 * 60 + 59);
  useEffect(() => {
    const id = setInterval(() => setS((x) => (x <= 0 ? 15 * 60 : x - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const pct = s / (15 * 60);
  return (
    <div className="flex items-center gap-4">
      <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="27" className="stroke-night-700" strokeWidth="6" fill="none" />
        <circle cx="32" cy="32" r="27" stroke="#ffc857" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={170} strokeDashoffset={170 * (1 - pct)} transform="rotate(-90 32 32)" style={{ transition: 'stroke-dashoffset 1s linear' }} />
      </svg>
      <div>
        <div className="text-xs text-slate-400">{t('ld_leaveIn')}</div>
        <div className="font-display text-2xl font-bold tabular-nums">{String(Math.floor(s / 60)).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}</div>
      </div>
    </div>
  );
}

function AiDemo() {
  const { t } = useLang();
  const full = t('ld_aiA');
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = setInterval(() => setN((x) => (x >= full.length + 40 ? 0 : x + 1)), 45);
    return () => clearInterval(id);
  }, [full]);
  return (
    <div className="space-y-2 text-sm">
      <div className="ml-auto w-fit rounded-2xl rounded-tr-sm bg-lamp-400 px-3 py-2 font-medium text-ink">{t('ld_aiQ')}</div>
      <div className="flex gap-2">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-night-700"><Bot size={14} className="text-lamp-400" /></span>
        <div className="min-h-[3rem] rounded-2xl rounded-tl-sm bg-night-900/80 px-3 py-2 text-slate-200">
          {full.slice(0, n)}<span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse bg-lamp-400" />
        </div>
      </div>
    </div>
  );
}

function LangDemo() {
  const i = useTick(1600, 2);
  const words = [['Safe', 'At risk', 'Likely miss'], ['सुरक्षित', 'खतरे में', 'छूट सकती है']][i];
  return (
    <div className="flex flex-wrap gap-2">
      {words.map((w, k) => (
        <AnimatePresence key={k} mode="wait">
          <motion.span key={w} initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: -90, opacity: 0 }} transition={{ duration: 0.3, delay: k * 0.08 }}
            className={`chip ${['bg-safe/15 text-green-300', 'bg-risk/15 text-amber-300', 'bg-miss/15 text-red-300'][k]}`}>{w}</motion.span>
        </AnimatePresence>
      ))}
    </div>
  );
}

function SimDemo() {
  const [v, setV] = useState(30);
  useEffect(() => {
    let up = true;
    const id = setInterval(() => setV((x) => { if (x >= 85) up = false; if (x <= 15) up = true; return x + (up ? 3 : -3); }), 120);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="space-y-2">
      <div className="h-2 rounded-full bg-white/10"><div className="relative h-2 rounded-full bg-lamp-400" style={{ width: `${v}%` }}><span className="absolute -right-2 -top-1 h-4 w-4 rounded-full bg-lamp-300 shadow" /></div></div>
      <div className="flex gap-2 text-[11px] text-slate-400"><span className="chip bg-white/5"><CloudFog size={12} /> +5</span><span className="chip bg-white/5"><WifiOff size={12} /></span><span className="chip bg-white/5"><MapPin size={12} /> 5→2</span></div>
    </div>
  );
}

function StationMarquee() {
  const { lang } = useLang();
  const names = STATIONS.map((s) => stn(s.code, lang));
  return (
    <div className="relative overflow-hidden" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 15%, #000 85%, transparent)' }}>
      <div className="flex w-max animate-slideLeft gap-2">
        {[...names, ...names].map((n, i) => <span key={i} className="chip whitespace-nowrap bg-night-900/80 text-slate-300"><MapPin size={11} className="text-lamp-400" /> {n}</span>)}
      </div>
    </div>
  );
}

function ChangeDemo() {
  const { t } = useLang();
  const i = useTick(1800, 3);
  const opts = [[Footprints, 'trSame', 2], [Footprints, 'trBridge', 8], [Luggage, 'trAssist', 15]];
  return (
    <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
      {opts.map(([I, k, m], n) => (
        <div key={k} className={`rounded-xl border p-2 transition ${n === i ? 'border-lamp-400 bg-lamp-400/10 text-white' : 'border-white/10 text-slate-500'}`}>
          <I size={14} className="mx-auto" /><div className="mt-1 leading-tight">{t(k)}</div><b>{t('mins', { m })}</b>
        </div>
      ))}
    </div>
  );
}

export default function Features() {
  const { t } = useLang();
  return (
    <section id="features" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-24">
      <SectionHead tag={t('ld_featTag')} title={t('ld_featTitle')} sub={t('ld_featSub')} />
      <div className="mt-12 grid auto-rows-auto gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Tile i={0} icon={Gauge} title={t('ld_f1t')} text={t('ld_f1')} className="lg:col-span-2"><StatusDemo /></Tile>
        <Tile i={1} icon={TrainFront} title={t('ld_f2t')} text={t('ld_f2')} className="lg:col-span-2"><NextTrainsDemo /></Tile>
        <Tile i={2} icon={Bell} title={t('ld_f3t')} text={t('ld_f3')}><AlertsDemo /></Tile>
        <Tile i={3} icon={History} title={t('ld_f4t')} text={t('ld_f4')}><TimelineDemo /></Tile>
        <Tile i={0} icon={MessageCircle} title={t('ld_f5t')} text={t('ld_f5')} className="lg:col-span-2"><WhatsAppDemo /></Tile>
        <Tile i={1} icon={CloudFog} title={t('ld_f6t')} text={t('ld_f6')}><FogMeter /></Tile>
        <Tile i={2} icon={Timer} title={t('ld_f7t')} text={t('ld_f7')}><LeaveNow /></Tile>
        <Tile i={3} icon={Footprints} title={t('ld_f12t')} text={t('ld_f12')}><ChangeDemo /></Tile>
        <Tile i={0} icon={Languages} title={t('ld_f9t')} text={t('ld_f9')}><LangDemo /></Tile>
        <Tile i={1} icon={Bot} title={t('ld_f8t')} text={t('ld_f8')} className="lg:col-span-2"><AiDemo /></Tile>
        <Tile i={2} icon={SlidersHorizontal} title={t('ld_f10t')} text={t('ld_f10')}><SimDemo /></Tile>
        <Tile i={3} icon={MapPin} title={t('ld_f11t')} text={t('ld_f11')}><StationMarquee /></Tile>
      </div>
    </section>
  );
}
