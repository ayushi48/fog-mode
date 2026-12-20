// Local store: keeps data in memory and saves it to .local-data/db.json
// Same item layout as DynamoDB (pk / sk), so switching is easy.
import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve(process.cwd(), '.local-data', 'db.json');
let items = {};
try {
  items = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch {
  items = {};
}

function save() {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(items));
  } catch (e) {
    console.warn('[store] could not save local db:', e.message);
  }
}

const key = (pk, sk) => `${pk}|${sk}`;
const clone = (x) => (x ? structuredClone(x) : null);

export default {
  async putTrip(trip) {
    items[key(`USER#${trip.userId}`, `TRIP#${trip.id}`)] = { pk: `USER#${trip.userId}`, sk: `TRIP#${trip.id}`, type: 'TRIP', ...clone(trip) };
    save();
  },
  async getTrip(userId, id) {
    return clone(items[key(`USER#${userId}`, `TRIP#${id}`)]);
  },
  async listTrips(userId) {
    return Object.values(items).filter((i) => i.pk === `USER#${userId}` && i.type === 'TRIP').map(clone);
  },
  async deleteTrip(userId, id) {
    const t = items[key(`USER#${userId}`, `TRIP#${id}`)];
    if (t?.shareId) delete items[key(`SHARE#${t.shareId}`, 'SHARE')];
    delete items[key(`USER#${userId}`, `TRIP#${id}`)];
    save();
  },
  async listActiveTrips() {
    return Object.values(items).filter((i) => i.type === 'TRIP' && i.status === 'active').map(clone);
  },
  async putShare(shareId, userId, tripId) {
    items[key(`SHARE#${shareId}`, 'SHARE')] = { pk: `SHARE#${shareId}`, sk: 'SHARE', type: 'SHARE', userId, tripId };
    save();
  },
  async getShare(shareId) {
    return clone(items[key(`SHARE#${shareId}`, 'SHARE')]);
  },
  // Local-only users (AWS mode uses Cognito instead)
  async getUser(email) {
    return clone(items[key(`LOCALUSER#${email}`, 'PROFILE')]);
  },
  async putUser(user) {
    items[key(`LOCALUSER#${user.email}`, 'PROFILE')] = { pk: `LOCALUSER#${user.email}`, sk: 'PROFILE', type: 'USER', ...user };
    save();
  },
};
