// Offline support: keeps a copy of the user's data on the phone, and a queue of
// changes made without internet that get sent to the server later.
// Stored in the phone's SQLite key-value store (it can hold far more than SecureStore).
import Storage from "expo-sqlite/kv-store";

const PREFIX = "paisaflow_offline_";
const cacheKey = (uid) => `${PREFIX}cache_${uid}`;
const queueKey = (uid) => `${PREFIX}queue_${uid}`;

async function readJSON(key, fallback) {
  try {
    const raw = await Storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const readCache = (uid) => readJSON(cacheKey(uid), null);
export const writeCache = (uid, data) =>
  Storage.setItem(cacheKey(uid), JSON.stringify(data));

export const readQueue = (uid) => readJSON(queueKey(uid), []);
export const writeQueue = (uid, queue) =>
  Storage.setItem(queueKey(uid), JSON.stringify(queue));

// Called on logout so the next person on this phone can't see the data.
export async function clearOfflineData() {
  const keys = await Storage.getAllKeys();
  await Promise.all(
    keys.filter((k) => k.startsWith(PREFIX)).map((k) => Storage.removeItem(k)),
  );
}

// Items created offline get a temporary id until the server gives a real one.
export const tempId = () =>
  `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
export const isTempId = (id) => String(id).startsWith("local-");

// Adds a change to the queue, merging it with earlier changes to the same item
// so the server gets as few requests as possible.
// op = { op: "add" | "update" | "remove", collection, id, body }
export function enqueue(queue, op) {
  const same = (q) =>
    !q.sending && q.collection === op.collection && q.id === op.id;

  if (op.op === "update") {
    const earlier = queue.find((q) => same(q) && q.op !== "remove");
    if (earlier) {
      return queue.map((q) =>
        q === earlier ? { ...q, body: { ...q.body, ...op.body } } : q,
      );
    }
  }

  if (op.op === "remove") {
    const pendingAdd = queue.find((q) => same(q) && q.op === "add");
    const rest = queue.filter((q) => !same(q));
    // Created and deleted while offline: the server never needs to hear about it.
    if (pendingAdd) return rest;
    return [...rest, op];
  }

  return [...queue, op];
}
