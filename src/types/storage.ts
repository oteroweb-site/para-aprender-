import type { LanguageCode, SessionConfig, TranscriptEntry } from './session';
import type { GrammarCorrection, SessionReport, VocabularyItem } from './report';

export interface StoredSession {
  id: string;
  createdAt: number;
  durationSeconds: number;
  config: SessionConfig;
  transcript: TranscriptEntry[];
  report: SessionReport | null;
}

export type ReviewItemKind = 'correction' | 'vocabulary';

export interface ReviewItem {
  id: string;
  sessionId: string;
  createdAt: number;
  language: LanguageCode;
  kind: ReviewItemKind;
  mastered: boolean;
  reviewCount: number;
  lastReviewedAt?: number;
  correction?: GrammarCorrection;
  vocabulary?: VocabularyItem;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  app: 'EnglishLive';
  sessions: StoredSession[];
  reviewItems: ReviewItem[];
}

export interface UserSettings {
  apiKey: string;
  defaultConfig: SessionConfig;
  showTranscriptByDefault: boolean;
}
