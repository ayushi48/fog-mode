// Time helpers. All times are stored as epoch milliseconds.
// Clock times in the timetable are Indian Standard Time (UTC+5:30).
export const MIN = 60_000;
const IST_OFFSET = 330 * MIN;

export function istParts(ms) {
  const d = new Date(ms + IST_OFFSET);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() };
}

// "HH:MM" on the IST day of refMs (+ dayOffset days) -> epoch ms
export function istClock(refMs, hhmm, dayOffset = 0) {
  const p = istParts(refMs);
  const [h, m] = hhmm.split(':').map(Number);
  return Date.UTC(p.y, p.m, p.d, h, m) - IST_OFFSET + dayOffset * 86_400_000;
}

export function fmtIST(ms) {
  if (ms == null) return '--:--';
  const p = istParts(ms);
  const h12 = p.hh % 12 || 12;
  return `${h12}:${String(p.mm).padStart(2, '0')} ${p.hh < 12 ? 'AM' : 'PM'}`;
}

export function addClock(hhmm, mins) {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
