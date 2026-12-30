// Client-only storage for user-uploaded Custom theme assets (background, mascot).
// Kept entirely in the browser's IndexedDB: no server upload endpoint, so this
// cosmetic personalization layer adds no new backend attack surface.

const DB_NAME = "artex-custom-theme";
const STORE_NAME = "assets";
const DB_VERSION = 1;

export type CustomAssetKey = "background" | "mascot";

export interface CustomAssetRecord {
  blob: Blob;
  type: string;
  name: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function setCustomAsset(key: CustomAssetKey, file: File): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put({ blob: file, type: file.type, name: file.name } satisfies CustomAssetRecord, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  notify(key);
}

export async function getCustomAsset(key: CustomAssetKey): Promise<CustomAssetRecord | undefined> {
  const db = await openDB();
  const result = await new Promise<CustomAssetRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result as CustomAssetRecord | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return result;
}

export async function clearCustomAsset(key: CustomAssetKey): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
  notify(key);
}

// Simple pub/sub so the backdrop/mascot re-render right after an upload,
// without wiring this cosmetic state through the global preferences store.
type Listener = (key: CustomAssetKey) => void;
const listeners = new Set<Listener>();

function notify(key: CustomAssetKey) {
  for (const l of listeners) l(key);
}

export function subscribeCustomAssets(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Surface opacity (0.3..1): how opaque the app panels stay over an uploaded
// background. 1 = fully solid (background hidden), lower = more see-through.
// Stored in localStorage only — same client-only, cosmetic spirit as the assets.
const SURFACE_OPACITY_KEY = "artex-custom-surface-opacity";
export const DEFAULT_SURFACE_OPACITY = 0.8;

export function getSurfaceOpacity(): number {
  try {
    const raw = window.localStorage.getItem(SURFACE_OPACITY_KEY);
    if (raw === null) return DEFAULT_SURFACE_OPACITY;
    const n = Number.parseFloat(raw);
    if (Number.isNaN(n)) return DEFAULT_SURFACE_OPACITY;
    return Math.min(1, Math.max(0.3, n));
  } catch {
    return DEFAULT_SURFACE_OPACITY;
  }
}

export function setSurfaceOpacity(value: number): void {
  const clamped = Math.min(1, Math.max(0.3, value));
  try {
    window.localStorage.setItem(SURFACE_OPACITY_KEY, String(clamped));
  } catch {
    // Storage denied (private mode): the value just won't persist across reloads.
  }
  for (const l of opacityListeners) l(clamped);
}

type OpacityListener = (value: number) => void;
const opacityListeners = new Set<OpacityListener>();

export function subscribeSurfaceOpacity(listener: OpacityListener): () => void {
  opacityListeners.add(listener);
  return () => opacityListeners.delete(listener);
}

// Mascot size in px (clamped), and whether the mascot is hidden. Both are
// client-only localStorage prefs with their own change notifier, so the panel
// controls and the live mascot stay in sync without a global store.
const MASCOT_SIZE_KEY = "artex-custom-mascot-size";
export const MASCOT_SIZE_MIN = 56;
export const MASCOT_SIZE_MAX = 160;
export const DEFAULT_MASCOT_SIZE = 88;

const MASCOT_HIDDEN_KEY = "artex-custom-mascot-hidden";

function clampSize(n: number): number {
  return Math.min(MASCOT_SIZE_MAX, Math.max(MASCOT_SIZE_MIN, Math.round(n)));
}

export function getMascotSize(): number {
  try {
    const raw = window.localStorage.getItem(MASCOT_SIZE_KEY);
    if (raw === null) return DEFAULT_MASCOT_SIZE;
    const n = Number.parseInt(raw, 10);
    return Number.isNaN(n) ? DEFAULT_MASCOT_SIZE : clampSize(n);
  } catch {
    return DEFAULT_MASCOT_SIZE;
  }
}

export function setMascotSize(value: number): void {
  const clamped = clampSize(value);
  try {
    window.localStorage.setItem(MASCOT_SIZE_KEY, String(clamped));
  } catch {
    // Storage denied: value just won't persist.
  }
  notifyMascotSettings();
}

export function getMascotHidden(): boolean {
  try {
    return window.localStorage.getItem(MASCOT_HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function setMascotHidden(hidden: boolean): void {
  try {
    window.localStorage.setItem(MASCOT_HIDDEN_KEY, hidden ? "1" : "0");
  } catch {
    // Storage denied: value just won't persist.
  }
  notifyMascotSettings();
}

type MascotSettingsListener = () => void;
const mascotSettingsListeners = new Set<MascotSettingsListener>();

function notifyMascotSettings() {
  for (const l of mascotSettingsListeners) l();
}

export function subscribeMascotSettings(listener: MascotSettingsListener): () => void {
  mascotSettingsListeners.add(listener);
  return () => mascotSettingsListeners.delete(listener);
}
