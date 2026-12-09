export type LanguageCode = 'en';

export type TutorFocus = 'free_conversation' | 'roleplay' | 'grammar_drill';

export type RoleplayScenarioId =
  | 'customer_service'
  | 'travel'
  | 'daily_life'
  | 'job_interview';

export type StudentLevel = 'A1' | 'A2' | 'A2_B1' | 'B1' | 'B2' | 'C1';

export interface VoiceOption {
  id: string;
  label: string;
  accentHint: string;
  description: string;
  genderHint: 'feminine' | 'masculine' | 'neutral';
}

export interface SessionConfig {
  language: LanguageCode;
  focus: TutorFocus;
  roleplayScenario: RoleplayScenarioId;
  customTopic?: string;
  level: StudentLevel;
  voiceName: string;
}

export type TranscriptSpeaker = 'user' | 'tutor';

export interface TranscriptEntry {
  id: string;
  speaker: TranscriptSpeaker;
  text: string;
  timestamp: number;
  isFinal: boolean;
}

export type SessionPhase =
  | 'idle'
  | 'connecting'
  | 'active'
  | 'ending'
  | 'generating_report'
  | 'completed'
  | 'error';

export type SpeakingActor = 'idle' | 'user' | 'tutor';

export interface QuickHelperResult {
  kind: 'reply_options' | 'translation';
  title: string;
  items?: string[];
  translation?: string;
  originalText?: string;
  createdAt: number;
}
