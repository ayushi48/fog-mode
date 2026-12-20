import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { KeyRound, Sparkles } from 'lucide-react';
import { useLang } from '../lib/i18n.jsx';
import { useAuth } from '../auth/AuthProvider.jsx';
import { env } from '../lib/env.js';
import { Logo, FogBackground } from '../components/Brand.jsx';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function AuthPage({ mode }) {
  const { user, login, signup, loginGoogle, loginDemo, googleAvailable, authError } = useAuth();
  const nav = useNavigate();
  const { t } = useLang();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const isSignup = mode === 'signup';

  if (user) return <Navigate to="/app" replace />;

  async function run(kind, fn) {
    setBusy(kind);
    setErr('');
    try {
      const r = await fn();
      if (kind !== 'google' || r === 'already') nav('/app');
    } catch (e) {
      setErr(e.code ? { code: e.code } : e.message || 'Something went wrong');
    } finally {
      setBusy('');
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="relative grid min-h-screen place-items-center px-4 py-10">
      <FogBackground strong />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="card p-7">
          <h1 className="font-display text-2xl font-bold">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1 text-sm text-slate-400">{isSignup ? 'Start tracking your connections in a minute.' : 'Log in to see your trips.'}</p>

          {/* Demo box for judges */}
          <div className="mt-5 rounded-xl border border-lamp-400/30 bg-lamp-400/10 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-lamp-300"><Sparkles size={16} /> Judges: one-click demo</div>
            <p className="mt-1 text-xs text-slate-300">Email: <code className="text-white">{env.demoEmail}</code> · Password: <code className="text-white">{env.demoPassword}</code></p>
            <button disabled={!!busy} onClick={() => run('demo', loginDemo)} className="btn-primary mt-3 w-full">
              <KeyRound size={16} /> {busy === 'demo' ? 'Opening demo…' : 'Log in as demo'}
            </button>
          </div>

          {/* Google shows only when it is set up in Cognito (VITE_GOOGLE_ENABLED=true).
              Without it Cognito says "Login option is not available". */}
          {googleAvailable && (
            <button
              disabled={!!busy}
              onClick={() => run('google', loginGoogle)}
              className="btn mt-4 w-full border border-[#dadce0] bg-[#ffffff] text-[#1f1f1f] hover:bg-[#f8f9fa]"
            >
              <GoogleIcon /> {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
            </button>
          )}

          <div className="my-5 flex items-center gap-3 text-xs text-slate-500"><div className="h-px flex-1 bg-white/10" /> or with email <div className="h-px flex-1 bg-white/10" /></div>

          <form onSubmit={(e) => { e.preventDefault(); run('email', () => (isSignup ? signup(form.name, form.email, form.password) : login(form.email, form.password))); }} className="space-y-3">
            {isSignup && (
              <div>
                <label className="label">Name</label>
                <input className="input" value={form.name} onChange={set('name')} placeholder="Riya Sharma" required />
              </div>
            )}
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" required />
            </div>
            <div>
              <label className="label">Password</label>
              <input className="input" type="password" value={form.password} onChange={set('password')} placeholder="At least 8 characters, 1 number" minLength={8} required />
            </div>
            {err?.code && (
              <div role="alert" className="rounded-lg border border-miss/30 bg-miss/10 p-3 text-sm text-red-300">
                <b className="block">{t(`auth_${err.code}`)}</b>
                {err.code === 'not_registered' && <Link to="/signup" className="mt-1 inline-block font-semibold underline">{t('auth_goSignup')}</Link>}
                {err.code === 'already_registered' && <Link to="/login" className="mt-1 inline-block font-semibold underline">{t('auth_goLogin')}</Link>}
                {err.code === 'wrong_password' && <span className="mt-1 block text-xs opacity-90">{t('auth_wrongHint')}</span>}
              </div>
            )}
            {((err && !err.code) || authError) && <p className="rounded-lg bg-miss/10 p-2.5 text-sm text-red-300">{err && !err.code ? err : authError}</p>}
            <button disabled={!!busy} className="btn-primary w-full">{busy === 'email' ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}</button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-400">
            {isSignup ? 'Already have an account? ' : 'New here? '}
            <Link to={isSignup ? '/login' : '/signup'} className="font-semibold text-lamp-300 hover:underline">{isSignup ? 'Log in' : 'Create an account'}</Link>
          </p>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500"><Link to="/" className="hover:text-white">← Back to home</Link><span className="mx-2">·</span><Link to="/privacy" className="hover:text-white">{t('pv_link')}</Link></p>
      </motion.div>
    </div>
  );
}
