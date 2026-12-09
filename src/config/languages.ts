import type { LanguageCode } from '../types/session';

export interface LanguageDefinition {
  code: LanguageCode;
  name: string;
  nativeName: string;
  flag: string;
  enabled: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageDefinition[] = [
  {
    code: 'en',
    name: 'Inglês',
    nativeName: 'English',
    flag: 'EN',
    enabled: true,
  },
];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';
