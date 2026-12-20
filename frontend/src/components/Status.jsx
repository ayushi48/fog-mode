import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRightLeft, CheckCircle2, CloudFog, TrainFront, TrendingDown, TrendingUp, Minus, XCircle } from 'lucide-react';
import { useLang } from '../lib/i18n.jsx';
import { fmtTime } from '../lib/format.js';

export const LEVEL_STYLE = {
  SAFE: { dot: 'bg-safe', text: 'text-green-300', ring: 'ring-safe/40', bg: 'from-safe/25', chip: 'bg-safe/15 text-green-300', Icon: CheckCircle2, emoji: '🟢' },
  AT_RISK: { dot: 'bg-risk', text: 'text-amber-300', ring: 'ring-risk/40', bg: 'from-risk/25', chip: 'bg-risk/15 text-amber-300', Icon: AlertTriangle, emoji: '🟡' },
  LIKELY_MISS: { dot: 'bg-miss', text: 'text-red-300', ring: 'ring-miss/40', bg: 'from-miss/25', chip: 'bg-miss/15 text-red-300', Icon: XCircle, emoji: '🔴' },
};

export function StatusBadge({ level, uncertain, small }) {
  const { t } = useLang();
  const s = LEVEL_STYLE[level] || LEVEL_STYLE.AT_RISK;
  return (
    <span className={`chip ${s.chip} ${small ? '' : 'text-sm'}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
      {t(level)}
      {uncertain && <span className="opacity-80">· {t('uncertain')}</span>}
    </span>
  );
}

// Where Train 1's delay comes from: real RailRadar data, or the sample feed.
function DataSource({ feed }) {
  const { t } = useLang();
  const live = feed?.source === 'live' && feed?.mode === 'auto';
  return (
    <div className={`mt-1 flex items-center justify-end gap-1.5 text-[11px] ${live ? 'text-safe' : 'text-slate-500'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${live ? 'animate-pulse bg-safe' : 'bg-slate-500'}`} />
      {live ? t('srcLiveTrain') : feed?.mode === 'manual' ? t('srcSimTrain') : t('srcSampleTrain')}
    </div>
  );
}

function Freshness({ ev }) {
  const { t } = useLang();
  if (ev.ageMin == null) return <span>{t('noData')}</span>;
  if (ev.ageMin <= 1) return <span>{t('justNow')}</span>;
  return <span className={ev.ageMin > 15 ? 'text-amber-300' : ''}>{t('lastUpdate', { age: ev.ageMin })}</span>;
}

export function StatusCard({ view }) {
  const { t } = useLang();
  const ev = view.eval;
  const s = LEVEL_STYLE[ev.level];
  const TrendIcon = ev.trend === 'rising' ? TrendingUp : ev.trend === 'falling' ? TrendingDown : Minus;
  return (
    <motion.div key={ev.level} initial={{ scale: 0.97, opacity: 0.5, rotateX: -8 }} animate={{ scale: 1, opacity: 1, rotateX: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} style={{ transformPerspective: 1000 }} className={`card glow-border relative overflow-hidden bg-gradient-to-br ${s.bg} to-night-800/80 ring-1 ${s.ring}`}>
      <div className="fog-layer animate-fogA opacity-20" />
      <div className={`pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full ${s.dot} opacity-10 blur-3xl`} />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className={`flex items-center gap-2 font-display text-3xl font-bold sm:text-4xl ${s.text}`}>
            <span className="relative grid h-11 w-11 place-items-center">
              <span className={`absolute inset-0 rounded-full ${s.dot} opacity-30 animate-pulseRing`} />
              <s.Icon size={34} className="relative" />
            </span>
            {t(ev.level)}
          </div>
          <p className="mt-2 text-lg text-slate-100">{ev.gapMin < 0 ? t('tooLate', { m: -ev.gapMin, need: ev.transfer.min }) : t('youllHave', { gap: ev.gapMin, need: ev.transfer.min })}</p>
          {view.trip.pendingLevel && (
            <p className="mt-1 text-sm text-slate-400">⏳ {t('waiting')} ({t(view.trip.pendingLevel)})</p>
          )}
        </div>
        <div className="text-right text-sm text-slate-300">
          <div className="flex items-center justify-end gap-1.5"><CloudFog size={15} /> <Freshness ev={ev} /></div>
          <DataSource feed={view.trip.feeds?.leg1} />
          <div className="mt-1">{t('confidence')}: <b>{ev.confidence}%</b></div>
          <div className="mt-2 h-1.5 w-32 overflow-hidden rounded-full bg-white/10">
            <motion.div className={`h-full ${ev.confidence >= 70 ? 'bg-safe' : ev.confidence >= 50 ? 'bg-risk' : 'bg-miss'}`} initial={{ width: 0 }} animate={{ width: `${ev.confidence}%` }} transition={{ duration: 0.9 }} />
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t('train1')} value={ev.observedDelay ? t('late', { d: ev.observedDelay }) : t('onTime')} />
        <Stat label={t('trend')} value={<span className="flex items-center gap-1"><TrendIcon size={16} /> {t(ev.trend)}{ev.projectedDelay !== ev.observedDelay ? ` · ${t('expectDelay', { d: ev.projectedDelay })}` : ''}</span>} />
        <Stat label={`${t('expected')} (${t('train1')})`} value={fmtTime(ev.expectedArr)} />
        <Stat label={`${t('departs')} (${t('train2')})`} value={fmtTime(ev.effectiveDep)} />
      </div>
      <BufferBar ev={ev} />
    </motion.div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-night-950/50 p-3">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-1 font-semibold">{value}</div>
    </div>
  );
}

// Visual: arrival → walk → departure on one line
export function BufferBar({ ev }) {
  const { t } = useLang();
  const start = Math.min(ev.expectedArr, ev.effectiveDep) - 10 * 60000;
  const end = Math.max(ev.expectedArr + ev.transfer.min * 60000, ev.effectiveDep) + 10 * 60000;
  const pct = (ms) => `${((ms - start) / (end - start)) * 100}%`;
  const walkEnd = ev.expectedArr + ev.transfer.min * 60000;
  const ok = walkEnd <= ev.effectiveDep;
  return (
    <div className="mt-6">
      <div className="relative h-12">
        <div className="absolute top-5 h-2 w-full rounded-full bg-white/10" />
        <motion.div className={`absolute top-5 h-2 rounded-full ${ok ? 'bg-safe/70' : 'bg-miss/70'}`} animate={{ left: pct(ev.expectedArr), width: `calc(${pct(walkEnd)} - ${pct(ev.expectedArr)})` }} transition={{ type: 'spring', stiffness: 90, damping: 18 }}>
          <span className="absolute inset-0 rounded-full opacity-60" style={{ backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,.35) 0 6px, transparent 6px 14px)', backgroundSize: '28px 100%', animation: 'stripes 1s linear infinite' }} />
        </motion.div>
        <Marker at={pct(ev.expectedArr)} label={<><TrainFront size={11} className="inline" /> {fmtTime(ev.expectedArr)}</>} />
        <Marker at={pct(ev.effectiveDep)} label={<><ArrowRightLeft size={11} className="inline" /> {fmtTime(ev.effectiveDep)}</>} top />
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-slate-500">
        <span>{t('barArrives')}</span>
        <span>{ok ? t('barSpare', { m: ev.slackMin }) : t('barShort', { m: Math.abs(ev.slackMin) })}</span>
        <span>{t('barLeaves')}</span>
      </div>
    </div>
  );
}

function Marker({ at, label, top }) {
  return (
    <motion.div className="absolute" animate={{ left: at }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} style={{ top: top ? 0 : 18 }}>
      <div className="-translate-x-1/2 whitespace-nowrap">
        {top ? (
          <>
            <div className="text-[11px] text-slate-300">{label}</div>
            <div className="mx-auto h-6 w-0.5 bg-white/60" />
          </>
        ) : (
          <>
            <div className="relative mx-auto h-4 w-4"><span className="absolute inset-0 rounded-full bg-lamp-400 animate-pulseRing" /><span className="relative block h-4 w-4 rounded-full border-2 border-night-900 bg-lamp-400" /></div>
            <div className="text-[11px] text-slate-300">{label}</div>
          </>
        )}
      </div>
    </motion.div>
  );
}
