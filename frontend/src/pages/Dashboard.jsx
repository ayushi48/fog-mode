import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bell, Plus, RotateCcw, TrainFront } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { useLang } from '../lib/i18n.jsx';
import { fmtDay, fmtTime } from '../lib/format.js';
import { StatusBadge, LEVEL_STYLE } from '../components/Status.jsx';
import { stn } from '../components/TripPanels.jsx';
import { Tilt, flipIn } from '../components/fx.jsx';
import TrainScene from '../components/landing/TrainScene.jsx';

const LINE = { SAFE: '#22c55e', AT_RISK: '#f59e0b', LIKELY_MISS: '#ef4444' };

// From → change station → to, with Train 1 shown where it is right now.
function MiniRoute({ trip, lang }) {
  const { t } = useLang();
  const level = trip.status === 'active' ? trip.eval?.level : null;
  const color = LINE[level] || '#64748b';
  const dep = trip.leg1.schedDep;
  const arr = trip.leg1.schedArr + (trip.eval?.observedDelay || 0) * 60000;
  const p = dep && arr > dep ? Math.min(1, Math.max(0, (Date.now() - dep) / (arr - dep))) : 0.5;
  const at = trip.status === 'active' ? p * 50 : 100;
  return (
    <div className="mt-5">
      <div className="relative mx-2 h-6">
        <div className="absolute top-1/2 h-[3px] w-full -translate-y-1/2 rounded-full bg-white/10" />
        <div className="absolute top-1/2 h-[3px] w-full -translate-y-1/2 rounded-full opacity-40" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #475569 0 4px, transparent 4px 10px)' }} />
        <motion.div className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${at}%` }} transition={{ duration: 1.2, ease: 'easeOut' }} />
        {[0, 50, 100].map((x) => (
          <span key={x} className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-lamp-400 bg-night-900" style={{ left: `${x}%` }} />
        ))}
        <motion.span className="absolute top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-night-950" style={{ background: color }} initial={{ left: '0%' }} animate={{ left: `${at}%` }} transition={{ duration: 1.2, ease: 'easeOut' }}>
          {level && <span className="absolute inset-0 rounded-full animate-pulseRing" style={{ background: color }} />}
          <TrainFront size={13} className="relative" />
        </motion.span>
      </div>
      <div className="mt-2 grid grid-cols-3 text-[11px] text-slate-400">
        <span className="truncate">{stn(trip.leg1.from, lang)}</span>
        <span className="truncate text-center">{t('rtChange')}: {stn(trip.leg1.to, lang)}</span>
        <span className="truncate text-right">{stn(trip.leg2.to, lang)}</span>
      </div>
    </div>
  );
}

function CountTile({ level, n, i }) {
  const { t } = useLang();
  const s = LEVEL_STYLE[level];
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }} className={`rounded-2xl border border-white/10 bg-night-950/60 px-4 py-3 backdrop-blur ${n ? `ring-1 ${s.ring}` : ''}`}>
      <div className={`font-display text-3xl font-bold ${n ? s.text : 'text-slate-500'}`}>{n}</div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400"><span className={`h-2 w-2 rounded-full ${s.dot}`} /> {t(level)}</div>
    </motion.div>
  );
}

export default function Dashboard() {
  const { api, user, isDemo } = useAuth();
  const { t, lang } = useLang();
  const [trips, setTrips] = useState(null);
  const [err, setErr] = useState('');
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    try {
      setTrips((await api.get('/trips')).trips);
      setErr('');
    } catch (e) {
      setErr(e.message);
    }
  }, [api]);

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [load]);

  const active = (trips || []).filter((x) => x.status === 'active' && x.eval);
  const count = (lv) => active.filter((x) => x.eval.level === lv).length;

  return (
    <div>
      {/* Welcome banner with the train passing below */}
      <div className="card glow-border relative overflow-hidden pb-40 sm:p-8 sm:pb-40">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-lamp-400/10 blur-3xl" />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="shine-text pb-1 font-display text-3xl font-bold sm:text-4xl">{t('hiName', { name: user?.name?.split(' ')[0] || '' })}</h1>
            <p className="mt-1 text-slate-400">{t('dashSub')}</p>
            <p className="mt-3 flex items-center gap-2 text-sm text-lamp-300">
              <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full rounded-full bg-lamp-400 animate-pulseRing" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lamp-400" /></span>
              {active.length === 1 ? t('dbWatching1') : active.length ? t('dbWatching', { n: active.length }) : t('dbWatching0')}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {isDemo && (
                <button className="btn-ghost" disabled={resetting} onClick={async () => { setResetting(true); try { await api.post('/demo/reset'); await load(); } finally { setResetting(false); } }}>
                  <RotateCcw size={16} className={resetting ? 'animate-spin' : ''} /> {resetting ? '…' : t('resetDemo')}
                </button>
              )}
              <Link to="/app/new" className="btn-primary group"><Plus size={16} className="transition group-hover:rotate-90" /> {t('newTrip')}</Link>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {['SAFE', 'AT_RISK', 'LIKELY_MISS'].map((lv, i) => <CountTile key={lv} level={lv} n={count(lv)} i={i} />)}
          </div>
        </div>
        <TrainScene tall={false} />
      </div>

      {err && <p className="mt-6 rounded-xl bg-miss/10 p-3 text-sm text-red-300">{err}</p>}
      {!trips && !err && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {[0, 1].map((k) => <div key={k} className="card h-56 animate-pulse bg-night-800/50" />)}
        </div>
      )}

      {trips?.length === 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card mt-8 py-14 text-center">
          <motion.div animate={{ x: [-20, 20, -20] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
            <TrainFront className="mx-auto text-lamp-400" size={40} />
          </motion.div>
          <h2 className="mt-4 font-display text-xl font-semibold">{t('noTrips')}</h2>
          <p className="mt-1 text-slate-400">{t('noTripsSub')}</p>
          <Link to="/app/new" className="btn-primary mt-6"><Plus size={16} /> {t('addFirst')}</Link>
        </motion.div>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {trips?.map((trip, i) => {
          const s = LEVEL_STYLE[trip.eval?.level] || LEVEL_STYLE.SAFE;
          const live = trip.status === 'active';
          const urgent = live && trip.eval && trip.eval.level !== 'SAFE';
          return (
            <Tilt key={trip.id} max={6} {...flipIn(i)} className={`rounded-2xl ${urgent ? 'glow-border' : ''}`}>
              <Link to={`/app/trips/${trip.id}`} className={`card block h-full bg-gradient-to-br ${live ? `${s.bg} to-night-800/80 ring-1 ${s.ring}` : 'opacity-70'} transition hover:border-white/20`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-400">{fmtDay(trip.leg2.schedDep, lang)}{trip.isDemo ? ` · ${t('demoTag')}` : ''}</div>
                    <h3 className="mt-1 truncate font-display text-xl font-semibold">{stn(trip.leg1.from, lang)} → {stn(trip.leg2.to, lang)}</h3>
                    <div className="text-sm text-slate-400">{t('via', { s: stn(trip.leg1.to, lang) })}</div>
                  </div>
                  {live && trip.eval ? <StatusBadge level={trip.eval.level} uncertain={trip.eval.uncertain} /> : <span className="chip bg-white/10">{trip.outcome === 'made' ? t('made') : trip.outcome === 'missed' ? t('missed') : t('done')}</span>}
                </div>
                <MiniRoute trip={trip} lang={lang} />
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-night-950/50 p-3">
                    <div className="text-[11px] uppercase text-slate-500">{t('train1')} · {trip.leg1.trainNo}</div>
                    <div className="font-semibold">{t('arrives', { t: fmtTime(trip.leg1.schedArr) })}</div>
                    <div className={trip.eval?.observedDelay ? 'text-amber-300' : 'text-green-300'}>{trip.eval?.observedDelay ? t('late', { d: trip.eval.observedDelay }) : t('onTime')}</div>
                  </div>
                  <div className="rounded-xl bg-night-950/50 p-3">
                    <div className="text-[11px] uppercase text-slate-500">{t('train2')} · {trip.leg2.trainNo}</div>
                    <div className="font-semibold">{t('leaves', { t: fmtTime(trip.leg2.schedDep) })}</div>
                    {trip.eval && <div className="text-slate-300">{t('changeNeed', { gap: Math.max(0, trip.eval.gapMin), need: trip.eval.need })}</div>}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className={`flex items-center gap-1.5 ${trip.unread ? 'text-lamp-300' : 'text-slate-400'}`}>
                    <Bell size={14} className={trip.unread ? 'animate-wiggle' : ''} />
                    {trip.unread === 1 ? t('newAlert1') : trip.unread ? t('newAlertsN', { n: trip.unread }) : t('noNewAlerts')}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-lamp-300">{t('open')} <ArrowRight size={15} className="transition group-hover:translate-x-1" /></span>
                </div>
              </Link>
            </Tilt>
          );
        })}
      </div>
    </div>
  );
}
