// Privacy policy page (/privacy). Needed so the Google login app can be published.
// Text lives in lib/privacyText.js (English + Hindi).
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useLang } from '../lib/i18n.jsx';
import { PRIVACY } from '../lib/privacyText.js';
import { Logo, FogBackground } from '../components/Brand.jsx';

const SECTIONS = [1, 2, 3, 4, 5, 6, 7, 8];
const REPO_ISSUES = 'https://github.com/ayushi48/fog-mode/issues';

export default function Privacy() {
  const { lang } = useLang();
  const p = PRIVACY[lang] || PRIVACY.en;
  return (
    <div className="relative min-h-screen px-4 pb-16 pt-6">
      <FogBackground />
      <div className="relative mx-auto max-w-3xl">
        <div className="flex items-center justify-between pr-36 sm:pr-40"><Logo /></div>
        <motion.article initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card mt-8 p-6 sm:p-10">
          <span className="chip border border-lamp-400/30 bg-lamp-400/10 text-lamp-300"><ShieldCheck size={14} /> Fog Mode</span>
          <h1 className="mt-4 font-display text-3xl font-bold sm:text-4xl">{p.pv_title}</h1>
          <p className="mt-1 text-sm text-slate-500">{p.pv_updated}</p>
          <p className="mt-5 text-lg text-slate-300">{p.pv_intro}</p>

          {SECTIONS.map((n) => (
            <section key={n} className="mt-8">
              <h2 className="font-display text-xl font-bold"><span className="mr-2 text-lamp-400">{n}.</span>{p[`pv_s${n}t`]}</h2>
              <ul className="mt-3 space-y-2">
                {p[`pv_s${n}`].map((line, i) => (
                  <li key={i} className="flex gap-3 text-slate-300"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lamp-400" />{line}</li>
                ))}
              </ul>
            </section>
          ))}

          <section className="mt-8 rounded-2xl border border-lamp-400/30 bg-lamp-400/10 p-5">
            <h2 className="font-display text-xl font-bold"><span className="mr-2 text-lamp-400">9.</span>{p.pv_s9t}</h2>
            <p className="mt-2 text-slate-300">{p.pv_s9}</p>
            <a href={REPO_ISSUES} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all font-semibold text-lamp-300 hover:underline">{REPO_ISSUES}</a>
          </section>
        </motion.article>
        <Link to="/" className="mt-6 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-lamp-300"><ArrowLeft size={15} /> {p.pv_back}</Link>
      </div>
    </div>
  );
}
