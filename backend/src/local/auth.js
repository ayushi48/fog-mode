// Local-only login (AWS mode uses Amazon Cognito instead).
import crypto from 'node:crypto';
import { config } from '../config.js';

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  const test = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
}

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

export function signToken(payload, ttlSec = 7 * 86400) {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSec };
  const data = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(body)}`;
  const sig = crypto.createHmac('sha256', config.jwtSecret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token) {
  try {
    const [h, p, s] = token.split('.');
    const sig = crypto.createHmac('sha256', config.jwtSecret).update(`${h}.${p}`).digest('base64url');
    if (sig !== s) return null;
    const body = JSON.parse(Buffer.from(p, 'base64url').toString());
    if (body.exp < Date.now() / 1000) return null;
    return body;
  } catch {
    return null;
  }
}
