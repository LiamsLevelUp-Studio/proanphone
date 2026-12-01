import type { GalleryPhoto } from '../types/phone';

const DB_NAME = 'auraos_photos_db';
const DB_VERSION = 1;
const STORE_NAME = 'photos';

interface StoredPhotoRecord {
  key: string;
  scope: string;
  orderTs: number;
  photo: GalleryPhoto;
}

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        store.createIndex('scope', 'scope', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed opening IndexedDB'));
  });
}

function makeKey(scope: string, photoId: string): string {
  return `${scope}::${photoId}`;
}

export async function loadLocalPhotos(scope: string): Promise<GalleryPhoto[]> {
  try {
    const db = await openPhotoDb();
    return await new Promise<GalleryPhoto[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('scope');
      const req = index.getAll(scope);
      req.onsuccess = () => {
        const records = (req.result as StoredPhotoRecord[]) || [];
        records.sort((a, b) => b.orderTs - a.orderTs);
        resolve(records.map((r) => r.photo));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveLocalPhoto(scope: string, photo: GalleryPhoto): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredPhotoRecord = {
        key: makeKey(scope, photo.id),
        scope,
        orderTs: Date.now(),
        photo,
      };
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore IndexedDB quota/privacy error
  }
}

export async function updateLocalPhotoFavorite(
  scope: string,
  photoId: string,
  favorite: boolean
): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const key = makeKey(scope, photoId);
      const getReq = store.get(key);
      getReq.onsuccess = () => {
        const existing = getReq.result as StoredPhotoRecord | undefined;
        if (!existing) {
          resolve();
          return;
        }
        const putReq = store.put({
          ...existing,
          photo: { ...existing.photo, favorite },
        });
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  } catch {
    // Ignore
  }
}

export async function deleteLocalPhoto(scope: string, photoId: string): Promise<void> {
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(makeKey(scope, photoId));
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }
}

export async function saveCustomWallpaperImage(
  scope: string,
  slot: 'home' | 'lock',
  dataUrl: string | null
): Promise<void> {
  const wallScope = `__wallpaper_${scope}`;
  const id = `slot_${slot}`;
  try {
    const db = await openPhotoDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      if (!dataUrl) {
        const req = store.delete(makeKey(wallScope, id));
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
        return;
      }
      const record: StoredPhotoRecord = {
        key: makeKey(wallScope, id),
        scope: wallScope,
        orderTs: Date.now(),
        photo: {
          id,
          ownerId: scope,
          title: slot,
          lens: '1x',
          filter: 'natural',
          scene: 'upload',
          favorite: false,
          capturedLabel: slot,
          imageData: dataUrl,
        },
      };
      const req = store.put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }
}

export async function loadCustomWallpaperImages(
  scope: string
): Promise<{ homePhotoUrl: string | null; lockPhotoUrl: string | null }> {
  try {
    const records = await loadLocalPhotos(`__wallpaper_${scope}`);
    const home = records.find((r) => r.id === 'slot_home')?.imageData || null;
    const lock = records.find((r) => r.id === 'slot_lock')?.imageData || null;
    return { homePhotoUrl: home, lockPhotoUrl: lock };
  } catch {
    return { homePhotoUrl: null, lockPhotoUrl: null };
  }
}

