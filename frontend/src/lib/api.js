import { env } from './env.js';

export function createApi(getToken) {
  async function req(method, path, body) {
    const token = getToken ? await getToken() : null;
    let res;
    try {
      res = await fetch(env.apiUrl + path, {
        method,
        headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new Error(`Can't reach the Fog Mode API at ${env.apiUrl}. Is the backend running?`);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || data.message || `Request failed (${res.status})`);
      err.status = res.status; // lets pages show their own message, e.g. for 404
      throw err;
    }
    return data;
  }
  return {
    get: (p) => req('GET', p),
    post: (p, b) => req('POST', p, b || {}),
    del: (p) => req('DELETE', p),
  };
}

export const publicApi = createApi(null);
