// SAMPLE timetable for the demo. Train numbers and names are made up.
// Swap this file for a real timetable / live API later.
import { addClock } from '../lib/time.js';

const NAMES = [
  'Ganga Link Express', 'Doaba Mail', 'Sangam Superfast', 'Kohra Express',
  'Shital Express', 'Purvanchal Mail', 'Sarayu Express', 'Magadh Link',
  'Awadh Superfast', 'Himkiran Express', 'Saryu Intercity', 'Kashi Link',
];

function route(from, to, durationMin, deps, numBase, avgFogDelayMin) {
  return deps.map((dep, i) => ({
    no: String(numBase + i * 2),
    name: NAMES[(Math.floor(numBase / 7) + i) % NAMES.length],
    from,
    to,
    dep,
    durationMin,
    arr: addClock(dep, durationMin),
    platform: ((numBase + i) % 6) + 1,
    avgFogDelayMin,
  }));
}

export const TRAINS = [
  ...route('NDLS', 'CNB', 290, ['00:35', '04:10', '06:00', '08:25', '11:50', '14:30', '16:05', '18:40', '21:15', '23:20'], 12401, 40),
  ...route('CNB', 'PNBE', 480, ['01:20', '03:45', '06:30', '09:10', '11:40', '13:55', '16:20', '18:50', '20:35', '22:10', '23:45'], 13201, 45),
  ...route('NDLS', 'LKO', 380, ['00:50', '05:30', '07:45', '10:15', '13:40', '16:30', '19:05', '22:00'], 12501, 35),
  ...route('LKO', 'GKP', 270, ['01:05', '04:30', '07:15', '09:50', '12:20', '15:10', '17:45', '20:15', '22:40'], 15001, 30),
  ...route('CNB', 'PRYJ', 200, ['02:15', '05:40', '08:30', '11:05', '14:20', '17:35', '20:50', '23:30'], 12601, 30),
];

export function trainsBetween(from, to) {
  return TRAINS.filter((t) => t.from === from && t.to === to).sort((a, b) => a.dep.localeCompare(b.dep));
}

export function trainByNo(no) {
  return TRAINS.find((t) => t.no === String(no));
}
