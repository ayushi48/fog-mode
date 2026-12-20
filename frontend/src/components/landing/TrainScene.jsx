// A night railway scene: hills, poles, a signal, a far train and a big train
// with a glowing headlight crossing the track through drifting fog.

function Wheel({ cx, cy, r = 7 }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0b1220" stroke="#64748b" strokeWidth="1.5" />
      <g className="animate-spin" style={{ transformBox: 'fill-box', transformOrigin: 'center', animationDuration: '0.8s' }}>
        <circle cx={cx} cy={cy} r={r} fill="none" />
        <line x1={cx - r + 2} y1={cy} x2={cx + r - 2} y2={cy} stroke="#94a3b8" strokeWidth="1.2" />
        <line x1={cx} y1={cy - r + 2} x2={cx} y2={cy + r - 2} stroke="#94a3b8" strokeWidth="1.2" />
      </g>
      <circle cx={cx} cy={cy} r="1.8" fill="#ffc857" />
    </g>
  );
}

function Coach({ x }) {
  return (
    <g transform={`translate(${x},0)`}>
      <rect x="0" y="18" width="118" height="44" rx="7" fill="#1d2a4a" stroke="#3b4a72" />
      <rect x="0" y="48" width="118" height="5" fill="#b91c1c" opacity=".85" />
      <rect x="0" y="54" width="118" height="2" fill="#f5e6c8" opacity=".6" />
      {[0, 1, 2, 3, 4].map((w) => (
        <rect key={w} x={10 + w * 21} y="26" width="15" height="13" rx="2.5" fill="#ffc857" opacity={w % 2 ? 0.75 : 0.5} />
      ))}
      <rect x="108" y="24" width="7" height="24" rx="1.5" fill="#26345a" />
      <Wheel cx={20} cy={66} />
      <Wheel cx={38} cy={66} />
      <Wheel cx={80} cy={66} />
      <Wheel cx={98} cy={66} />
      <rect x="118" y="38" width="6" height="6" fill="#3b4a72" />
    </g>
  );
}

export function Train({ coaches = 3, beam = true, id = 'a', trip = 16 }) {
  const loco = coaches * 124;
  const BEAM = 300;
  const w = loco + 150 + (beam ? BEAM : 0);
  const lx = loco + 136; // headlight position
  return (
    <svg width={w} height="80" viewBox={`0 0 ${w} 80`} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`beam-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#ffe9b8" stopOpacity=".7" />
          <stop offset=".55" stopColor="#ffd98a" stopOpacity=".25" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`core-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fffaf0" stopOpacity=".95" />
          <stop offset=".6" stopColor="#ffe3a3" stopOpacity=".35" />
          <stop offset="1" stopColor="#ffe3a3" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`pool-${id}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ffe3a3" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffe3a3" stopOpacity="0" />
        </radialGradient>
        <filter id={`soft-${id}`} x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="3" /></filter>
        <linearGradient id={`loco-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b3d66" />
          <stop offset="1" stopColor="#1a2540" />
        </linearGradient>
      </defs>
      {Array.from({ length: coaches }, (_, k) => <Coach key={k} x={k * 124} />)}
      {/* Locomotive */}
      <g transform={`translate(${loco},0)`}>
        <path d="M0 18 h92 q18 0 30 14 l12 16 q4 6 4 10 v4 h-138 z" fill={`url(#loco-${id})`} stroke="#4b5d8c" />
        <path d="M0 48 h134 v5 h-134 z" fill="#f59e0b" opacity=".9" />
        <path d="M96 24 h14 q8 2 14 10 l4 6 h-32 z" fill="#ffd98a" opacity=".85" />
        <rect x="14" y="26" width="16" height="12" rx="2" fill="#ffc857" opacity=".6" />
        <rect x="40" y="26" width="16" height="12" rx="2" fill="#ffc857" opacity=".45" />
        <rect x="66" y="24" width="8" height="28" rx="1.5" fill="#26345a" />
        <rect x="20" y="10" width="40" height="8" rx="2" fill="#26345a" />
        <path d="M30 10 l10 -8 l10 8" stroke="#64748b" strokeWidth="1.5" />
        <Wheel cx={24} cy={66} />
        <Wheel cx={44} cy={66} />
        <Wheel cx={96} cy={66} />
        <Wheel cx={116} cy={66} />
        <circle cx="134" cy="44" r="4.5" fill="#fff4d6" className="animate-glow" />
      </g>
      {beam && (
        <g className="beam-grow" style={{ '--trip': `${trip}s` }}>
          {/* wide, soft cone that reaches down to the rails */}
          <path d={`M${lx} 44 L${w} 2 L${w} 80 L${lx + 120} 80 Z`} fill={`url(#beam-${id})`} filter={`url(#soft-${id})`} />
          {/* bright, dense centre of the cone */}
          <path className="beam-core" d={`M${lx} 44 L${w - 40} 28 L${w - 40} 66 Z`} fill={`url(#core-${id})`} />
          {/* light pool on the track */}
          <ellipse cx={lx + 150} cy="76" rx="140" ry="6" fill={`url(#pool-${id})`} />
          <circle cx={lx} cy="44" r="10" fill="#fff4d6" opacity=".35" filter={`url(#soft-${id})`} />
        </g>
      )}
    </svg>
  );
}

