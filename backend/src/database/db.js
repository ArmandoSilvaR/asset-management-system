import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import { fileURLToPath } from 'node:url';

const adapterPath = fileURLToPath(new URL('../../db.json', import.meta.url));

export const initialDb = {
  users: [],
  assets: [],
  departments: [],
  maintenances: [],
  tickets: [],
  notifications: [],
  logs: [],
};

export const db = new Low(new JSONFile(adapterPath), initialDb);

// Ensure the JSON file exists and contains the expected top-level keys.
await db.read();
db.data = {
  ...initialDb,
  ...(db.data ?? {}),
};
await db.write();

export default db;

