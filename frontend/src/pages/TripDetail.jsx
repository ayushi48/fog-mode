import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRightLeft, Bell, Calendar, Trash2, TrainFront } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { useLang } from '../lib/i18n.jsx';
import { fmtDay, fmtTime } from '../lib/format.js';
import { StatusCard } from '../components/Status.jsx';
import { LevelGlow } from '../components/fx.jsx';

// A dashed line that flows like a moving train, between two route chips.
function Flow() {
  return (
    <svg className="hidden h-3 w-10 shrink-0 sm:block" viewBox="0 0 40 12" aria-hidden="true">
      <line x1="0" y1="6" x2="33" y2="6" stroke="#ffc857" strokeWidth="2" strokeDasharray="4 4" className="animate-dash" />
      <path d="M32 1 L40 6 L32 11" fill="#ffc857" />
    </svg>
  );
}
const Chip = ({ icon: Icon, children, i }) => (
  <motion.span initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.15 + i * 0.12 }}
    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-night-900/70 px-3 py-1.5 text-xs text-slate-200 backdrop-blur">
    <Icon size={13} className="shrink-0 text-lamp-400" /> {children}
  </motion.span>
);
import { alertText, AdvicePanel, AlertsPanel, InfoCards, NextTrainsPanel, SharePanel, SimulatorPanel, TimelinePanel, WhyPanel, stn } from '../components/TripPanels.jsx';

export default function TripDetail() {
  const { id } = useParams();
  const { api } = useAuth();
  const { t, lang } = useLang();
  const nav = useNavigate();
  const [view, setView] = useState(null);
  const [err, setErr] = useState('');
  const [gone, setGone] = useState(false); // trip no longer exists (404)
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const lastAlertId = useRef(null);

  const apply = useCallback((v) => {
    const newest = v.trip.alerts?.[0];
    if (newest && lastAlertId.current && newest.id !== lastAlertId.current) setToast(newest);
    if (newest) lastAlertId.current = newest.id;
    else lastAlertId.current = 'none';
    setView(v);
  }, []);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      apply(await api.get(`/trips/${id}`));
      setErr('');
    } catch (e) {
      setErr(e.message);
      if (e.status === 404) setGone(true);
    }
  }, [api, id, apply]);

  useEffect(() => {
    if (gone) return undefined; // trip was deleted: stop asking for it
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load, gone]);

  useEffect(() => {
    if (!toast) return;
    const tm = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(tm);
  }, [toast]);

  async function act(fn) {
    setBusy(true);
    try {
      apply(await fn());
    } catch (e) {
      setErr(e.message);
      if (e.status === 404) setGone(true);
    } finally {
      setBusy(false);
    }
  }

  if (gone) {
    return (
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card mx-auto mt-10 max-w-lg text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-lamp-400/10 text-lamp-400"><TrainFront size={26} /></div>
        <h1 className="mt-4 font-display text-2xl font-bold">{t('tripGoneTitle')}</h1>
        <p className="mt-2 text-sm text-slate-400">{t('tripGoneText')}</p>
        <Link to="/app" className="btn-primary mt-6 inline-flex">{t('tripGoneBtn')}</Link>
      </motion.div>
    );
  }
  if (err && !view) return <div className="card text-red-300">{err} <Link to="/app" className="ml-2 underline">{t('back')}</Link></div>;
  if (!view) return <p className="text-slate-400">{t('loading')}</p>;

  const { trip } = view;
  const ev = view.eval;

  return (
    <div>
      <LevelGlow level={trip.status === 'active' ? ev?.level : null} />
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -30, scale: 0.95 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}
            className="glow-border fixed left-1/2 top-20 z-50 w-[92%] max-w-md -translate-x-1/2 overflow-hidden rounded-2xl border border-lamp-400/40 bg-night-800/95 p-4 shadow-2xl shadow-lamp-400/10 backdrop-blur">
            <motion.div className="absolute bottom-0 left-0 h-1 bg-lamp-400" initial={{ width: '100%' }} animate={{ width: '0%' }} transition={{ duration: 6, ease: 'linear' }} />
            <div className="flex gap-3">
              <Bell className="shrink-0 text-lamp-400 animate-wiggle" />
              <div>
                <b>{alertText(toast, lang).title}</b>
                <p className="mt-1 text-sm text-slate-300">{alertText(toast, lang).body}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/app" className="flex items-center gap-1 text-sm text-slate-400 hover:text-white"><ArrowLeft size={15} /> {t('back')}</Link>
          <h1 className="shine-text mt-1 pb-1 font-display text-3xl font-bold sm:text-4xl">{stn(trip.leg1.from, lang)} → {stn(trip.leg2.to, lang)}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Chip icon={Calendar} i={0}>{fmtDay(trip.leg2.schedDep, lang)}</Chip>
            <Chip icon={TrainFront} i={1}>{t('train1')} {trip.leg1.trainNo} {trip.leg1.trainName} · {t('arrivesAt', { t: fmtTime(trip.leg1.schedArr) })}</Chip>
            <Flow />
            <Chip icon={ArrowRightLeft} i={2}>{t('changeAt', { s: stn(trip.leg1.to, lang) })}</Chip>
            <Flow />
            <Chip icon={TrainFront} i={3}>{t('train2')} {trip.leg2.trainNo} {trip.leg2.trainName} · {t('leavesAt', { t: fmtTime(trip.leg2.schedDep) })}</Chip>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select className="input w-auto py-2" value={trip.lang} onChange={(e) => act(() => api.post(`/trips/${id}/lang`, { lang: e.target.value }))} title={t('msgLangTitle')}>
            <option value="en">{t('msgLang', { l: 'English' })}</option>
            <option value="hi">{t('msgLang', { l: 'हिंदी' })}</option>
          </select>
          <button className="btn-danger px-3" title={t('deleteTrip')} onClick={async () => { if (window.confirm(t('confirmDelete'))) { await api.del(`/trips/${id}`); nav('/app'); } }}>
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {err && <p className="mb-4 rounded-xl bg-miss/10 p-3 text-sm text-red-300">{err}</p>}

      {trip.status !== 'active' && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card glow-border mb-5 text-center">
          <b className="font-display text-xl">{trip.outcome === 'made' ? `🎉 ${t('made')}` : `🚉 ${t('missed')}`}</b>
          <p className="text-sm text-slate-400">{t('done')}. {t('showingLast')}</p>
        </motion.div>
      )}

      <div className="relative grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {ev && <StatusCard view={view} />}
          {ev && <InfoCards view={view} />}
          <NextTrainsPanel trains={view.nextTrains} level={ev?.level} />
          {ev && <WhyPanel ev={ev} />}
          <div className="grid gap-5 md:grid-cols-2">
            <AdvicePanel onAsk={(question, lang) => api.post(`/trips/${id}/advice`, { question, lang }).catch((e) => { if (e.status === 404) setGone(true); throw e; })} />
            {ev && <SharePanel view={view} />}
          </div>
        </div>
        <div className="space-y-5">
          <SimulatorPanel
            view={view}
            busy={busy}
            onSimulate={(action, value) => act(() => api.post(`/trips/${id}/simulate`, { action, value }))}
            onCheck={() => act(() => api.post(`/trips/${id}/check`))}
          />
          <AlertsPanel alerts={trip.alerts} onRead={() => api.post(`/trips/${id}/alerts/read`).then(load)} />
          <TimelinePanel events={trip.events} />
        </div>
      </div>
    </div>
  );
}
