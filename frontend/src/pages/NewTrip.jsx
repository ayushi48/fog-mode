import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowRightLeft, Bell, Calendar, Check, Footprints, Loader2, Luggage, Radar, Sparkles, Ticket, TrainFront, Users, Wand2 } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { publicApi } from '../lib/api.js';
import { istToMs, todayIST, nowClockIST } from '../lib/format.js';
import { STATIONS, stn, toStation } from '../lib/stations.js';
import { useLang } from '../lib/i18n.jsx';
import { flipIn } from '../components/fx.jsx';

const DAY = 86_400_000;
const istDate = (ms) => new Date(ms + 330 * 60000).toISOString().slice(0, 10); // "YYYY-MM-DD" in India time

// One numbered step of the form. The rail on the left fills in when the step is done.
function Step({ n, title, done, last, children, i }) {
  return (
    <motion.section {...flipIn(i)} className="relative pl-12 sm:pl-14">
      {!last && <span className="absolute bottom-[-20px] left-[17px] top-11 w-[2px] bg-white/10 sm:left-[19px]" />}
      {!last && <motion.span className="absolute left-[17px] top-11 w-[2px] origin-top bg-lamp-400 sm:left-[19px]" style={{ bottom: -20 }} initial={{ scaleY: 0 }} animate={{ scaleY: done ? 1 : 0 }} transition={{ duration: 0.6 }} />}
      <span className={`absolute left-0 top-1 grid h-9 w-9 place-items-center rounded-xl font-display font-bold transition sm:h-10 sm:w-10 ${done ? 'bg-lamp-400 text-night-950 shadow-[0_0_20px_-4px_rgba(255,200,87,.8)]' : 'border border-white/15 bg-night-900 text-slate-300'}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={done ? 'y' : 'n'} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }}>{done ? <Check size={18} /> : n}</motion.span>
        </AnimatePresence>
      </span>
      <h2 className="mb-3 pt-2 font-display text-lg font-semibold">{title}</h2>
      <div className="card relative overflow-hidden">{children}</div>
    </motion.section>
  );
}

// "Change at Kanpur" between the two trains, with a flowing line.
function ChangeLink({ station }) {
  return (
    <div className="relative -my-1 flex items-center gap-3 pl-12 sm:pl-14">
      <svg className="h-4 w-12" viewBox="0 0 48 16" aria-hidden="true">
        <line x1="0" y1="8" x2="40" y2="8" stroke="#ffc857" strokeWidth="2" strokeDasharray="4 4" className="animate-dash" />
        <path d="M39 3 L47 8 L39 13" fill="#ffc857" />
      </svg>
      <span className="chip border border-lamp-400/30 bg-lamp-400/10 text-lamp-300"><ArrowRightLeft size={13} /> {station}</span>
    </div>
  );
}
const TRANSFER = [
  { id: 'auto', title: 'trAuto', text: 'trAutoText', icon: Wand2 },
  { id: 'same', title: 'trSame', min: 2, icon: Footprints },
  { id: 'bridge', title: 'trBridge', min: 8, icon: Footprints },
  { id: 'assist', title: 'trAssist', min: 15, icon: Luggage },
];

// Real trains between two stations from RailRadar. Loaded only when the person presses the button,
// because the free RailRadar plan has a small monthly limit.
function useLiveTrains(api, from, to, date) {
  const [st, setSt] = useState({ state: 'idle', trains: [] });
  useEffect(() => setSt({ state: 'idle', trains: [] }), [from, to, date]);
  async function load() {
    if (!from || !to) return;
    setSt({ state: 'loading', trains: [] });
    try {
      const r = await api.get(`/trains/live?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&date=${encodeURIComponent(date || '')}`);
      setSt({ state: r.source === 'railradar' ? 'done' : r.source, trains: r.trains || [] });
    } catch {
      setSt({ state: 'error', trains: [] });
    }
  }
  return [st, load];
}

function useTrains(from, to) {
  const [list, setList] = useState([]);
  useEffect(() => {
    if (!from || !to) return setList([]);
    publicApi.get(`/trains?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`).then((d) => setList(d.trains)).catch(() => setList([]));
  }, [from, to]);
  return list;
}

// "Find real trains" button + the list RailRadar sends back.
function LiveTrains({ live, load, ready, value, onPick }) {
  const { t } = useLang();
  return (
    <div className="mt-3 rounded-xl border border-safe/20 bg-safe/[.04] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs text-slate-300"><Radar size={14} className="text-safe" /> {t('ntLiveHint')}</span>
        <button type="button" disabled={!ready || live.state === 'loading'} onClick={load} className="btn-ghost px-3 py-1.5 text-xs disabled:opacity-50">
          {live.state === 'loading' ? <><Loader2 size={14} className="animate-spin" /> {t('ntLiveLoading')}</> : <><Radar size={14} /> {t('ntLiveBtn')}</>}
        </button>
      </div>
      {live.state === 'done' && (live.trains.length ? (
        <select className="input mt-3" value={live.trains.some((x) => `${x.no}|${x.dep}` === value) ? value : ''} onChange={(e) => onPick(e.target.value)}>
          <option value="">{t('ntLivePick', { n: live.trains.length })}</option>
          {live.trains.map((x) => (
            <option key={`${x.no}|${x.dep}`} value={`${x.no}|${x.dep}`}>
              {x.no} · {x.name} · {x.dep} → {x.arr}{x.arrDays ? ` (+${x.arrDays} ${t(x.arrDays > 1 ? 'ntDays' : 'ntDay')})` : ''}
            </option>
          ))}
        </select>
      ) : <p className="mt-2 text-xs text-slate-400">{t('ntLiveNone')}</p>)}
      {live.state === 'off' && <p className="mt-2 text-xs text-slate-400">{t('ntLiveOff')}</p>}
      {live.state === 'error' && <p className="mt-2 text-xs text-amber-300">{t('ntLiveErr')}</p>}
    </div>
  );
}

// Type any station, or pick one from the list that drops down while typing.
function StationInput({ value, onChange, lang, placeholder }) {
  const [text, setText] = useState(stn(value, lang));
  // Show the right name again if the language changes, or the value is changed from outside.
  useEffect(() => { if (toStation(text) !== value) setText(stn(value, lang)); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setText(stn(value, lang)); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input className="input" list="fm-stations" value={text} placeholder={placeholder} maxLength={60} required autoComplete="off"
      onChange={(e) => { setText(e.target.value); onChange(toStation(e.target.value)); }} />
  );
}

const addMins = (hhmm, m) => {
  const [h, mm] = hhmm.split(':').map(Number);
  const t = (((h * 60 + mm + m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

export default function NewTrip() {
  const { api, user } = useAuth();
  const { t, lang: uiLang } = useLang();
  const nav = useNavigate();
  const [date, setDate] = useState(todayIST());
  const [l1, setL1] = useState({ from: 'NDLS', to: 'CNB', trainNo: '', trainName: '', dep: '', arr: '' });
  const [l2, setL2] = useState({ to: 'PNBE', trainNo: '', trainName: '', dep: '', arr: '' });
  const [transfer, setTransfer] = useState('auto');
  const [travelMin, setTravelMin] = useState('');
  const [contact, setContact] = useState({ email: user?.email || '', phone: '' });
  const [family, setFamily] = useState({ name: '', email: '', phone: '' });
  const [lang, setLang] = useState(uiLang); // email/SMS language, starts as the app language
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const trains1 = useTrains(l1.from, l1.to);
  const trains2 = useTrains(l1.to, l2.to);
  // Train 2's date: by default the day Train 1 reaches the change station. The person can change it.
  const [date2Manual, setDate2Manual] = useState('');
  const arr1Ms = (() => {
    if (!date || !l1.arr) return null;
    let a = istToMs(date, l1.arr) + (l1.arrDays || 0) * DAY;
    if (l1.dep) { const d = istToMs(date, l1.dep); while (a <= d) a += DAY; }
    return a;
  })();
  const date2Auto = arr1Ms ? istDate(arr1Ms) : date;
  const date2 = date2Manual || date2Auto;
  const [live1, loadLive1] = useLiveTrains(api, l1.from, l1.to, date);
  const [live2, loadLive2] = useLiveTrains(api, l1.to, l2.to, date2);
  const pickLive = (setLeg, list) => (no) => {
    const t = list.find((x) => `${x.no}|${x.dep}` === no);
    if (t) setLeg((x) => ({ ...x, trainNo: t.no, trainName: t.name, dep: t.dep, arr: t.arr, arrDays: t.arrDays || 0 }));
  };


  const pick1 = (no) => {
    const t = trains1.find((x) => x.no === no);
    setL1((x) => (t ? { ...x, trainNo: t.no, trainName: t.name, dep: t.dep, arr: t.arr, arrDays: 0 } : { ...x, trainNo: '', trainName: '' }));
  };
  const pick2 = (no) => {
    const t = trains2.find((x) => x.no === no);
    setL2((x) => (t ? { ...x, trainNo: t.no, trainName: t.name, dep: t.dep, arr: t.arr, arrDays: 0 } : { ...x, trainNo: '', trainName: '' }));
  };

  // One-click sample trip that starts soon (handy for judges)
  function fillSample() {
    setDate2Manual('');
    const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
    const t1 = trains1[0];
    if (!trains2.length || !t1) return setErr(t('errTimetable'));
    let dayOff = 0;
    let target = toMin(nowClockIST(0)) + 90;
    if (target >= 1440) { dayOff = 1; target -= 1440; }
    let t2 = trains2.find((t) => toMin(t.dep) >= target);
    if (!t2) { t2 = trains2[0]; dayOff += 1; }
    const dep1Abs = dayOff * 1440 + toMin(t2.dep) - 25 - t1.durationMin; // minutes from today 00:00 IST
    const dayOfDep1 = Math.floor(dep1Abs / 1440);
    const base = istToMs(todayIST(), '12:00') + dayOfDep1 * DAY;
    setDate(new Date(base + 330 * 60000).toISOString().slice(0, 10));
    const arr1 = addMins(t2.dep, -25);
    setL1((x) => ({ ...x, trainNo: t1.no, trainName: t1.name, dep: addMins(arr1, -t1.durationMin), arr: arr1 }));
    setL2((x) => ({ ...x, trainNo: t2.no, trainName: t2.name, dep: t2.dep, arr: t2.arr }));
    setErr('');
  }

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (!l1.from || !l1.to || !l2.to) return setErr(t('errStations'));
    if (l1.from === l1.to || l1.to === l2.to) return setErr(t('errSameStation'));
    if (!l1.trainNo || !l1.dep || !l1.arr || !l2.trainNo || !l2.dep) return setErr(t('errFill'));
    const d1 = istToMs(date, l1.dep);
    let a1 = istToMs(date, l1.arr) + (l1.arrDays || 0) * DAY; // arrDays: real trains that arrive 1-2 days later
    while (a1 <= d1) a1 += DAY;
    let d2 = istToMs(date2, l2.dep);
    if (date2Manual) {
      if (d2 <= a1) return setErr(t('errTrain2Date'));
    } else {
      while (d2 <= a1) d2 += DAY; // e.g. Train 2 leaves just after midnight
    }
    let a2 = l2.arr ? istToMs(istDate(d2), l2.arr) : null;
    if (a2) while (a2 <= d2) a2 += DAY;
    if (a2 && l2.arrDays) a2 += Math.max(0, l2.arrDays - Math.round((a2 - d2) / DAY)) * DAY;
    if (d2 - a1 > 12 * 3600_000) return setErr(t('err12h'));
    setBusy(true);
    try {
      const view = await api.post('/trips', {
        leg1: { trainNo: l1.trainNo, trainName: l1.trainName, from: l1.from, to: l1.to, schedDep: d1, schedArr: a1 },
        leg2: { trainNo: l2.trainNo, trainName: l2.trainName, from: l1.to, to: l2.to, schedDep: d2, schedArr: a2 },
        transfer: { mode: transfer },
        travelToStationMin: travelMin || null,
        contact,
        family,
        lang,
      });
      nav(`/app/trips/${view.trip.id}`);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  const legFields = (n, leg, setLeg, trains, pick, fromFixed, live, loadLive) => (
    <>
      <div className="pointer-events-none absolute -right-10 -top-10 text-lamp-400/[.06]"><TrainFront size={140} /></div>
      <div className="relative grid gap-3 sm:grid-cols-2">
        {n === 2 && (
          <div className="sm:col-span-2">
            <label className="label">{t('ntDate2')}</label>
            <div className="flex flex-wrap items-center gap-3">
              <input className="input max-w-xs" type="date" value={date2} onChange={(e) => setDate2Manual(e.target.value)} required />
              {date2Manual
                ? <button type="button" onClick={() => setDate2Manual('')} className="text-xs text-lamp-300 underline">{t('ntDate2Auto')}</button>
                : <span className="text-[11px] text-slate-500">{t('ntDate2Hint')}</span>}
            </div>
          </div>
        )}
        <div>
          <label className="label">{t('ntFrom')}</label>
          {fromFixed ? <div className="input opacity-70">{stn(fromFixed, uiLang) || '—'}</div> : (
            <StationInput value={leg.from} lang={uiLang} placeholder={t('ntStationPh')} onChange={(v) => setLeg((x) => ({ ...x, from: v, trainNo: '', trainName: '', dep: '', arr: '' }))} />
          )}
        </div>
        <div>
          <label className="label">{n === 1 ? t('ntChangeAt') : t('ntTo')}</label>
          <StationInput value={leg.to} lang={uiLang} placeholder={t('ntStationPh')} onChange={(v) => setLeg((x) => ({ ...x, to: v, trainNo: '', trainName: '', dep: '', arr: '' }))} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">{t('ntTrain')}</label>
          {trains.length ? <select className="input" value={trains.find((x) => x.no === leg.trainNo && x.dep === leg.dep) ? leg.trainNo : ''} onChange={(e) => pick(e.target.value)}>
            <option value="">{t('ntPick')}</option>
            {trains.map((x) => <option key={x.no} value={x.no}>{x.no} · {x.name} · {x.dep} → {x.arr}</option>)}
          </select> : <p className="rounded-xl border border-white/10 p-3 text-sm text-slate-400">{t('ntNoSample')}</p>}
          <LiveTrains n={n} live={live} load={loadLive} ready={!!((fromFixed || leg.from) && leg.to)} value={leg.trainNo ? `${leg.trainNo}|${leg.dep}` : ''} onPick={pickLive(setLeg, live.trains)} />
        </div>
        <div>
          <label className="label">{t('ntTrainNo')}</label>
          <input className="input" value={leg.trainNo} onChange={(e) => setLeg({ ...leg, trainNo: e.target.value })} placeholder="12407" />
        </div>
        <div>
          <label className="label">{t('ntTrainName')}</label>
          <input className="input" value={leg.trainName} onChange={(e) => setLeg({ ...leg, trainName: e.target.value })} placeholder="Express" />
        </div>
        <div>
          <label className="label">{t('ntDeparts')}</label>
          <input className="input" type="time" value={leg.dep} onChange={(e) => setLeg({ ...leg, dep: e.target.value })} required />
        </div>
        <div>
          <label className="label">{t('ntArrives')}{n === 2 ? ` · ${t('ntOptional')}` : ''}</label>
          <input className="input" type="time" value={leg.arr} onChange={(e) => setLeg({ ...leg, arr: e.target.value, arrDays: 0 })} required={n === 1} />
          {leg.arrDays > 0 && <p className="mt-1 text-[11px] text-lamp-300">{t('ntArrDays', { d: leg.arrDays })}</p>}
        </div>
      </div>
    </>
  );

  // What is filled in so far (for the step badges and the ticket)
  const done1 = !!(l1.from && l1.to && l1.trainNo && l1.dep && l1.arr);
  const done2 = !!(l2.to && l2.trainNo && l2.dep);
  const doneAlerts = !!(contact.email || contact.phone);
  const tr = TRANSFER.find((o) => o.id === transfer);
  const pct = Math.round(([!!date, done1, done2, true, doneAlerts].filter(Boolean).length / 5) * 100);

  const ticketRow = (icon, label, value) => {
    const I = icon;
    return (
      <div className="flex items-start gap-3">
        <I size={15} className="mt-0.5 shrink-0 text-lamp-400" />
        <div className="min-w-0"><div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div><div className="truncate text-sm font-semibold">{value || '—'}</div></div>
      </div>
    );
  };

  return (
    <motion.form initial={{ opacity: 0 }} animate={{ opacity: 1 }} onSubmit={submit}>
      {/* Header */}
      <div className="card glow-border relative mb-8 overflow-hidden sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-lamp-400/10 blur-3xl" />
        <motion.div className="pointer-events-none absolute bottom-3 left-0 text-lamp-400/20" animate={{ x: ['-10%', '110vw'] }} transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}><TrainFront size={28} /></motion.div>
        <div className="pointer-events-none absolute inset-x-0 bottom-4 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="chip border border-lamp-400/30 bg-lamp-400/10 text-lamp-300"><Ticket size={13} /> {t('ntTicket')}</span>
            <h1 className="shine-text mt-3 pb-1 font-display text-3xl font-bold sm:text-4xl">{t('newTrip')}</h1>
            <p className="mt-1 text-slate-400">{t('ntSub')}</p>
          </div>
          <button type="button" onClick={fillSample} className="btn-ghost group border-lamp-400/40 hover:bg-lamp-400/10"><Sparkles size={16} className="text-lamp-400 transition group-hover:rotate-12 group-hover:scale-125" /> {t('ntSample')}</button>
        </div>
      </div>

      <datalist id="fm-stations">
        {STATIONS.map((s) => <option key={s.code} value={stn(s.code, uiLang)}>{s.code}</option>)}
      </datalist>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Step n={1} i={0} title={t('ntDate')} done={!!date}>
            <input className="input max-w-xs" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </Step>
          <Step n={2} i={1} title={t('train1')} done={done1}>{legFields(1, l1, setL1, trains1, pick1, null, live1, loadLive1)}</Step>
          <ChangeLink station={t('changeAt', { s: stn(l1.to, uiLang) || '…' })} />
          <Step n={3} i={2} title={t('train2')} done={done2}>{legFields(2, l2, setL2, trains2, pick2, l1.to, live2, loadLive2)}</Step>
          <Step n={4} i={3} title={t('ntHowLong')} done>
            <div className="grid gap-3 sm:grid-cols-2">
              {TRANSFER.map((o) => (
                <motion.button whileHover={{ y: -3 }} whileTap={{ scale: 0.97 }} type="button" key={o.id} onClick={() => setTransfer(o.id)} className={`relative flex items-center gap-3 overflow-hidden rounded-xl border p-3 text-left transition ${transfer === o.id ? 'border-lamp-400 bg-lamp-400/10 shadow-[0_0_24px_-10px_rgba(255,200,87,.9)]' : 'border-white/10 hover:border-white/25'}`}>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition ${transfer === o.id ? 'bg-lamp-400 text-night-950' : 'bg-night-900 text-lamp-400'}`}><o.icon size={19} /></span>
                  <span><b className="block text-sm">{t(o.title)}</b><span className="text-xs text-slate-400">{o.min ? t('mins', { m: o.min }) : t(o.text)}</span></span>
                  {transfer === o.id && <motion.span layoutId="tr-pick" className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-lamp-400 text-night-950"><Check size={12} /></motion.span>}
                </motion.button>
              ))}
            </div>
            <div className="mt-4 max-w-xs">
              <label className="label">{t('ntTravel')}</label>
              <input className="input" type="number" min="0" max="240" value={travelMin} onChange={(e) => setTravelMin(e.target.value)} placeholder={t('ntTravelPh')} />
              <p className="mt-1 text-xs text-slate-500">{t('ntTravelHint')}</p>
            </div>
          </Step>
          <Step n={5} i={4} title={t('alerts')} done={doneAlerts} last>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label">{t('ntYourEmail')}</label><input className="input" type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="you@example.com" /></div>
              <div><label className="label">{t('ntYourPhone')}</label><input className="input" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="+91 98765 43210" /></div>
              <div>
                <label className="label">{t('msgLangTitle')}</label>
                <select className="input" value={lang} onChange={(e) => setLang(e.target.value)}><option value="en">English</option><option value="hi">हिंदी</option></select>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500">{t('ntSnsHint')}</p>
            <div className="mt-5 mb-3 flex items-center gap-2 font-semibold"><Users size={16} className="text-lamp-400" /> {t('ntFamily')}</div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label">{t('ntName')}</label><input className="input" value={family.name} onChange={(e) => setFamily({ ...family, name: e.target.value })} placeholder="Papa" /></div>
              <div><label className="label">{t('ntEmail')}</label><input className="input" type="email" value={family.email} onChange={(e) => setFamily({ ...family, email: e.target.value })} placeholder="papa@example.com" /></div>
              <div><label className="label">{t('ntPhone')}</label><input className="input" value={family.phone} onChange={(e) => setFamily({ ...family, phone: e.target.value })} placeholder="+91…" /></div>
            </div>
          </Step>

          {err && <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: [0, -6, 6, -4, 4, 0] }} className="rounded-xl bg-miss/10 p-3 text-sm text-red-300">{err}</motion.p>}
          <button disabled={busy} className="btn-primary group relative w-full overflow-hidden py-4 text-base shadow-[0_0_40px_-10px_rgba(255,200,87,.8)] lg:hidden">
            <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-20deg] bg-white/40 transition-all duration-700 group-hover:left-[120%]" />
            {busy ? t('ntCreating') : t('ntStart')} <ArrowRight size={18} />
          </button>
        </div>

        {/* Live trip ticket */}
        <aside className="hidden lg:block">
          <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="sticky top-24">
            <div className="card glow-border relative overflow-hidden p-0">
              <div className="bg-gradient-to-r from-lamp-400 to-lamp-500 px-5 py-3 text-night-950">
                <div className="flex items-center justify-between font-display font-bold"><span className="flex items-center gap-2"><Ticket size={16} /> {t('ntTicket')}</span><span className="text-xs">{pct}%</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-night-950/20"><motion.div className="h-full bg-night-950/70" animate={{ width: `${pct}%` }} /></div>
              </div>
              <div className="space-y-4 p-5">
                {/* route */}
                <div className="relative pl-5">
                  <span className="absolute bottom-2 left-[5px] top-2 w-[2px] bg-gradient-to-b from-lamp-400 via-lamp-400/50 to-lamp-400" />
                  {[stn(l1.from, uiLang), stn(l1.to, uiLang), stn(l2.to, uiLang)].map((name, k) => (
                    <div key={k} className="relative py-1.5">
                      <span className={`absolute -left-5 top-3 h-3 w-3 rounded-full border-2 border-lamp-400 ${k === 1 ? 'bg-lamp-400' : 'bg-night-900'}`} />
                      <AnimatePresence mode="wait"><motion.div key={name || k} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-sm font-semibold">{name || '—'}</motion.div></AnimatePresence>
                      <div className="text-[11px] text-slate-500">{k === 0 ? t('ntFrom') : k === 1 ? t('rtChange') : t('ntTo')}</div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-dashed border-white/15" />
                {ticketRow(Calendar, t('ntDate'), date)}
                {date2 && date2 !== date && ticketRow(Calendar, t('ntDate2'), date2)}
                {ticketRow(TrainFront, t('train1'), [l1.trainNo, l1.trainName, l1.dep && `${l1.dep} → ${l1.arr || '…'}`].filter(Boolean).join(' · '))}
                {ticketRow(TrainFront, t('train2'), [l2.trainNo, l2.trainName, l2.dep].filter(Boolean).join(' · '))}
                {ticketRow(Footprints, t('ntChangeTime'), tr?.min ? t('mins', { m: tr.min }) : t(tr?.title))}
                {ticketRow(Bell, t('alerts'), [contact.email, contact.phone, family.name && `+ ${family.name}`].filter(Boolean).join(' · '))}
              </div>
              <div className="relative border-t border-dashed border-white/15 p-5">
                <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-night-950" />
                <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-night-950" />
                <button disabled={busy} className="btn-primary group relative w-full overflow-hidden py-3 text-base shadow-[0_0_40px_-10px_rgba(255,200,87,.8)]">
                  <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-20deg] bg-white/40 transition-all duration-700 group-hover:left-[120%]" />
                  {busy ? t('ntCreating') : t('ntStart')} <ArrowRight size={18} className="transition group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </motion.div>
        </aside>
      </div>
    </motion.form>
  );
}
