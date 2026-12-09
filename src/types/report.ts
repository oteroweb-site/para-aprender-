export interface GrammarCorrection {
  youSaid: string;
  naturalEnglish: string;
  explanationPt: string;
}

export interface VocabularyItem {
  term: string;
  translationPt: string;
  example: string;
}

export interface SessionScores {
  comprehensionFluency: number;
  grammaticalAccuracy: number;
  overall: number;
}

export interface SessionReport {
  topicSummary: string;
  durationSeconds: number;
  corrections: GrammarCorrection[];
  vocabulary: VocabularyItem[];
  scores: SessionScores;
  nextSessionGoal: string;
}
