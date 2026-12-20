import { config } from '../config.js';

export const notifier = config.notifier === 'sns'
  ? (await import('./sns.js')).default
  : (await import('./local.js')).default;
