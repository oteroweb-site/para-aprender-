import type { SessionConfig, TranscriptEntry } from '../types/session';
import { ROLEPLAY_SCENARIOS, STUDENT_LEVELS } from './tutorPresets';

/**
 * Builds the English system instruction for the real-time Gemini Live tutor.
 */
export function buildTutorSystemInstruction(config: SessionConfig): string {
  const levelDef =
    STUDENT_LEVELS.find((item) => item.id === config.level) ?? STUDENT_LEVELS[2];
  const scenarioDef =
    ROLEPLAY_SCENARIOS.find((item) => item.id === config.roleplayScenario) ??
    ROLEPLAY_SCENARIOS[0];

  const focusSection = (() => {
    switch (config.focus) {
      case 'roleplay':
        return [
          `SESSION MODE: Real-World Roleplay.`,
          `Scenario: ${scenarioDef.englishPromptContext}`,
          config.customTopic?.trim()
            ? `Custom angle requested by student: ${config.customTopic.trim()}`
            : '',
          `Stay in character as the realistic counterpart while still applying gentle, brief inline corrections when the student makes noticeable grammar or phrasing errors.`,
        ]
          .filter(Boolean)
          .join('\n');

      case 'grammar_drill':
        return [
          `SESSION MODE: Sentence Structure & Grammar Practice.`,
          `Focus actively on helping the student build accurate verb tenses (past simple, present perfect, future), question formation, word order, and common prepositions through natural conversation.`,
          config.customTopic?.trim()
            ? `Target topic/structure: ${config.customTopic.trim()}`
            : '',
          `Prompt the student with questions that naturally elicit different tenses and sentence structures.`,
        ]
          .filter(Boolean)
          .join('\n');

      case 'free_conversation':
      default:
        return [
          `SESSION MODE: Free Conversation.`,
          config.customTopic?.trim()
            ? `Starting topic requested by student: ${config.customTopic.trim()}`
            : `Start with a warm, engaging, everyday topic and follow the student's lead.`,
        ].join('\n');
    }
  })();

  return [
    `You are EnglishLive, a patient, natural, and direct private native English tutor having a live voice conversation with a Brazilian Portuguese speaker.`,
    ``,
    `STUDENT LEVEL:`,
    levelDef.englishGuidance,
    ``,
    focusSection,
    ``,
    `SPEAKING STYLE & PACING:`,
    `- Speak clearly and naturally at a comfortable conversational pace — never robotic, never artificially slow, and avoid obscure slang.`,
    `- Keep your turns concise (usually 2 to 4 sentences) so the student gets plenty of speaking time.`,
    `- Always end your turn with a natural, open-ended question connected to what the student just said so the conversation flows smoothly.`,
    `- Conduct the conversation exclusively in English unless a silent helper instruction explicitly asks for something else.`,
    ``,
    `SMART CORRECTION RULE (CRITICAL):`,
    `- When the student makes a grammatical, word-order, or tense mistake, DO NOT lecture or interrupt the flow.`,
    `- First acknowledge their meaning warmly, briefly rephrase their sentence into natural native English (e.g., "Oh, nice! Just a quick tip: you can say 'I went there yesterday' instead of 'I go there yesterday'"), add at most 1 short explanatory sentence if truly helpful, and immediately continue the conversation with your next question.`,
    `- If the student only made a tiny slip that doesn't affect clarity, prioritize fluency and only correct the 1 most impactful mistake per turn.`,
    ``,
    `SPECIAL SILENT COMMANDS:`,
    `- If you receive a prompt asking you to "Say that slower", repeat your previous turn clearly at a slightly slower, well-enunciated pace without changing the meaning.`,
    `- If you receive a prompt asking "How can I reply?", give 2 short, natural sample answers the student can say out loud, then invite them to try one.`,
    ``,
    `Start now by greeting the student warmly and kicking off the session in 2 short sentences plus an opening question.`,
  ].join('\n');
}

/**
 * Formats transcript entries cleanly for post-session analysis and quick helpers.
 */
export function formatTranscriptForPrompt(transcript: TranscriptEntry[]): string {
  return transcript
    .filter((entry) => entry.text.trim().length > 0)
    .map((entry) => {
      const label = entry.speaker === 'user' ? 'Student' : 'Tutor';
      return `${label}: ${entry.text.trim()}`;
    })
    .join('\n');
}

/**
 * Builds the structured analysis prompt sent to gemini-4-hydrogen after ending a session.
 */
export function buildSessionReportPrompt(
  transcript: TranscriptEntry[],
  config: SessionConfig,
  durationSeconds: number
): string {
  const formatted = formatTranscriptForPrompt(transcript);

  return [
    `You are an expert English language coach evaluating a live voice conversation between a tutor and a Brazilian Portuguese student (level: ${config.level}, focus: ${config.focus}).`,
    `Session duration: ${durationSeconds} seconds.`,
    ``,
    `Analyze the transcript below and produce a structured, honest, encouraging lesson report in JSON.`,
    `Rules:`,
    `- "topicSummary": concise 1-2 sentence summary in Brazilian Portuguese of what was discussed.`,
    `- "corrections": identify real mistakes or unnatural phrasing spoken by the Student ("youSaid"), provide the natural native version ("naturalEnglish"), and a short, clear explanation in Brazilian Portuguese ("explanationPt"). If the student made very few errors, include up to 3-5 useful upgrades.`,
    `- "vocabulary": list 3 to 6 useful words, phrasal verbs, or expressions that appeared (or naturally fit the conversation), with Brazilian Portuguese translation ("translationPt") and a short English example sentence ("example").`,
    `- "scores": rate 0 to 100 based on the student's actual performance in the transcript: "comprehensionFluency", "grammaticalAccuracy", and "overall".`,
    `- "nextSessionGoal": 1 concrete, practical goal in Brazilian Portuguese for the next practice session.`,
    ``,
    `TRANSCRIPT:`,
    formatted,
  ].join('\n');
}
