// Local mode login against the local Express server.
import { env } from '../lib/env.js';
import { publicApi } from '../lib/api.js';

const KEY = 'fog-local-session';
let memory = null;

function save(session) {
  memory = session;
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage may be blocked; memory still works */
  }
}

function load() {
  if (memory) return memory;
  try {
    memory = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    memory = null;
  }
  return memory;
}

export const googleAvailable = false;

export async function currentUser() {
  return load()?.user || null;
}

export async function getToken() {
  return load()?.token || null;
}

// Error with a code the login page turns into a friendly, translated message.
function coded(e, map) {
  const code = map[e.status];
  if (!code) throw e;
  const err = new Error(code);
  err.code = code;
  throw err;
}

export async function login(email, password) {
  const s = await publicApi.post('/auth/login', { email, password }).catch((e) => coded(e, { 404: 'not_registered', 401: 'wrong_password' }));
  save(s);
  return s.user;
}

export async function signup(name, email, password) {
  const s = await publicApi.post('/auth/signup', { name, email, password }).catch((e) => coded(e, { 409: 'already_registered' }));
  save(s);
  return s.user;
}

export async function loginGoogle() {
  throw new Error(`Google login works after AWS deploy (Amazon Cognito). In local mode, use email or the demo account (${env.demoEmail}).`);
}

export async function logout() {
  save(null);
}
