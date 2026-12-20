import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CloudFog, Copy, Footprints, Gauge, History, MapPin, MessageCircle, Play, RefreshCw, Send, Share2, Sparkles, Wifi, WifiOff, TrainFront, Clock } from 'lucide-react';
import { useLang } from '../lib/i18n.jsx';
import { fmtTime, minsFromNow } from '../lib/format.js';
import { LEVEL_STYLE, StatusBadge } from './Status.jsx';
import { Tilt, flipIn } from './fx.jsx';

import { stn } from '../lib/stations.js';
export { stn };

// Alert text in the language picked with EN / हिं (older alerts only have one language).
export const alertText = (a, lang) => a.text?.[lang] || { title: a.title, body: a.body };

// "45 min" or "4 h 7 min"
const inTime = (m, t) => (m < 60 ? t('inMin', { m }) : m % 60 ? t('inHM', { h: Math.floor(m / 60), m: m % 60 }) : t('inH', { h: m / 60 }));

// Plain words for how an alert was sent.
const channelText = (list, t) => (list || []).map((c) => {
  const one = (x) => ({ 'in-app': t('chApp'), email: t('chEmail'), sms: t('chSms') }[x] || x);
  return c.startsWith('family-') ? t('chFamily', { x: c.slice(7).split('+').map(one).join(' + ') }) : one(c);
}).join(', ');

