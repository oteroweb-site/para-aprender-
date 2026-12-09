export const DB_NAME = 'englishlive_db';
export const DB_VERSION = 1;
export const SESSIONS_STORE = 'sessions';
export const REVIEW_ITEMS_STORE = 'reviewItems';

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não está disponível neste navegador.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
        const sessionStore = db.createObjectStore(SESSIONS_STORE, {
          keyPath: 'id',
        });
        sessionStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(REVIEW_ITEMS_STORE)) {
        const reviewStore = db.createObjectStore(REVIEW_ITEMS_STORE, {
          keyPath: 'id',
        });
        reviewStore.createIndex('sessionId', 'sessionId', { unique: false });
        reviewStore.createIndex('kind', 'kind', { unique: false });
        reviewStore.createIndex('mastered', 'mastered', { unique: false });
        reviewStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Erro ao abrir IndexedDB.'));
    };
  });

  return dbPromise;
}

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Falha na operação IndexedDB.'));
  });
}

export function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new Error('Erro na transação IndexedDB.'));
    tx.onabort = () =>
      reject(tx.error ?? new Error('Transação IndexedDB abortada.'));
  });
}
