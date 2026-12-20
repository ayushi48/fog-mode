import { config } from '../config.js';

export const store = config.store === 'dynamo'
  ? (await import('./dynamo.js')).default
  : (await import('./memory.js')).default;
