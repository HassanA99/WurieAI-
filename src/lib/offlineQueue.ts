export interface QueuedOfflineTurn {
  id: string;
  kind: "chat" | "voice";
  prompt?: string;
  base64Audio?: string;
  mimeType?: string;
  language: string;
  modelId: string;
  useWebSearch: boolean;
  agentMode: boolean;
  sessionId: string;
  createdAt: string;
}

const DB_NAME = "wuuri-offline-field-db";
const STORE_NAME = "queued_turns";
const DB_VERSION = 1;
export const OFFLINE_QUEUE_EVENT = "wuuri-offline-queue-updated";

function emitQueueUpdated(count: number) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(OFFLINE_QUEUE_EVENT, { detail: { count } })
    );
  }
}

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
  });
}

export async function listOfflineTurns(): Promise<QueuedOfflineTurn[]> {
  try {
    const db = await openQueueDb();
    return await new Promise<QueuedOfflineTurn[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result || []) as QueuedOfflineTurn[];
        items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

export async function enqueueOfflineTurn(
  turn: Omit<QueuedOfflineTurn, "id" | "createdAt">
): Promise<QueuedOfflineTurn> {
  const item: QueuedOfflineTurn = {
    ...turn,
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };

  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
    const all = await listOfflineTurns();
    emitQueueUpdated(all.length);
  } catch {
    // ignore storage quota errors gracefully
  }
  return item;
}

export async function removeOfflineTurn(id: string): Promise<void> {
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
    const all = await listOfflineTurns();
    emitQueueUpdated(all.length);
  } catch {
    // ignore
  }
}

export async function clearOfflineTurns(): Promise<void> {
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
    emitQueueUpdated(0);
  } catch {
    // ignore
  }
}