function Panel({ icon: Icon, title, children, right, className = '' }) {
  return (
    <Tilt max={2} {...flipIn(0)} className={`card ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display font-semibold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-lamp-400/10 transition group-hover:bg-lamp-400 group-hover:text-night-950"><Icon size={16} className="text-lamp-400 group-hover:text-night-950" /></span> {title}</h3>
        {right}
      </div>
      {children}
    </Tilt>
  );
}

// ---------- Why this status ----------
export function WhyPanel({ ev }) {
  const { t, reason } = useLang();
  return (
    <Panel icon={Gauge} title={t('why')}>
      <ol className="space-y-2 text-sm">
        {ev.reasons.map((r, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/10 text-[11px]">{i + 1}</span>
            <span className="text-slate-200">{reason(r)}</span>
          </li>
        ))}
        <li className="flex gap-2.5 font-semibold">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lamp-400 text-[11px] text-night-950">=</span>
          <StatusBadge level={ev.level} uncertain={ev.uncertain} small />
        </li>
      </ol>
    </Panel>
  );
}

// ---------- Decision timeline ----------
export function TimelinePanel({ events }) {
  const { t, reason, lang } = useLang();
  const list = [...(events || [])].reverse().slice(0, 25);
  const label = (e) => {
    switch (e.kind) {
      case 'created': return t('tlCreated');
      case 'level': return <>{t('tlLevel')} <StatusBadge level={e.level} small /></>;
      case 'alert': return <>🔔 {t('tlAlert')} <b>{e.titles?.[lang] || e.title}</b> <span className="text-slate-500">({t('tlSentBy', { c: channelText(e.channels, t) })}{e.why ? ` · ${t(`why_${e.why}`)}` : ''})</span></>;
      case 'note': return <>⏳ {t(e.key === 'hold_worse' ? 'tlHoldWorse' : 'tlHoldBetter', { l: t(e.params.level) })}</>;
      case 'sim': return <>🧪 {t('tlSim')} {e.texts?.[lang] || e.text}</>;
      case 'done': return <>🏁 {t('tlDone')} {e.outcome === 'made' ? t('made') : t('missed')}</>;
      default: return e.kind;
    }
  };
  return (
    <Panel icon={History} title={t('timeline')}>
      <ul className="max-h-[420px] space-y-3 overflow-y-auto pr-1 text-sm">
        {list.map((e) => (
          <li key={e.id} className="border-l-2 border-white/10 pl-3">
            <div className="text-[11px] text-slate-500">{fmtTime(e.at)}</div>
            <div className="text-slate-200">{label(e)}</div>
            {e.kind === 'level' && e.reasons && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-400">
                {e.reasons.filter((r) => r.key !== 'transfer').map((r, i) => <li key={i}>{reason(r)}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ---------- Alerts inbox ----------
export function AlertsPanel({ alerts, onRead }) {
  const { t, lang } = useLang();
  const unread = (alerts || []).filter((a) => !a.read).length;
  return (
    <Panel icon={Bell} title={`${t('alerts')}${unread ? ` (${unread})` : ''}`} right={unread ? <button onClick={onRead} className="text-xs text-slate-400 hover:text-white">{t('markAllRead')}</button> : null}>
      {!alerts?.length && <p className="text-sm text-slate-400">{t('noAlerts')}</p>}
      <ul className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
        <AnimatePresence initial={false}>
          {(alerts || []).map((a) => { const txt = alertText(a, lang); return (
            <motion.li key={a.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={`rounded-xl border p-3 text-sm ${a.read ? 'border-white/5 bg-night-950/40' : 'border-lamp-400/30 bg-lamp-400/5'}`}>
              <div className="flex items-center justify-between gap-2">
                <b className={LEVEL_STYLE[a.level]?.text}>{txt.title}</b>
                <span className="shrink-0 text-[11px] text-slate-500">{fmtTime(a.at)}</span>
              </div>
              <p className="mt-1 text-slate-300">{txt.body}</p>
              <div className="mt-1.5 text-[11px] text-slate-500">{t('sentBy', { c: channelText(a.channels, t) })}</div>
            </motion.li>
          ); })}
        </AnimatePresence>
      </ul>
    </Panel>
  );
}

// ---------- Next trains ----------
export function NextTrainsPanel({ trains, level }) {
  const { t } = useLang();
  return (
    <Panel icon={TrainFront} title={t('nextTrains')} className={level === 'LIKELY_MISS' ? 'ring-2 ring-miss/50' : ''}>
      {!trains?.length && <p className="text-sm text-slate-400">{t('noNext')}</p>}
      <ul className="grid gap-3 sm:grid-cols-3">
        {trains?.map((tr, i) => {
          const best = i === 0 && level !== 'SAFE';
          return (
            <motion.li key={tr.no + tr.dep} {...flipIn(i)} className={`relative rounded-2xl p-4 transition hover:-translate-y-1 ${best ? 'bg-lamp-400/10 ring-1 ring-lamp-400/40' : 'bg-night-950/50 ring-1 ring-white/5'}`}>
              {best && <span className="absolute -top-2.5 left-4 rounded-full bg-lamp-400 px-2 py-0.5 text-[10px] font-bold uppercase text-night-950">{t('bestPick')}</span>}
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-2xl font-bold">{fmtTime(tr.dep)}</span>
                <span className="text-[11px] text-slate-400">{inTime(minsFromNow(tr.dep), t)}</span>
              </div>
              <div className="mt-2 font-semibold">{tr.no} · {tr.name}</div>
              <div className="mt-1 text-xs text-slate-400">{t('platform')} {tr.platform} · {t('arrivesAt', { t: fmtTime(tr.arr) })}</div>
            </motion.li>
          );
        })}
      </ul>
      <p className="mt-3 text-[11px] text-slate-500">{t('sampleTimetable')}</p>
    </Panel>
  );
}

// ---------- Platform guide / Go now / Fog ----------
export function InfoCards({ view }) {
  const { t, lang } = useLang();
  const ev = view.eval;
  const tr = ev.transfer;
  const p2 = view.trip.feeds?.leg2?.platform;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Tilt max={7} {...flipIn(0)} className="card">
        <div className="flex items-center gap-2 text-sm font-semibold"><Footprints size={16} className="text-lamp-400" /> {t('platformGuide')}</div>
        <div className="mt-2 font-display text-2xl font-bold">{p2 != null ? `${t('platform')} ${p2}` : t('platformUnknown')}</div>
        <p className="mt-1 text-sm text-slate-300">
          {tr.p1 ? `${t('pgArrive', { p: tr.p1 })} ` : ''}{p2 != null ? t('pgLeaves', { no: view.trip.leg2.trainNo, p: p2 }) : t('pgLeavesUnknown', { no: view.trip.leg2.trainNo })} {t('pgAllow', { m: tr.min })}
          {tr.why === 'assist' ? ` ${t('pgAssist')}` : tr.why === 'auto_same' || tr.why === 'same' ? ` ${t('pgSame')}` : tr.why === 'auto_unknown' ? '' : ` ${t('pgBridge')}`}.
        </p>
      </Tilt>
      <Tilt max={7} {...flipIn(1)} className="card">
        <div className="flex items-center gap-2 text-sm font-semibold"><Clock size={16} className="text-lamp-400" /> {t('goNow')}</div>
        {view.goNow ? (
          <>
            <div className="mt-2 font-display text-2xl font-bold">{t('leaveBy', { t: fmtTime(view.goNow.leaveBy) })}</div>
            <p className="mt-1 text-sm text-slate-300">
              {minsFromNow(view.goNow.leaveBy) > 0 ? `${t('goIn', { m: minsFromNow(view.goNow.leaveBy) })} ` : `${t('goNowExcl')} `}
              {t('goTravel', { m: view.goNow.travelMin, s: stn(view.trip.leg1.from, lang) })}
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-slate-400">{t('goNone')}</p>
        )}
      </Tilt>
      <Tilt max={7} {...flipIn(2)} className={`card overflow-hidden ${view.fog.level === 'dense' ? 'ring-1 ring-slate-300/40' : ''}`}>
        {view.fog.level !== 'clear' && <div className={`fog-layer animate-fogB ${view.fog.level === 'dense' ? 'opacity-60' : 'opacity-30'}`} />}
        <div className="flex items-center gap-2 text-sm font-semibold"><CloudFog size={16} className="text-lamp-400" /> {t('fogRisk')}</div>
        <div className="mt-2 font-display text-2xl font-bold">{t(`fog_${view.fog.level}`)}</div>
        <p className="mt-1 text-sm text-slate-300">
          {view.fog.level === 'clear' ? t('fogNone') : t('fogSome', { d: view.fog.avgDelay })}
          {view.fog.source === 'open-meteo' && (
            <span className="mt-1 block text-xs text-slate-300">{t('fogVis', { v: view.fog.visibilityM >= 1000 ? t('km', { k: (view.fog.visibilityM / 1000).toFixed(1) }) : t('metres', { m: view.fog.visibilityM }), s: stn(view.fog.station, lang), time: fmtTime(view.fog.hourAt) })}</span>
          )}
          <span className="block text-[11px] text-slate-500">{view.fog.source === 'open-meteo'
            ? <>{t('fogSource', { s: t('fogSrcLive') })} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline hover:text-slate-300">Open-Meteo.com</a></>
            : t('fogSource', { s: view.fog.source === 'simulator' ? t('simulator') : t('fogSrcForecast') })}</span>
        </p>
      </Tilt>
    </div>
  );
}

// ---------- Fog Simulator ----------
export function SimulatorPanel({ view, onSimulate, onCheck, busy }) {
  const { t } = useLang();
  const f1 = view.trip.feeds.leg1;
  const cur = f1.reports.at(-1)?.delayMin ?? 0;
  const [delay, setDelay] = useState(cur);
  const cur2 = view.trip.feeds.leg2.reports.at(-1)?.delayMin ?? 0;
  const [delay2, setDelay2] = useState(cur2);
  useEffect(() => setDelay(cur), [cur]);
  useEffect(() => setDelay2(cur2), [cur2]);
  const disabled = busy || view.trip.status !== 'active';
  return (
    <Panel icon={Sparkles} title={t('simulator')} className="border-lamp-400/30 bg-gradient-to-b from-lamp-400/10 to-night-800/70" right={<span className="chip bg-lamp-400/20 text-lamp-300">{t('demoChip')}</span>}>
      <p className="mb-4 text-xs text-slate-400">{t('simHelp')}</p>
      <label className="label">{t('delayOf', { train: t('train1') })} <span className="text-lamp-300">{t('mins', { m: delay })}</span></label>
      <input type="range" min="0" max="90" value={delay} onChange={(e) => setDelay(Number(e.target.value))} onMouseUp={() => onSimulate('set_delay', delay)} onTouchEnd={() => onSimulate('set_delay', delay)} onKeyUp={() => onSimulate('set_delay', delay)} disabled={disabled} className="w-full" />
      <label className="label mt-3">{t('delayOf', { train: t('train2') })} <span className="text-lamp-300">{t('mins', { m: delay2 })}</span></label>
      <input type="range" min="0" max="45" value={delay2} onChange={(e) => setDelay2(Number(e.target.value))} onMouseUp={() => onSimulate('leg2_delay', delay2)} onTouchEnd={() => onSimulate('leg2_delay', delay2)} onKeyUp={() => onSimulate('leg2_delay', delay2)} disabled={disabled} className="w-full" />

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button disabled={disabled} onClick={() => onSimulate('fog_scenario')} className="btn-ghost text-xs"><Play size={14} /> {t('simFog')}</button>
        {f1.paused ? (
          <button disabled={disabled} onClick={() => onSimulate('resume_updates')} className="btn-ghost text-xs"><Wifi size={14} /> {t('simResume')}</button>
        ) : (
          <button disabled={disabled} onClick={() => onSimulate('drop_updates')} className="btn-ghost text-xs"><WifiOff size={14} /> {t('simDrop')}</button>
        )}
        <button disabled={disabled} onClick={() => onSimulate('toggle_fog')} className="btn-ghost text-xs"><CloudFog size={14} /> {view.trip.fogOverride ? t('simFogOff') : t('simFogOn')}</button>
        <button disabled={disabled} onClick={() => onSimulate('change_platform')} className="btn-ghost text-xs"><MapPin size={14} /> {t('simPlatform')}</button>
        <button disabled={disabled} onClick={onCheck} className="btn-ghost text-xs"><RefreshCw size={14} /> {t('runCheck')}</button>
        <button disabled={disabled} onClick={() => onSimulate('auto_feed')} className="btn-ghost text-xs"><RefreshCw size={14} /> {t('simAuto')}</button>
      </div>
      <p className="mt-3 text-[11px] text-slate-500">{t('feedLine', { mode: f1.mode === 'auto' ? t('feedAuto') : t('feedManual'), paused: f1.paused ? t('feedPaused') : '', n: f1.reports.length })}</p>
    </Panel>
  );
}

// ---------- AI helper (a small chat) ----------
export function AdvicePanel({ onAsk }) {
  const { t, lang } = useLang();
  const [q, setQ] = useState('');
  const [chat, setChat] = useState([]); // [{ q, ans }]
  const [busy, setBusy] = useState(false);
  const listRef = useRef(null);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }); }, [chat, busy]);

  async function ask(question) {
    const text = question.trim();
    if (!text || busy) return;
    setQ('');
    setBusy(true);
    setChat((c) => [...c, { q: text, ans: null }]);
    let ans;
    try {
      ans = await onAsk(text, lang);
    } catch (e) {
      ans = { answer: t('aiError'), source: 'error' };
    }
    setChat((c) => c.map((m, i) => (i === c.length - 1 ? { ...m, ans } : m)));
    setBusy(false);
  }
  const src = (s) => (s === 'bedrock' ? 'Amazon Bedrock' : s === 'rules' ? t('srcRules') : s);
  const tips = [t('askAi'), t('willIMake'), t('aiMissIt')];

  return (
    <Tilt max={2} {...flipIn(0)} className="card relative flex flex-col overflow-hidden p-0">
      <div className="flex items-center gap-3 border-b border-white/5 bg-gradient-to-r from-lamp-400/15 via-lamp-400/5 to-transparent px-5 py-4">
        <span className="relative grid h-10 w-10 place-items-center rounded-full bg-lamp-400 text-night-950">
          <Sparkles size={18} />
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-night-900 bg-safe" />
        </span>
        <div>
          <h3 className="font-display font-semibold">{t('aiHelper')}</h3>
          <p className="text-xs text-slate-400">{t('aiOnline')}</p>
        </div>
      </div>

      <div ref={listRef} className="max-h-72 min-h-[9rem] flex-1 space-y-3 overflow-y-auto px-5 py-4 text-sm">
        <Bubble from="bot">{t('aiHello')}</Bubble>
        {chat.map((m, i) => (
          <div key={i} className="space-y-3">
            <Bubble from="me">{m.q}</Bubble>
            {m.ans ? (
              <Bubble from="bot" note={m.ans.source === 'error' ? null : t('answerFrom', { s: src(m.ans.source) })} error={m.ans.source === 'error'}>{m.ans.answer}</Bubble>
            ) : (
              <Bubble from="bot"><TypingDots label={t('thinking')} /></Bubble>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-white/5 px-5 py-3">
        <div className="mb-2 flex flex-wrap gap-2">
          {tips.map((x) => (
            <button key={x} disabled={busy} onClick={() => ask(x)} className="rounded-full border border-lamp-400/30 bg-lamp-400/5 px-3 py-1 text-xs text-lamp-300 transition hover:bg-lamp-400 hover:text-night-950 disabled:opacity-50">{x}</button>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <input className="input rounded-full" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('askPlaceholder')} />
          <button disabled={busy || !q.trim()} aria-label={t('ask')} className="btn-primary grid h-10 w-10 shrink-0 place-items-center rounded-full p-0 disabled:opacity-50"><Send size={15} /></button>
        </form>
      </div>
    </Tilt>
  );
}

function Bubble({ from, children, note, error }) {
  const me = from === 'me';
  return (
    <motion.div initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={`flex ${me ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${me ? 'rounded-tr-sm bg-lamp-400 text-night-950' : error ? 'rounded-tl-sm bg-miss/15 text-red-200' : 'rounded-tl-sm bg-night-950/70 text-slate-100'}`}>
        {children}
        {note && <p className="mt-1.5 text-[10px] text-slate-500">{note}</p>}
      </div>
    </motion.div>
  );
}

function TypingDots({ label }) {
  return (
    <span className="flex items-center gap-1 py-1" aria-label={label}>
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-slate-400" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </span>
  );
}

// ---------- Share with family ----------
export function SharePanel({ view }) {
  const { t, lang } = useLang();
  const [copied, setCopied] = useState(false);
  const ev = view.eval;
  const url = `${window.location.origin}/share/${view.trip.shareId}`;
  const eta = ev.level === 'LIKELY_MISS' && view.nextTrains[0] ? view.nextTrains[0].arr : view.trip.leg2.schedArr;
  // One idea per line, so it reads well on WhatsApp.
  const { leg1, leg2 } = view.trip;
  const backup = ev.level === 'LIKELY_MISS' ? view.nextTrains[0] : null;
  const train = (no, name) => [no, name].filter(Boolean).join(' ');
  const d = ev.observedDelay;
  const msg = [
    d ? t('shDelay', { d, unit: d === 1 ? t('shMinute') : t('shMinutes') }) : t('shOnTime'),
    t('shTrain', { train: train(leg1.trainNo, leg1.trainName), from: stn(leg1.from, lang), to: stn(leg1.to, lang) }),
    backup ? t('shBackup', { train: train(backup.no, backup.name), at: fmtTime(backup.dep) }) : null,
    eta ? t('shReach', { s: stn(leg2.to, lang), t: fmtTime(eta) }) : null,
    t('shLive'),
    url,
  ].filter(Boolean).join('\n');
  return (
    <Panel icon={Share2} title={t('share')}>
      {view.trip.family && <p className="mb-2 text-sm text-slate-300">{t(view.trip.family.email || view.trip.family.phone ? 'famGets' : 'famWill', { n: view.trip.family.name })}</p>}
      <p className="whitespace-pre-line break-words rounded-xl bg-night-950/60 p-3 text-sm text-slate-300">{msg}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className="btn-primary text-xs" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"><MessageCircle size={15} /> {t('whatsapp')}</a>
        <button className="btn-ghost text-xs" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}>
          <Copy size={15} /> {copied ? t('copied') : t('copyLink')}
        </button>
      </div>
    </Panel>
  );
}
