import { GoogleGenAI, Type, type Schema } from '@google/genai';
import {
  buildSessionReportPrompt,
  formatTranscriptForPrompt,
} from '../../config/prompts';
import type { SessionReport } from '../../types/report';
import type { SessionConfig, TranscriptEntry } from '../../types/session';

export const REPORT_MODEL = 'gemini-4-hydrogen';

const SESSION_REPORT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    topicSummary: {
      type: Type.STRING,
      description: 'Concise summary in Brazilian Portuguese of the session topic.',
    },
    corrections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          youSaid: { type: Type.STRING },
          naturalEnglish: { type: Type.STRING },
          explanationPt: { type: Type.STRING },
        },
        required: ['youSaid', 'naturalEnglish', 'explanationPt'],
      },
    },
    vocabulary: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          translationPt: { type: Type.STRING },
          example: { type: Type.STRING },
        },
        required: ['term', 'translationPt', 'example'],
      },
    },
    scores: {
      type: Type.OBJECT,
      properties: {
        comprehensionFluency: { type: Type.INTEGER },
        grammaticalAccuracy: { type: Type.INTEGER },
        overall: { type: Type.INTEGER },
      },
      required: ['comprehensionFluency', 'grammaticalAccuracy', 'overall'],
    },
    nextSessionGoal: {
      type: Type.STRING,
      description: 'One practical goal in Brazilian Portuguese for the next lesson.',
    },
  },
  required: [
    'topicSummary',
    'corrections',
    'vocabulary',
    'scores',
    'nextSessionGoal',
  ],
};

const REPLY_OPTIONS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Exactly 2 short, natural English reply options.',
    },
  },
  required: ['options'],
};

function clampScore(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(num)) return 70;
  return Math.max(0, Math.min(100, Math.round(num)));
}

/**
 * Generates the post-session structured report using `gemini-4-hydrogen`.
 */
export async function generateSessionReport(
  apiKey: string,
  transcript: TranscriptEntry[],
  config: SessionConfig,
  durationSeconds: number
): Promise<SessionReport> {
  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const prompt = buildSessionReportPrompt(transcript, config, durationSeconds);

  const response = await ai.models.generateContent({
    model: REPORT_MODEL,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: SESSION_REPORT_SCHEMA,
      temperature: 0.3,
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('O modelo não retornou conteúdo para o relatório.');
  }

  const parsed = JSON.parse(rawText) as Omit<SessionReport, 'durationSeconds'>;

  return {
    topicSummary: parsed.topicSummary || 'Prática de conversação em inglês.',
    durationSeconds,
    corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
    vocabulary: Array.isArray(parsed.vocabulary) ? parsed.vocabulary : [],
    scores: {
      comprehensionFluency: clampScore(parsed.scores?.comprehensionFluency),
      grammaticalAccuracy: clampScore(parsed.scores?.grammaticalAccuracy),
      overall: clampScore(parsed.scores?.overall),
    },
    nextSessionGoal:
      parsed.nextSessionGoal ||
      'Continuar praticando respostas completas mantendo atenção aos tempos verbais.',
  };
}

/**
 * Translates only the tutor's last spoken message into Brazilian Portuguese
 * without interrupting the live English audio session.
 */
export async function translateLastTutorMessage(
  apiKey: string,
  lastTutorText: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const response = await ai.models.generateContent({
    model: REPORT_MODEL,
    contents: `Translate the following English tutor message naturally into Brazilian Portuguese. Output ONLY the Portuguese translation, nothing else.\n\n"${lastTutorText}"`,
    config: {
      temperature: 0.2,
    },
  });

  return response.text?.trim() || 'Não foi possível traduzir esta fala.';
}

/**
 * Suggests 2 short natural ways the student can reply to the tutor's last prompt.
 */
export async function suggestQuickReplies(
  apiKey: string,
  transcript: TranscriptEntry[],
  level: SessionConfig['level']
): Promise<string[]> {
  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const recent = formatTranscriptForPrompt(transcript.slice(-6));

  const response = await ai.models.generateContent({
    model: REPORT_MODEL,
    contents: [
      `Based on the recent English lesson excerpt below (student level: ${level}), provide exactly 2 short, natural English reply options the student could say next to respond to the tutor.`,
      `Keep each option concise (1-2 sentences max) and practical to speak out loud.`,
      ``,
      recent || 'Tutor: Hi! How is your day going so far?',
    ].join('\n'),
    config: {
      responseMimeType: 'application/json',
      responseSchema: REPLY_OPTIONS_SCHEMA,
      temperature: 0.5,
    },
  });

  const raw = response.text?.trim();
  if (!raw) return [];
  const parsed = JSON.parse(raw) as { options?: string[] };
  return Array.isArray(parsed.options) ? parsed.options.slice(0, 2) : [];
}
