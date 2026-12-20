import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring, useTransform } from 'framer-motion';
import { Menu, TrainFront, X } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider.jsx';
import { useLang } from '../lib/i18n.jsx';
import { Logo, FogBackground, LangToggle, ThemeToggle } from '../components/Brand.jsx';
import Hero from '../components/landing/Hero.jsx';
import Problem, { Ribbon, Stats } from '../components/landing/Problem.jsx';
import Journey from '../components/landing/Journey.jsx';
import AlertBrain from '../components/landing/AlertBrain.jsx';
import Features from '../components/landing/Features.jsx';
import { Aws, Faq } from '../components/landing/AwsFaq.jsx';
import TrainScene from '../components/landing/TrainScene.jsx';
import LiveFog from '../components/landing/LiveFog.jsx';
import { DemoButton, reveal } from '../components/landing/shared.jsx';
import { CursorLight } from '../components/fx.jsx';

const NAV = [['#problem', 'ld_navProblem'], ['#live', 'ld_navLive'], ['#how', 'ld_navHow'], ['#brain', 'ld_navBrain'], ['#features', 'ld_navFeatures'], ['#aws', 'ld_navAws'], ['#faq', 'ld_navFaq']];

// A small train that rides a rail under the menu as you scroll down the page.
function ScrollRail() {
  const { scrollYProgress } = useScroll();
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 26 });
  const left = useTransform(p, (v) => `calc(${v * 100}% - ${v * 22}px)`);
  return (
    <div className="relative h-[3px] bg-white/5">
      <motion.div className="absolute inset-y-0 left-0 bg-gradient-to-r from-lamp-500 to-lamp-300" style={{ width: useTransform(p, (v) => `${v * 100}%`) }} />
      <motion.span className="absolute -top-[8px] grid h-[19px] w-[22px] place-items-center rounded-md bg-lamp-400 text-ink shadow-[0_0_12px_rgba(255,200,87,.6)]" style={{ left }} aria-hidden="true"><TrainFront size={13} /></motion.span>
    </div>
  );
}

function Header() {
  const { user } = useAuth();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/5 bg-night-950/70 backdrop-blur-lg">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Logo />
        <nav className="hidden items-center gap-5 text-sm text-slate-300 lg:flex">
          {NAV.map(([href, k]) => <a key={href} href={href} className="transition hover:text-lamp-300">{t(k)}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
            <LangToggle />
          {user ? <Link to="/app" className="btn-primary">{t('myTrips')}</Link> : (
            <>
              <Link to="/login" className="btn-ghost hidden sm:inline-flex">{t('ld_login')}</Link>
              <Link to="/signup" className="btn-primary hidden sm:inline-flex">{t('ld_signup')}</Link>
            </>
          )}
          <button className="btn-ghost px-2.5 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-white/5 lg:hidden">
            <div className="flex flex-col gap-1 px-4 py-3 text-sm">
              {NAV.map(([href, k]) => <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/5">{t(k)}</a>)}
              {!user && <Link to="/login" className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/5 sm:hidden">{t('ld_login')}</Link>}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
      <ScrollRail />
    </header>
  );
}

function Cta() {
  const { user } = useAuth();
  const { t } = useLang();
  return (
    <section className="relative overflow-hidden pb-48 pt-28">
      <FogBackground strong />
      <motion.div {...reveal} className="relative mx-auto max-w-3xl px-4 text-center">
        <h2 className="font-display text-3xl font-bold leading-tight sm:text-5xl">{t('ld_ctaTitle')}</h2>
        <p className="mt-4 text-lg text-slate-400">{t('ld_ctaSub')}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <DemoButton />
          {!user && <Link to="/signup" className="btn-ghost px-6 py-3 text-base">{t('ld_createAcc')}</Link>}
        </div>
      </motion.div>
      <TrainScene tall={false} />
    </section>
  );
}

export default function Landing() {
  const { t } = useLang();
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative overflow-x-clip">
        <CursorLight />
        <Header />
        <Hero />
        <Stats />
        <LiveFog />
        <Ribbon />
        <Problem />
        <Journey />
        <AlertBrain />
        <Features />
        <Aws />
        <Faq />
        <Cta />
        <footer className="border-t border-white/10 py-8 text-center text-sm text-slate-500">
          {t('ld_footer')}
          <span className="mx-2">·</span>
          <Link to="/privacy" className="underline-offset-4 hover:text-lamp-300 hover:underline">{t('pv_link')}</Link>
        </footer>
      </div>
    </MotionConfig>
  );
}
