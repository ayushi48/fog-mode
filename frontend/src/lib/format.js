// Everything is shown in Indian Standard Time.
const TZ = 'Asia/Kolkata';
const IST = 330 * 60000;

export function fmtTime(ms) {
  if (ms == null) return '--:--';
  return new Intl.DateTimeFormat('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(ms);
}

export function fmtDay(ms, lang = 'en') {
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' }).format(ms);
}

export function minsFromNow(ms, now = Date.now()) {
  return Math.round((ms - now) / 60000);
}

// "YYYY-MM-DD" + "HH:MM" in IST -> epoch ms
export function istToMs(dateStr, timeStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  return Date.UTC(y, m - 1, d, hh, mm) - IST;
}

export function todayIST() {
  const d = new Date(Date.now() + IST);
  return d.toISOString().slice(0, 10);
}

export function nowClockIST(addMin = 0) {
  const d = new Date(Date.now() + IST + addMin * 60000);
  return d.toISOString().slice(11, 16);
}
