// Light / dark theme. Light is the default; the choice is saved in this browser.
// index.html sets the class before the first paint, so there is no flash.
import { useEffect, useState } from 'react';

const KEY = 'fm-theme';
const listeners = new Set();

export function getTheme() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function setTheme(theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  try { localStorage.setItem(KEY, theme); } catch { /* private mode: ignore */ }
  listeners.forEach((fn) => fn(theme));
}

export function useTheme() {
  const [theme, set] = useState(getTheme);
  useEffect(() => {
    listeners.add(set);
    return () => listeners.delete(set);
  }, []);
  return [theme, setTheme];
}
