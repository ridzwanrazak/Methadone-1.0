import type {MethaCareDatabase} from '../types/methadone';
import {createSeedDatabase} from '../data/seedData';

const STORAGE_KEY = 'methacare_kkm_offline_db_v1';
const IDB_NAME = 'MethaCareKKMOfflineDB';
const IDB_STORE = 'snapshots';

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadDatabaseSync(): MethaCareDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MethaCareDatabase;
      if (parsed && Array.isArray(parsed.patients) && parsed.clinic) {
        return {
          ...parsed,
          clinic: {
            ...parsed.clinic,
            naloxoneAmpoulesInStock: parsed.clinic.naloxoneAmpoulesInStock ?? 12,
          },
          keyMovementLogs: Array.isArray(parsed.keyMovementLogs)
            ? parsed.keyMovementLogs
            : createSeedDatabase().keyMovementLogs,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  const seed = createSeedDatabase();
  saveDatabase(seed);
  return seed;
}

export async function saveDatabase(db: MethaCareDatabase): Promise<void> {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted frames
  }

  const idb = await openIdb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(db, 'latest');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function downloadJsonBackup(db: MethaCareDatabase): void {
  const blob = new Blob([JSON.stringify(db, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `MethaCare_KKM_Backup_${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCsvFile(filename: string, rows: string[][]): void {
  const csvContent = rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');
  const blob = new Blob([`\uFEFF${csvContent}`], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function validateImportedDatabase(rawText: string): MethaCareDatabase | null {
  try {
    const parsed = JSON.parse(rawText) as MethaCareDatabase;
    if (
      parsed &&
      typeof parsed === 'object' &&
      parsed.clinic &&
      Array.isArray(parsed.patients) &&
      Array.isArray(parsed.dispensingRecords) &&
      Array.isArray(parsed.appointments) &&
      Array.isArray(parsed.bloodRecords) &&
      Array.isArray(parsed.urineRecords) &&
      Array.isArray(parsed.stockLedger)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
