import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Bot, ChevronDown, Clock, Database, Globe, KeyRound, Zap } from 'lucide-react';
import { useLang } from '../../lib/i18n.jsx';
import { SectionHead, later, reveal } from './shared.jsx';

const FLOW = [
  { name: 'EventBridge', icon: Clock, k: 'ld_flow1' },
  { name: 'Lambda', icon: Zap, k: 'ld_flow2' },
  { name: 'DynamoDB', icon: Database, k: 'ld_flow3' },
  { name: 'SNS', icon: Bell, k: 'ld_flow4' },
];
const SERVICES = [
  ['Amazon EventBridge', 'ld_aws1', Clock],
  ['AWS Lambda', 'ld_aws2', Zap],
  ['Amazon DynamoDB', 'ld_aws3', Database],
  ['Amazon SNS', 'ld_aws4', Bell],
  ['Amazon Cognito', 'ld_aws5', KeyRound],
  ['API Gateway + Amplify', 'ld_aws6', Globe],
  ['Amazon Bedrock', 'ld_aws7', Bot],
];

export function Aws() {
  const { t } = useLang();
  return (
    <section id="aws" className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-24">
      <SectionHead tag={t('ld_awsTag')} title={t('ld_awsTitle')} sub={t('ld_awsSub')} />
      <motion.div {...reveal} className="card relative mt-12 overflow-hidden p-6 sm:p-8">
        <div className="relative grid gap-4 md:grid-cols-4">
          {/* moving packet along the line */}
          <div className="absolute left-[12%] right-[12%] top-9 hidden h-[2px] bg-gradient-to-r from-lamp-400/10 via-lamp-400/50 to-lamp-400/10 md:block">
            <motion.span className="absolute -top-[5px] h-3 w-3 rounded-full bg-lamp-300 shadow-[0_0_14px_4px_rgba(255,200,87,.6)]" animate={{ left: ['0%', '100%'] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }} />
          </div>
          {FLOW.map((f, i) => (
            <motion.div key={f.name} {...later(i, 0.15)} className="relative flex flex-col items-center text-center">
              <span className="relative z-10 grid h-[72px] w-[72px] place-items-center rounded-2xl border border-lamp-400/40 bg-night-900"><f.icon className="text-lamp-400" size={28} /></span>
              <b className="mt-3">{f.name}</b>
              <span className="text-xs text-slate-400">{t(f.k)}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICES.map(([name, k, I], i) => (
          <motion.div key={name} {...later(i % 4, 0.06)} className="flex items-center gap-3 rounded-xl border border-white/10 bg-night-900/60 px-4 py-3">
            <I size={18} className="shrink-0 text-lamp-400" />
            <div><div className="text-sm font-semibold">{name}</div><div className="text-xs text-slate-400">{t(k)}</div></div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function Faq() {
  const { t } = useLang();
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="relative mx-auto max-w-3xl scroll-mt-24 px-4 py-20">
      <SectionHead title={t('ld_faqTitle')} />
      <div className="mt-10 space-y-3">
        {[1, 2, 3, 4, 5].map((n, i) => (
          <motion.div key={n} {...later(i, 0.06)} className={`card p-0 transition ${open === i ? 'border-lamp-400/30' : ''}`}>
            <button className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              {t(`ld_q${n}`)} <ChevronDown className={`shrink-0 transition ${open === i ? 'rotate-180 text-lamp-400' : ''}`} size={18} />
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-5 pb-5 text-slate-400">{t(`ld_a${n}`)}</motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
