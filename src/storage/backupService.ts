import type { BackupPayload, ReviewItem, StoredSession } from '../types/storage';
import {
  buildReviewItemsFromSession,
  importBackupRecords,
  listReviewItems,
  listSessions,
} from './sessionRepository';

/**
 * Creates a portable JSON backup containing sessions and review items.
 * Intentionally excludes API keys or sensitive credentials.
 */
export function createBackupPayload(
  sessions: StoredSession[],
  reviewItems: ReviewItem[]
): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'EnglishLive',
    sessions,
    reviewItems,
  };
}

export function parseAndValidateBackup(rawJson: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Arquivo JSON inválido.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Estrutura de backup inválida.');
  }

  const candidate = parsed as Partial<BackupPayload>;
  if (candidate.version !== 1 || candidate.app !== 'EnglishLive') {
    throw new Error('Formato ou versão de backup não reconhecido.');
  }

  if (!Array.isArray(candidate.sessions)) {
    throw new Error('Backup não contém a lista de sessões.');
  }

  const validSessions: StoredSession[] = candidate.sessions.filter(
    (s): s is StoredSession =>
      Boolean(
        s &&
          typeof s === 'object' &&
          typeof s.id === 'string' &&
          typeof s.createdAt === 'number' &&
          typeof s.durationSeconds === 'number' &&
          s.config &&
          Array.isArray(s.transcript)
      )
  );

  let validReviewItems: ReviewItem[] = [];
  if (Array.isArray(candidate.reviewItems)) {
    validReviewItems = candidate.reviewItems.filter(
      (item): item is ReviewItem =>
        Boolean(
          item &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.sessionId === 'string' &&
            (item.kind === 'correction' || item.kind === 'vocabulary')
        )
    );
  } else {
    validReviewItems = validSessions.flatMap(buildReviewItemsFromSession);
  }

  return {
    version: 1,
    exportedAt:
      typeof candidate.exportedAt === 'string'
        ? candidate.exportedAt
        : new Date().toISOString(),
    app: 'EnglishLive',
    sessions: validSessions,
    reviewItems: validReviewItems,
  };
}

export async function exportBackupAsJsonString(): Promise<string> {
  const [sessions, reviewItems] = await Promise.all([
    listSessions(),
    listReviewItems(),
  ]);
  return JSON.stringify(createBackupPayload(sessions, reviewItems), null, 2);
}

export async function restoreBackupFromJsonString(
  rawJson: string,
  mode: 'merge' | 'replace' = 'merge'
): Promise<{ importedSessions: number; importedReviewItems: number }> {
  const payload = parseAndValidateBackup(rawJson);
  await importBackupRecords(payload.sessions, payload.reviewItems, mode);
  return {
    importedSessions: payload.sessions.length,
    importedReviewItems: payload.reviewItems.length,
  };
}
