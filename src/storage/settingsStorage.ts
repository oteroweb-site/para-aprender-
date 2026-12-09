import { DEFAULT_SESSION_CONFIG } from '../config/tutorPresets';
import type { SessionConfig } from '../types/session';
import type { UserSettings } from '../types/storage';

const API_KEY_STORAGE_KEY = 'englishlive_gemini_api_key';
const PREFS_STORAGE_KEY = 'englishlive_user_prefs_v1';

interface StoredPrefs {
  defaultConfig: SessionConfig;
  showTranscriptByDefault: boolean;
}

export function getStoredApiKey(): string {
  try {
    return localStorage.getItem(API_KEY_STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setStoredApiKey(apiKey: string): void {
  try {
    const trimmed = apiKey.trim();
    if (trimmed) {
      localStorage.setItem(API_KEY_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

export function getUserSettings(): UserSettings {
  const apiKey = getStoredApiKey();
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return {
        apiKey,
        defaultConfig: { ...DEFAULT_SESSION_CONFIG },
        showTranscriptByDefault: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      apiKey,
      defaultConfig: {
        ...DEFAULT_SESSION_CONFIG,
        ...(parsed.defaultConfig ?? {}),
      },
      showTranscriptByDefault: Boolean(parsed.showTranscriptByDefault ?? false),
    };
  } catch {
    return {
      apiKey,
      defaultConfig: { ...DEFAULT_SESSION_CONFIG },
      showTranscriptByDefault: false,
    };
  }
}

export function saveUserPreferences(prefs: {
  defaultConfig?: SessionConfig;
  showTranscriptByDefault?: boolean;
}): void {
  try {
    const current = getUserSettings();
    const next: StoredPrefs = {
      defaultConfig: prefs.defaultConfig ?? current.defaultConfig,
      showTranscriptByDefault:
        prefs.showTranscriptByDefault ?? current.showTranscriptByDefault,
    };
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}
