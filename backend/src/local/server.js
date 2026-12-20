// Local dev server: same routes as AWS, plus simple email/password login.
// A timer runs the checker every 30 s (this is what EventBridge does on AWS).
import express from 'express';
import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { store } from '../store/index.js';
import { handleRequest } from '../http/routes.js';
import { runChecks } from '../handlers/checker.js';
import { hashPassword, verifyPassword, signToken, verifyToken } from './auth.js';

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Read the token (if any)
app.use((req, _res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : h;
  const claims = token ? verifyToken(token) : null;
  req.user = claims ? { sub: claims.sub, email: claims.email, name: claims.name } : null;
  next();
});

const publicUser = (u) => ({ sub: u.sub, email: u.email, name: u.name, isDemo: u.email === config.demoEmail });

app.post('/auth/signup', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const name = String(req.body?.name || '').trim() || email.split('@')[0];
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email' });
  if (password.length < 8) return res.status(400).json({ error: 'Password needs at least 8 characters' });
  if (await store.getUser(email)) return res.status(409).json({ error: 'An account with this email already exists', code: 'already_registered' });
  const user = { sub: randomUUID(), email, name, password: hashPassword(password) };
  await store.putUser(user);
  res.json({ token: signToken(publicUser(user)), user: publicUser(user) });
});

app.post('/auth/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const user = await store.getUser(email);
  if (!user) return res.status(404).json({ error: 'No account with this email', code: 'not_registered' });
  if (!verifyPassword(String(req.body?.password || ''), user.password)) {
    return res.status(401).json({ error: 'Wrong password', code: 'wrong_password' });
  }
  res.json({ token: signToken(publicUser(user)), user: publicUser(user) });
});

app.all('*', async (req, res) => {
  const out = await handleRequest({ method: req.method, path: req.path, body: req.body, user: req.user, query: req.query });
  res.status(out.status).json(out.body);
});

// Make sure the demo account exists
if (!(await store.getUser(config.demoEmail))) {
  await store.putUser({ sub: 'demo-user', email: config.demoEmail, name: 'Riya (Demo)', password: hashPassword(config.demoPassword) });
  console.log(`[local] demo user created: ${config.demoEmail}`);
}

app.listen(config.port, () => {
  console.log(`\n🌫️  Fog Mode API running at http://localhost:${config.port}`);
  console.log(`   Demo login: ${config.demoEmail} / ${config.demoPassword}`);
  console.log(`   Checker (like EventBridge) runs every ${config.localTickSeconds}s\n`);
});

setInterval(async () => {
  try {
    const r = await runChecks();
    if (r.alerts) console.log(`[checker] checked ${r.checked} trips, sent ${r.alerts} alerts`);
  } catch (e) {
    console.error('[checker] failed', e);
  }
}, config.localTickSeconds * 1000);
