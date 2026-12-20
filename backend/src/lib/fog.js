import { stationByCode } from '../data/stations.js';
import { trainByNo } from '../data/trains.js';
import { istParts } from './time.js';

// Fog forecast. Uses the real Open-Meteo forecast when we have one, else the mock below.
// Mock fog forecast: fog-zone stations in Dec/Jan/Feb, worst after midnight.
// The Fog Simulator can force it on or off (trip.fogOverride).
export function fogAdvisory(trip, now) {
  const avgDelay = trainByNo(trip.leg1.trainNo)?.avgFogDelayMin ?? 35;
  if (trip.fogOverride === true) return { level: 'dense', source: 'simulator', avgDelay };
  if (trip.fogOverride === false) return { level: 'clear', source: 'simulator', avgDelay: 0 };

  // Real forecast from Open-Meteo (saved by live.js), if it is less than 3 hours old.
  const w = trip.weather;
  if (w?.source === 'open-meteo' && now - w.at < 3 * 60 * 60 * 1000) {
    const delay = w.level === 'dense' ? avgDelay : w.level === 'moderate' ? Math.round(avgDelay * 0.6) : 0;
    return { level: w.level, source: 'open-meteo', avgDelay: delay, visibilityM: w.visibilityM, station: w.station, hourAt: w.hourAt };
  }

  const inZone = [trip.leg1.from, trip.leg1.to, trip.leg2.to].some((c) => stationByCode(c)?.fogZone);
  const { m, hh } = istParts(now);
  const season = m === 11 || m === 0 || m === 1;
  if (!inZone || !season) return { level: 'clear', source: 'forecast', avgDelay: 0 };
  if (hh < 8) return { level: 'dense', source: 'forecast', avgDelay };
  if (hh >= 20 || hh < 11) return { level: 'moderate', source: 'forecast', avgDelay: Math.round(avgDelay * 0.6) };
  return { level: 'clear', source: 'forecast', avgDelay: 0 };
}
