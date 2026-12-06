import { Capacitor } from '@capacitor/core';
import type { Snapshot } from '../types';
import { initialSnapshot } from '../data';
import { recipeInventory } from './recipes';
export function upgradeSnapshot(snapshot: Snapshot): Snapshot {
  const existing = new Set(snapshot.inventory.map((item) => item.id));
  return {
    ...snapshot,
    inventory: [
      ...snapshot.inventory,
      ...structuredClone(recipeInventory.filter((item) => !existing.has(item.id))),
    ],
  };
}
let database: Promise<import('@capacitor-community/sqlite').SQLiteDBConnection> | undefined;
async function getDatabase() {
  if (!database)
    database = (async () => {
      const { CapacitorSQLite, SQLiteConnection } = await import('@capacitor-community/sqlite');
      const sqlite = new SQLiteConnection(CapacitorSQLite);
      const db = await sqlite.createConnection('teatime', false, 'no-encryption', 1, false);
      await db.open();
      await db.execute(
        'CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL);',
      );
      return db;
    })();
  return database;
}
export async function loadSnapshot(): Promise<Snapshot> {
  if (Capacitor.isNativePlatform()) {
    const db = await getDatabase();
    const result = await db.query('SELECT payload FROM app_state WHERE id = 1;');
    return upgradeSnapshot(
      result.values?.[0] ? JSON.parse(result.values[0].payload) : structuredClone(initialSnapshot),
    );
  }
  const raw = localStorage.getItem('teatime-data-v1');
  return upgradeSnapshot(raw ? JSON.parse(raw) : structuredClone(initialSnapshot));
}
export async function saveSnapshot(snapshot: Snapshot) {
  const payload = JSON.stringify(snapshot);
  if (Capacitor.isNativePlatform()) {
    const db = await getDatabase();
    await db.run('INSERT OR REPLACE INTO app_state (id, payload) VALUES (1, ?);', [payload]);
  } else localStorage.setItem('teatime-data-v1', payload);
}
