// Runs on an Amazon EventBridge schedule (every 2 minutes by default).
// Gets fresh train updates, re-checks every active trip, sends alerts via SNS.
import { store } from '../store/index.js';
import { processTrip } from '../lib/tripService.js';

export async function runChecks(now = Date.now()) {
  const trips = await store.listActiveTrips();
  let alerts = 0;
  for (const trip of trips) {
    try {
      const before = trip.alerts?.length || 0;
      await processTrip(trip, now, { drift: true });
      alerts += Math.max(0, (trip.alerts?.length || 0) - before);
      await store.putTrip(trip);
    } catch (e) {
      console.error(`[checker] trip ${trip.id} failed`, e);
    }
  }
  return { checked: trips.length, alerts };
}

export const handler = async () => {
  const result = await runChecks();
  console.log('[checker]', JSON.stringify(result));
  return result;
};
