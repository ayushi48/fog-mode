import { trainsBetween } from '../data/trains.js';
import { istClock, MIN } from './time.js';

// Next trains from `from` to `to` leaving at or after afterMs (within 18 hours).
export function findNextTrains({ from, to, afterMs, excludeNo, limit = 3 }) {
  const list = [];
  for (const t of trainsBetween(from, to)) {
    for (const off of [-1, 0, 1]) {
      const dep = istClock(afterMs, t.dep, off);
      if (dep >= afterMs && dep <= afterMs + 18 * 60 * MIN) {
        list.push({ no: t.no, name: t.name, dep, arr: dep + t.durationMin * MIN, platform: t.platform });
      }
    }
  }
  return list
    .filter((x) => x.no !== String(excludeNo))
    .sort((a, b) => a.dep - b.dep)
    .slice(0, limit);
}
