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

export async function login(email, password) {
  const s = await publicApi.post('/auth/login', { email, password });
  save(s);
  return s.user;
}

export async function signup(name, email, password) {
  const s = await publicApi.post('/auth/signup', { name, email, password });
  save(s);
  return s.user;
}

export async function loginGoogle() {
  throw new Error(`Google login works after AWS deploy (Amazon Cognito). In local mode, use email or the demo account (${env.demoEmail}).`);
}

export async function logout() {
  save(null);
}
