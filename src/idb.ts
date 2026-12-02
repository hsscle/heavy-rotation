// Tiny IndexedDB key/value store. Typed arrays survive structured clone, so the whole dataset is cached as one record.
const DB = 'heavy-rotation', STORE = 'kv';
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function idbGet<T>(key: string): Promise<T | undefined> {
  try { const db = await open(); return await new Promise((res, rej) => { const r = db.transaction(STORE).objectStore(STORE).get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  catch { return undefined; }
}
export async function idbSet(key: string, val: unknown) {
  try { const db = await open(); await new Promise((res, rej) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(val, key); t.oncomplete = () => res(null); t.onerror = () => rej(t.error); }); } catch { /* private mode etc. */ }
}
export async function idbDel(key: string) {
  try { const db = await open(); await new Promise((res) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).delete(key); t.oncomplete = () => res(null); t.onerror = () => res(null); }); } catch { /* */ }
}
