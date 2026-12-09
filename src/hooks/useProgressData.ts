import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  exportBackupAsJsonString,
  restoreBackupFromJsonString,
} from '../storage/backupService';
import {
  clearAllProgressData,
  deleteSession,
  listReviewItems,
  listSessions,
  saveSessionWithReviewItems,
  updateReviewItemStatus,
} from '../storage/sessionRepository';
import type { ReviewItem, StoredSession } from '../types/storage';

export interface ProgressStats {
  totalPracticeSeconds: number;
  sessionCount: number;
  averageOverallScore: number | null;
  pendingReviewCount: number;
}

export function useProgressData() {
  const [sessions, setSessions] = useState<StoredSession[]>([]);
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [loadedSessions, loadedReviews] = await Promise.all([
        listSessions(),
        listReviewItems(),
      ]);
      setSessions(loadedSessions);
      setReviewItems(loadedReviews);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar histórico local.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const saveCompletedSession = useCallback(async (session: StoredSession) => {
    const addedReviews = await saveSessionWithReviewItems(session);
    setSessions((prev) => [session, ...prev.filter((s) => s.id !== session.id)]);
    if (addedReviews.length > 0) {
      setReviewItems((prev) => {
        const ids = new Set(addedReviews.map((r) => r.id));
        return [...addedReviews, ...prev.filter((item) => !ids.has(item.id))];
      });
    }
  }, []);

  const removeSession = useCallback(async (sessionId: string) => {
    await deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setReviewItems((prev) => prev.filter((r) => r.sessionId !== sessionId));
  }, []);

  const toggleReviewMastered = useCallback(
    async (itemId: string, mastered: boolean) => {
      const updated = await updateReviewItemStatus(itemId, mastered);
      if (updated) {
        setReviewItems((prev) =>
          prev.map((item) => (item.id === itemId ? updated : item))
        );
      }
    },
    []
  );

  const exportBackup = useCallback(async () => {
    const jsonString = await exportBackupAsJsonString();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const datePart = new Date().toISOString().slice(0, 10);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `englishlive-backup-${datePart}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, []);

  const importBackup = useCallback(
    async (rawJson: string, mode: 'merge' | 'replace' = 'merge') => {
      const result = await restoreBackupFromJsonString(rawJson, mode);
      await reload();
      return result;
    },
    [reload]
  );

  const clearAll = useCallback(async () => {
    await clearAllProgressData();
    setSessions([]);
    setReviewItems([]);
  }, []);

  const stats = useMemo<ProgressStats>(() => {
    const totalPracticeSeconds = sessions.reduce(
      (sum, item) => sum + item.durationSeconds,
      0
    );
    const scored = sessions.filter((s) => s.report !== null);
    const averageOverallScore =
      scored.length > 0
        ? Math.round(
            scored.reduce((sum, s) => sum + (s.report?.scores.overall ?? 0), 0) /
              scored.length
          )
        : null;
    const pendingReviewCount = reviewItems.filter((item) => !item.mastered).length;

    return {
      totalPracticeSeconds,
      sessionCount: sessions.length,
      averageOverallScore,
      pendingReviewCount,
    };
  }, [sessions, reviewItems]);

  return {
    sessions,
    reviewItems,
    stats,
    isLoading,
    error,
    reload,
    saveCompletedSession,
    removeSession,
    toggleReviewMastered,
    exportBackup,
    importBackup,
    clearAll,
  };
}
