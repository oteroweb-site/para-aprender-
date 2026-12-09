import type {
  RoleplayScenarioId,
  SessionConfig,
  StudentLevel,
  TutorFocus,
  VoiceOption,
} from '../types/session';

export interface FocusDefinition {
  id: TutorFocus;
  label: string;
  shortDesc: string;
}

export interface RoleplayDefinition {
  id: RoleplayScenarioId;
  label: string;
  shortDesc: string;
  englishPromptContext: string;
}

export interface LevelDefinition {
  id: StudentLevel;
  label: string;
  shortDesc: string;
  englishGuidance: string;
}

export const TUTOR_FOCUSES: FocusDefinition[] = [
  {
    id: 'free_conversation',
    label: 'Conversação Livre',
    shortDesc: 'Papo natural e fluido sobre temas do dia a dia ou assunto livre.',
  },
  {
    id: 'roleplay',
    label: 'Situações Reais / Roleplay',
    shortDesc: 'Simulações práticas de atendimento, viagens, cotidiano ou entrevista.',
  },
  {
    id: 'grammar_drill',
    label: 'Estrutura e Gramática',
    shortDesc: 'Treino direcionado de tempos verbais, ordem de frases e preposições.',
  },
];

export const ROLEPLAY_SCENARIOS: RoleplayDefinition[] = [
  {
    id: 'daily_life',
    label: 'Cotidiano',
    shortDesc: 'Compras, vizinhos, cafeteria e compromissos diários.',
    englishPromptContext:
      'Everyday life situations such as ordering at a coffee shop, talking to a neighbor, grocery shopping, or scheduling an appointment.',
  },
  {
    id: 'travel',
    label: 'Viagens',
    shortDesc: 'Aeroporto, imigração, check-in em hotel e pedir informações.',
    englishPromptContext:
      'Travel scenarios such as airport check-in, passing through customs/immigration, checking into a hotel, or asking for directions.',
  },
  {
    id: 'customer_service',
    label: 'Atendimento ao Público',
    shortDesc: 'Resolver problemas, trocar produtos ou atender clientes.',
    englishPromptContext:
      'Customer service interactions — either assisting a customer politely or resolving a booking/order issue as a customer.',
  },
  {
    id: 'job_interview',
    label: 'Entrevista de Emprego',
    shortDesc: 'Experiência profissional, pontos fortes e perguntas comportamentais.',
    englishPromptContext:
      'A realistic job interview where the tutor acts as a friendly hiring manager asking about background, strengths, and past experiences.',
  },
];

export const STUDENT_LEVELS: LevelDefinition[] = [
  {
    id: 'A1',
    label: 'A1 — Iniciante',
    shortDesc: 'Frases simples e vocabulário básico do zero.',
    englishGuidance:
      'Beginner (A1): Use very simple everyday words, short sentences, and clear basic structures.',
  },
  {
    id: 'A2',
    label: 'A2 — Básico',
    shortDesc: 'Comunica necessidades simples, mas hesita bastante.',
    englishGuidance:
      'Elementary (A2): Use clear, everyday vocabulary and simple tenses (present, simple past, going to).',
  },
  {
    id: 'A2_B1',
    label: 'A2 → B1 — Transição (Padrão)',
    shortDesc: 'Já conversa, mas erra estrutura de frase e tempos verbais.',
    englishGuidance:
      'Pre-Intermediate transitioning from A2 to B1: The student can hold a conversation and express ideas, but frequently makes mistakes with sentence structure (word order), verb tenses, auxiliaries (do/does/did), and prepositions.',
  },
  {
    id: 'B1',
    label: 'B1 — Intermediário',
    shortDesc: 'Conversa bem sobre rotinas e opiniões, com alguns deslizes.',
    englishGuidance:
      'Intermediate (B1): Use natural conversational English with everyday idioms and varied tenses while keeping explanations concise.',
  },
  {
    id: 'B2',
    label: 'B2 — Intermediário Avançado',
    shortDesc: 'Fluente no dia a dia; busca naturalidade e precisão.',
    englishGuidance:
      'Upper-Intermediate (B2): Speak at a completely natural native pace and focus corrections on natural phrasing, collocations, and subtle grammar nuances.',
  },
  {
    id: 'C1',
    label: 'C1 — Avançado',
    shortDesc: 'Polimento de fluência, expressões idiomáticas e nuances.',
    englishGuidance:
      'Advanced (C1): Engage in nuanced discussions and refine style, idiomatic precision, and natural native expressions.',
  },
];

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: 'Aoede',
    label: 'Aoede',
    accentHint: 'Inglês Americano • Claro e Acolhedor',
    description: 'Voz feminina natural, articulada e amigável para prática diária.',
    genderHint: 'feminine',
  },
  {
    id: 'Zephyr',
    label: 'Zephyr',
    accentHint: 'Inglês Geral • Brilhante e Expressivo',
    description: 'Tom leve e dinâmico, ótimo para roleplays e ritmo conversacional.',
    genderHint: 'feminine',
  },
  {
    id: 'Kore',
    label: 'Kore',
    accentHint: 'Inglês Neutro • Firme e Didático',
    description: 'Dicção bem definida, excelente para treino de gramática e escuta.',
    genderHint: 'feminine',
  },
  {
    id: 'Puck',
    label: 'Puck',
    accentHint: 'Inglês Conversacional • Descontraído',
    description: 'Voz masculina ágil e natural, ideal para bate-papo informal.',
    genderHint: 'masculine',
  },
  {
    id: 'Charon',
    label: 'Charon',
    accentHint: 'Inglês Calmo • Profundo e Pausado',
    description: 'Voz masculina grave e tranquila, ótima para entrevistas e confiança.',
    genderHint: 'masculine',
  },
  {
    id: 'Fenrir',
    label: 'Fenrir',
    accentHint: 'Inglês Energético • Direto e Expressivo',
    description: 'Voz masculina marcante com boa variação de entonação.',
    genderHint: 'masculine',
  },
];

export const DEFAULT_SESSION_CONFIG: SessionConfig = {
  language: 'en',
  focus: 'free_conversation',
  roleplayScenario: 'daily_life',
  customTopic: '',
  level: 'A2_B1',
  voiceName: 'Aoede',
};
