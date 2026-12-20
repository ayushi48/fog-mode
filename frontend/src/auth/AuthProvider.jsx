import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { env } from '../lib/env.js';
import { createApi } from '../lib/api.js';
import * as localAuth from './localAuth.js';

const AuthCtx = createContext(null);
const provider = env.authMode === 'cognito' ? await import('./cognitoAuth.js') : localAuth;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const refresh = useCallback(async () => {
    try {
      setUser(await provider.currentUser());
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    return provider.onAuthChange?.((err) => {
      if (err) setAuthError(err);
      refresh();
    });
  }, [refresh]);

  const api = useMemo(() => createApi(provider.getToken), []);

  const value = useMemo(() => ({
    user,
    loading,
    authError,
    api,
    googleAvailable: provider.googleAvailable,
    async login(email, password) {
      const u = await provider.login(email, password);
      setUser(u);
      return u;
    },
    async signup(name, email, password) {
      const u = await provider.signup(name, email, password);
      setUser(u);
      return u;
    },
    async loginGoogle() {
      const r = await provider.loginGoogle();
      if (r === 'already') await refresh(); // still logged in: go straight to the app
      return r;
    },
    async loginDemo() {
      const u = await provider.login(env.demoEmail, env.demoPassword);
      setUser(u);
      await api.post('/demo/reset');
      return u;
    },
    async logout() {
      await provider.logout();
      setUser(null);
    },
    isDemo: user?.email?.toLowerCase() === env.demoEmail.toLowerCase(),
  }), [user, loading, authError, api, refresh]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);
