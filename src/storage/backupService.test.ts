import { describe, expect, it } from 'vitest';
import { buildTutorSystemInstruction } from '../config/prompts';
import { DEFAULT_SESSION_CONFIG } from '../config/tutorPresets';
import type { StoredSession } from '../types/storage';
import {
  createBackupPayload,
  parseAndValidateBackup,
} from './backupService';
import { buildReviewItemsFromSession } from './sessionRepository';

const sampleSession: StoredSession = {
  id: 'session_test_1',
  createdAt: 1765300000000,
  durationSeconds: 185,
  config: {
    ...DEFAULT_SESSION_CONFIG,
    focus: 'roleplay',
    roleplayScenario: 'travel',
  },
  transcript: [
    {
      id: 't1',
      speaker: 'tutor',
      text: 'Hello! Where are you flying today?',
      timestamp: 1765300001000,
      isFinal: true,
    },
    {
      id: 't2',
      speaker: 'user',
      text: 'I go to London yesterday for work.',
      timestamp: 1765300005000,
      isFinal: true,
    },
  ],
  report: {
    topicSummary: 'Prática de check-in de viagem para Londres.',
    durationSeconds: 185,
    corrections: [
      {
        youSaid: 'I go to London yesterday',
        naturalEnglish: 'I went to London yesterday',
        explanationPt: 'Use o passado simples "went" com marcadores de passado como "yesterday".',
      },
    ],
    vocabulary: [
      {
        term: 'boarding pass',
        translationPt: 'cartão de embarque',
        example: 'May I see your boarding pass, please?',
      },
    ],
    scores: {
      comprehensionFluency: 78,
      grammaticalAccuracy: 68,
      overall: 73,
    },
    nextSessionGoal: 'Praticar verbos irregulares no passado simples.',
  },
};

describe('backupService & prompts', () => {
  it('extracts review items from a completed session report', () => {
    const items = buildReviewItemsFromSession(sampleSession);
    expect(items).toHaveLength(2);
    expect(items[0].kind).toBe('correction');
    expect(items[0].mastered).toBe(false);
    expect(items[1].kind).toBe('vocabulary');
    expect(items[1].vocabulary?.term).toBe('boarding pass');
  });

  it('creates and validates JSON backup without leaking API keys', () => {
    const reviewItems = buildReviewItemsFromSession(sampleSession);
    const payload = createBackupPayload([sampleSession], reviewItems);
    const json = JSON.stringify(payload);

    expect(json).not.toContain('apiKey');
    const parsed = parseAndValidateBackup(json);
    expect(parsed.sessions).toHaveLength(1);
    expect(parsed.reviewItems).toHaveLength(2);
  });

  it('rejects malformed or incompatible backup files', () => {
    expect(() => parseAndValidateBackup('{not json')).toThrow();
    expect(() =>
      parseAndValidateBackup(JSON.stringify({ version: 99, app: 'Other' }))
    ).toThrow();
  });

  it('builds English tutor system instruction tailored to level and roleplay', () => {
    const prompt = buildTutorSystemInstruction(sampleSession.config);
    expect(prompt).toContain('A2 to B1');
    expect(prompt).toContain('Travel scenarios');
    expect(prompt).toContain('SMART CORRECTION RULE');
  });
});
