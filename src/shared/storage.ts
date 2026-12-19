import { DEFAULTS, SCHEMA_VERSION, type StorageSchema } from "./types";

type Key = keyof StorageSchema;

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Merge stored value over defaults so newly added fields always exist. */
function withDefaults<K extends Key>(
  key: K,
  stored: unknown,
): StorageSchema[K] {
  const def: unknown = structuredClone(DEFAULTS[key]);
  if (stored === undefined || stored === null) return def as StorageSchema[K];
  if (isPlainObject(def) && isPlainObject(stored)) {
    return { ...def, ...stored } as StorageSchema[K];
  }
  return stored as StorageSchema[K];
}

export async function get<K extends Key>(key: K): Promise<StorageSchema[K]> {
  const res = await chrome.storage.local.get(key);
  return withDefaults(key, res[key]);
}

export async function set<K extends Key>(
  key: K,
  value: StorageSchema[K],
): Promise<void> {
  await chrome.storage.local.set({ [key]: value });
}

/** Read-modify-write. Fine for user-driven writes; not for high-frequency ones. */
export async function update<K extends Key>(
  key: K,
  fn: (current: StorageSchema[K]) => StorageSchema[K],
): Promise<StorageSchema[K]> {
  const next = fn(await get(key));
  await set(key, next);
  return next;
}

/** Calls cb whenever `key` changes (from any context). Returns an unsubscribe fn. */
export function subscribe<K extends Key>(
  key: K,
  cb: (value: StorageSchema[K], previous: StorageSchema[K]) => void,
): () => void {
  const listener = (
    changes: Record<string, chrome.storage.StorageChange>,
    area: string,
  ) => {
    if (area !== "local") return;
    const change = changes[key as string];
    if (!change) return;
    cb(withDefaults(key, change.newValue), withDefaults(key, change.oldValue));
  };
  chrome.storage.onChanged.addListener(listener);
  return () => {
    try {
      chrome.storage.onChanged.removeListener(listener);
    } catch {}
  };
}

/* ---------- migrations ---------- */

type Data = Record<string, unknown>;

/** migrations[n] upgrades data from version n-1 to n. Add new ones here. */
const migrations: Record<number, (data: Data) => Data> = {
  // 2: (d) => ({ ...d, /* reshape something */ }),
};

/** Seeds defaults on first run and upgrades old data. Call from the background worker. */
export async function migrate(): Promise<void> {
  const all = (await chrome.storage.local.get(null)) as Data;
  let version = typeof all.schemaVersion === "number" ? all.schemaVersion : 0;
  let data: Data = all;

  const missing = Object.keys(DEFAULTS).filter((k) => !(k in all));
  if (version >= SCHEMA_VERSION && missing.length === 0) return;

  while (version < SCHEMA_VERSION) {
    version++;
    const step = migrations[version];
    if (step) data = step(data);
  }

  // Fill in any missing top-level keys; existing data wins.
  const next = {
    ...structuredClone(DEFAULTS),
    ...data,
    schemaVersion: SCHEMA_VERSION,
  };
  await chrome.storage.local.set(next);
}