function Hills() {
  return (
    <svg className="absolute bottom-16 left-0 h-24 w-full" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 80 Q100 40 200 70 T400 60 T600 75 T800 50 T1000 70 T1200 55 V100 H0 Z" style={{ fill: 'rgb(var(--hill-a))' }} opacity=".9" />
      <path d="M0 90 Q150 60 300 85 T600 80 T900 88 T1200 78 V100 H0 Z" style={{ fill: 'rgb(var(--hill-b))' }} />
      {/* tiny houses with warm windows */}
      {[140, 480, 820, 1050].map((x, i) => (
        <g key={x} transform={`translate(${x},${i % 2 ? 66 : 70})`}>
          <rect width="18" height="12" style={{ fill: 'rgb(var(--house))' }} />
          <path d="M-2 0 L9 -8 L20 0 Z" style={{ fill: 'rgb(var(--house))' }} />
          <rect x="6" y="4" width="5" height="4" fill="#ffc857" opacity=".7" className="animate-glow" style={{ animationDelay: `${i * 0.6}s` }} />
        </g>
      ))}
    </svg>
  );
}

function Track() {
  return (
    <div className="absolute bottom-8 left-0 right-0 h-4">
      <div className="absolute inset-x-0 top-1 h-[3px] bg-gradient-to-r from-transparent via-slate-400/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-1 h-[3px] bg-gradient-to-r from-transparent via-slate-400/60 to-transparent" />
      <div className="absolute inset-0 opacity-50" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #475569 0 6px, transparent 6px 22px)', maskImage: 'linear-gradient(90deg, transparent, #000 15%, #000 85%, transparent)' }} />
    </div>
  );
}

function Poles() {
  return (
    <div className="absolute bottom-10 left-0 right-0 h-28 opacity-40">
      {[8, 30, 52, 74, 92].map((l) => (
        <div key={l} className="absolute bottom-0 h-full w-[3px] bg-slate-600" style={{ left: `${l}%` }}>
          <div className="absolute -left-3 top-2 h-[3px] w-8 bg-slate-600" />
        </div>
      ))}
      <svg className="absolute top-3 h-6 w-full" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 2 Q19 8 30 3 T52 3 T74 3 T92 3 T100 3" stroke="#64748b" strokeWidth=".3" fill="none" />
      </svg>
    </div>
  );
}

function Signal() {
  return (
    <svg className="absolute bottom-10 right-[12%] h-28 w-8" viewBox="0 0 30 110" aria-hidden="true">
      <rect x="13" y="30" width="4" height="80" fill="#475569" />
      <rect x="5" y="0" width="20" height="36" rx="5" fill="#0b1220" stroke="#334155" />
      <circle cx="15" cy="11" r="5" className="animate-signal" />
      <circle cx="15" cy="25" r="5" fill="#1e293b" />
    </svg>
  );
}

function Particles({ n = 14 }) {
  return (
    <div className="absolute inset-0">
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          className="absolute h-1 w-1 rounded-full bg-lamp-300/70 animate-floatUp"
          style={{ left: `${(i * 37) % 100}%`, bottom: `${10 + ((i * 13) % 40)}px`, animationDelay: `${(i * 0.7) % 6}s`, animationDuration: `${5 + (i % 4)}s` }}
        />
      ))}
    </div>
  );
}

export default function TrainScene({ tall = true }) {
  return (
    <div className={`pointer-events-none absolute bottom-0 left-0 right-0 overflow-hidden ${tall ? 'h-56' : 'h-40'}`}>
      {tall && <Hills />}
      <Poles />
      {/* far train going the other way */}
      <div className="absolute bottom-[86px] left-0 animate-trainBack opacity-30">
        <div style={{ transform: 'scale(-.45, .45)', transformOrigin: 'left bottom' }}><Train coaches={4} beam={false} id="far" /></div>
      </div>
      <Track />
      <Signal />
      <div className="absolute bottom-[38px] left-0 animate-trainSlow">
        <Train coaches={3} id="main" trip={16} />
      </div>
      <Particles />
      <div className="fog-layer animate-fogB opacity-70" style={{ inset: '-40% -50%' }} />
      <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-night-950 to-transparent" />
    </div>
  );
}
