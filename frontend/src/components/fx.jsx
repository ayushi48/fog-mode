// Shared visual effects for the landing page and the app pages.
import { useEffect, useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';

// A card that tilts in 3D towards the mouse, with a soft light that follows it.
// Takes any framer-motion props (initial, whileInView, ...).
// The outer layer plays the entrance (outerClass: grid spans), the inner layer tilts.
export function Tilt({ children, className = '', outerClass = '', max = 9, ...rest }) {
  const ref = useRef(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 220, damping: 18 });
  const sry = useSpring(ry, { stiffness: 220, damping: 18 });
  const light = useMotionTemplate`radial-gradient(380px circle at ${gx}% ${gy}%, rgba(255,200,87,.14), transparent 60%)`;
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 2 * max);
    rx.set(-(py - 0.5) * 2 * max);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const leave = () => { rx.set(0); ry.set(0); };
  return (
    <motion.div {...rest} className={outerClass} style={{ transformPerspective: 1000 }}>
      <motion.div ref={ref} onMouseMove={move} onMouseLeave={leave} style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }} className={`group relative h-full ${className}`}>
        {children}
        <motion.div className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition duration-300 group-hover:opacity-100" style={{ background: light }} />
      </motion.div>
    </motion.div>
  );
}

// Cards come in flipped back, then turn to face you.
export const flipIn = (i = 0) => ({
  initial: { opacity: 0, rotateX: -35, y: 50 },
  whileInView: { opacity: 1, rotateX: 0, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { type: 'spring', stiffness: 90, damping: 16, delay: (i % 4) * 0.08 },
});

export function Stars() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-2/3">
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} className="star" style={{ left: `${(i * 61) % 100}%`, top: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.45}s`, opacity: 0.3 }} />
      ))}
    </div>
  );
}

// A soft golden light that follows the mouse (only on computers with a mouse).
export function CursorLight() {
  const x = useMotionValue(-500);
  const y = useMotionValue(-500);
  const sx = useSpring(x, { stiffness: 150, damping: 25 });
  const sy = useSpring(y, { stiffness: 150, damping: 25 });
  useEffect(() => {
    const move = (e) => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [x, y]);
  const bg = useMotionTemplate`radial-gradient(500px circle at ${sx}px ${sy}px, rgba(255,200,87,.07), transparent 70%)`;
  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-30 hidden [@media(pointer:fine)]:block"
      style={{ background: bg }}
    />
  );
}

// A big soft glow in the status colour behind the page (green, amber or red).
const GLOW = { SAFE: 'rgba(34,197,94,.10)', AT_RISK: 'rgba(245,158,11,.12)', LIKELY_MISS: 'rgba(239,68,68,.14)' };
export function LevelGlow({ level }) {
  return (
    <motion.div
      className="pointer-events-none fixed -top-40 left-1/2 -z-0 h-[520px] w-[1100px] -translate-x-1/2 rounded-full blur-3xl"
      animate={{ backgroundColor: GLOW[level] || 'rgba(255,200,87,.06)', scale: [1, 1.06, 1] }}
      transition={{ backgroundColor: { duration: 1.2 }, scale: { duration: 6, repeat: Infinity, ease: 'easeInOut' } }}
    />
  );
}
