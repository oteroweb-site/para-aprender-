import type { ReviewItem, StoredSession } from '../types/storage';
import {
  openDatabase,
  requestToPromise,
  REVIEW_ITEMS_STORE,
  SESSIONS_STORE,
  transactionDone,
} from './db';

/**
 * Extracts review notebook items from a session's generated report.
 */
export function buildReviewItemsFromSession(session: StoredSession): ReviewItem[] {
  if (!session.report) return [];

  const items: ReviewItem[] = [];
  const language = session.config.language;

  session.report.corrections.forEach((correction, index) => {
    items.push({
      id: `${session.id}_corr_${index}`,
      sessionId: session.id,
      createdAt: session.createdAt,
      language,
      kind: 'correction',
      mastered: false,
      reviewCount: 0,
      correction,
    });
  });

  session.report.vocabulary.forEach((vocabulary, index) => {
    items.push({
      id: `${session.id}_vocab_${index}`,
      sessionId: session.id,
      createdAt: session.createdAt,
      language,
      kind: 'vocabulary',
      mastered: false,
      reviewCount: 0,
      vocabulary,
    });
  });

  return items;
}

export async function saveSessionWithReviewItems(
  session: StoredSession
): Promise<ReviewItem[]> {
  const db = await openDatabase();
  const reviewItems = buildReviewItemsFromSession(session);

  const tx = db.transaction([SESSIONS_STORE, REVIEW_ITEMS_STORE], 'readwrite');
  const sessionStore = tx.objectStore(SESSIONS_STORE);
  const reviewStore = tx.objectStore(REVIEW_ITEMS_STORE);

  sessionStore.put(session);
  for (const item of reviewItems) {
    reviewStore.put(item);
  }

  await transactionDone(tx);
  return reviewItems;
}

export async function listSessions(): Promise<StoredSession[]> {
  const db = await openDatabase();
  const tx = db.transaction(SESSIONS_STORE, 'readonly');
  const store = tx.objectStore(SESSIONS_STORE);
  const items = await requestToPromise(store.getAll() as IDBRequest<StoredSession[]>);
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteSession(sessionId: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([SESSIONS_STORE, REVIEW_ITEMS_STORE], 'readwrite');
  const sessionStore = tx.objectStore(SESSIONS_STORE);
  const reviewStore = tx.objectStore(REVIEW_ITEMS_STORE);

  sessionStore.delete(sessionId);

  const reviewIndex = reviewStore.index('sessionId');
  const keys = await requestToPromise(
    reviewIndex.getAllKeys(sessionId) as IDBRequest<IDBValidKey[]>
  );
  for (const key of keys) {
    reviewStore.delete(key);
  }

  await transactionDone(tx);
}

export async function listReviewItems(): Promise<ReviewItem[]> {
  const db = await openDatabase();
  const tx = db.transaction(REVIEW_ITEMS_STORE, 'readonly');
  const store = tx.objectStore(REVIEW_ITEMS_STORE);
  const items = await requestToPromise(store.getAll() as IDBRequest<ReviewItem[]>);
  return items.sort((a, b) => b.createdAt - a.createdAt);
}

export async function updateReviewItemStatus(
  id: string,
  mastered: boolean
): Promise<ReviewItem | null> {
  const db = await openDatabase();
  const tx = db.transaction(REVIEW_ITEMS_STORE, 'readwrite');
  const store = tx.objectStore(REVIEW_ITEMS_STORE);
  const existing = (await requestToPromise(store.get(id))) as ReviewItem | undefined;

  if (!existing) {
    await transactionDone(tx);
    return null;
  }

  const updated: ReviewItem = {
    ...existing,
    mastered,
    reviewCount: existing.reviewCount + 1,
    lastReviewedAt: Date.now(),
  };

  store.put(updated);
  await transactionDone(tx);
  return updated;
}

export async function importBackupRecords(
  sessions: StoredSession[],
  reviewItems: ReviewItem[],
  mode: 'merge' | 'replace'
): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([SESSIONS_STORE, REVIEW_ITEMS_STORE], 'readwrite');
  const sessionStore = tx.objectStore(SESSIONS_STORE);
  const reviewStore = tx.objectStore(REVIEW_ITEMS_STORE);

  if (mode === 'replace') {
    sessionStore.clear();
    reviewStore.clear();
  }

  for (const session of sessions) {
    sessionStore.put(session);
  }
  for (const item of reviewItems) {
    reviewStore.put(item);
  }

  await transactionDone(tx);
}

export async function clearAllProgressData(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([SESSIONS_STORE, REVIEW_ITEMS_STORE], 'readwrite');
  tx.objectStore(SESSIONS_STORE).clear();
  tx.objectStore(REVIEW_ITEMS_STORE).clear();
  await transactionDone(tx);
}
