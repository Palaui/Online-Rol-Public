import type { ReliefImages } from '../core/online/protocol.ts';

const DATABASE = 'online-rol-relief';
const STORE = 'relief';
const KEPT = 'latest';

export interface ReliefCache {
  read(digest: string): Promise<ReliefImages | null>;
  write(images: ReliefImages): Promise<void>;
}

function opened(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function done<T>(request: IDBRequest<T>): Promise<T | null> {
  return new Promise((resolve) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

function isImages(value: unknown): value is ReliefImages {
  const images = (value ?? {}) as Record<string, unknown>;
  return (
    typeof images.digest === 'string' &&
    typeof images.under === 'string' &&
    typeof images.surface === 'string' &&
    typeof images.top === 'string' &&
    Array.isArray(images.shores)
  );
}

export function createReliefCache(): ReliefCache {
  let database: Promise<IDBDatabase | null> | null = null;
  const base = () => {
    database ??= opened();
    return database;
  };
  return {
    async read(digest) {
      const db = await base();
      if (!db) {
        return null;
      }
      try {
        const found = await done(db.transaction(STORE).objectStore(STORE).get(KEPT));
        return isImages(found) && found.digest === digest ? found : null;
      } catch {
        return null;
      }
    },
    async write(images) {
      const db = await base();
      if (!db) {
        return;
      }
      try {
        await done(db.transaction(STORE, 'readwrite').objectStore(STORE).put(images, KEPT));
      } catch {
        return;
      }
    },
  };
}
