import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { publicApi } from '../lib/api.js';
import { fmtTime } from '../lib/format.js';
import { Logo, FogBackground } from '../components/Brand.jsx';
import { StatusBadge } from '../components/Status.jsx';
import { stn } from '../components/TripPanels.jsx';

// Public page for family: no login needed.
export default function SharePage() {
  const { shareId } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    const load = () => publicApi.get(`/share/${shareId}`).then((x) => { setD(x); setErr(''); }).catch((e) => setErr(e.message));
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [shareId]);

  return (
    <div className="relative grid min-h-screen place-items-center px-4">
      <FogBackground strong />
      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        {err && <div className="card text-center text-red-300">{err}</div>}
        {!d && !err && <div className="card text-center text-slate-400">Loading…</div>}
        {d && (
          <div className="card p-6">
            <p className="text-sm text-slate-400">Live trip status for</p>
            <h1 className="font-display text-2xl font-bold">{d.firstName}</h1>
            <p className="mt-1 text-slate-300">{stn(d.leg1.from)} → {stn(d.leg2.to)} · change at {stn(d.leg1.to)}</p>
            {d.eval && (
              <div className="mt-5 space-y-3">
                <StatusBadge level={d.eval.level} uncertain={d.eval.uncertain} />
                <div className="rounded-xl bg-night-950/60 p-4 text-sm">
                  <p>Train {d.leg1.trainNo} is <b>{d.eval.observedDelay ? `${d.eval.observedDelay} min late` : 'on time'}</b>, expected at {stn(d.leg1.to)} by <b>{fmtTime(d.eval.expectedArr)}</b>.</p>
                  {d.eval.level !== 'LIKELY_MISS' ? (
                    <p className="mt-2">Connecting train {d.leg2.trainNo} leaves at {fmtTime(d.leg2.schedDep)}.{d.leg2.schedArr ? ` Expected to reach ${stn(d.leg2.to)} around ${fmtTime(d.leg2.schedArr)}.` : ''}</p>
                  ) : d.nextTrain ? (
                    <p className="mt-2">{d.firstName} will likely take train {d.nextTrain.no} at {fmtTime(d.nextTrain.dep)} instead. Expected to reach {stn(d.leg2.to)} around <b>{fmtTime(d.nextTrain.arr)}</b>.</p>
                  ) : null}
                </div>
                <p className="text-xs text-slate-500">{d.eval.ageMin != null ? `Last train update: ${d.eval.ageMin} min ago.` : ''} This page refreshes every 15 seconds.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
