import type { CaptureMode, PhotoSlot } from './types';

export type GalleryItem = { id: string; createdAt: number; mode: CaptureMode; blob: Blob };

const DB_NAME = 'ourshoots';
const STORE = 'results';
const PIN_KEY = 'ourshoots.pinHash';

export function resultId(slots: Array<PhotoSlot | null>): string {
  return slots.filter((s): s is PhotoSlot => s !== null).map((s) => s.id).join('-');
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function saveResult(item: GalleryItem): Promise<void> {
  await run('readwrite', (s) => s.put(item));
}

export async function listResults(): Promise<GalleryItem[]> {
  const items = await run<GalleryItem[]>('readonly', (s) => s.getAll());
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteResult(id: string): Promise<void> {
  await run('readwrite', (s) => s.delete(id));
}

export async function clearResults(): Promise<void> {
  await run('readwrite', (s) => s.clear());
}

export function isValidPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin);
}

async function hashPin(pin: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hasPin(): boolean {
  return localStorage.getItem(PIN_KEY) !== null;
}

export async function setPin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('PIN harus 4–6 angka.');
  localStorage.setItem(PIN_KEY, await hashPin(pin));
}

export async function verifyPin(pin: string): Promise<boolean> {
  const stored = localStorage.getItem(PIN_KEY);
  return stored !== null && stored === (await hashPin(pin));
}
