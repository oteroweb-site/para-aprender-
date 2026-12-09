import { BookOpen, MessageSquare, Sparkles, Theater, Volume2 } from 'lucide-react';
import {
  ROLEPLAY_SCENARIOS,
  STUDENT_LEVELS,
  TUTOR_FOCUSES,
  VOICE_OPTIONS,
} from '../../config/tutorPresets';
import type { SessionConfig, TutorFocus } from '../../types/session';

interface PreSessionSetupProps {
  config: SessionConfig;
  disabled?: boolean;
  onChange: (next: SessionConfig) => void;
}

const FOCUS_ICONS: Record<TutorFocus, typeof MessageSquare> = {
  free_conversation: MessageSquare,
  roleplay: Theater,
  grammar_drill: BookOpen,
};

export function PreSessionSetup({
  config,
  disabled = false,
  onChange,
}: PreSessionSetupProps) {
  return (
    <div className="space-y-5 rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-400" />
          <h2 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            Configuração Rápida da Aula
          </h2>
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
          Inglês (EN)
        </span>
      </div>

      {/* Focus mode */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-slate-400">
          Foco da sessão
        </label>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {TUTOR_FOCUSES.map((focus) => {
            const Icon = FOCUS_ICONS[focus.id];
            const selected = config.focus === focus.id;
            return (
              <button
                key={focus.id}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ ...config, focus: focus.id })}
                className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition ${
                  selected
                    ? 'border-indigo-500 bg-indigo-500/15 text-slate-100 shadow-sm shadow-indigo-500/10'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={`h-4 w-4 ${
                      selected ? 'text-indigo-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="text-sm font-semibold">{focus.label}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-400">
                  {focus.shortDesc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Roleplay scenarios */}
      {config.focus === 'roleplay' && (
        <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
          <label className="block text-xs font-medium text-slate-400">
            Cenário do Roleplay
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ROLEPLAY_SCENARIOS.map((scenario) => {
              const selected = config.roleplayScenario === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onChange({ ...config, roleplayScenario: scenario.id })
                  }
                  className={`rounded-lg border px-3 py-2 text-left transition ${
                    selected
                      ? 'border-indigo-500/80 bg-indigo-500/15 text-slate-100'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <div className="text-xs font-semibold">{scenario.label}</div>
                  <div className="text-[11px] text-slate-400">
                    {scenario.shortDesc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Voice, Level, Optional Topic */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="tutor-voice"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-400"
          >
            <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
            Voz do professor (gemini-3.8-live)
          </label>
          <select
            id="tutor-voice"
            disabled={disabled}
            value={config.voiceName}
            onChange={(e) => onChange({ ...config, voiceName: e.target.value })}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
          >
            {VOICE_OPTIONS.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {voice.label} — {voice.accentHint}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500">
            {
              VOICE_OPTIONS.find((v) => v.id === config.voiceName)?.description
            }
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="student-level"
            className="block text-xs font-medium text-slate-400"
          >
            Seu nível atual
          </label>
          <select
            id="student-level"
            disabled={disabled}
            value={config.level}
            onChange={(e) =>
              onChange({
                ...config,
                level: e.target.value as SessionConfig['level'],
              })
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
          >
            {STUDENT_LEVELS.map((lvl) => (
              <option key={lvl.id} value={lvl.id}>
                {lvl.label}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500">
            {STUDENT_LEVELS.find((l) => l.id === config.level)?.shortDesc}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="custom-topic"
          className="block text-xs font-medium text-slate-400"
        >
          Assunto ou detalhe específico (opcional)
        </label>
        <input
          id="custom-topic"
          type="text"
          disabled={disabled}
          value={config.customTopic ?? ''}
          onChange={(e) => onChange({ ...config, customTopic: e.target.value })}
          placeholder="Ex.: falar sobre rotina de trabalho, pedir reembolso, past simple..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
        />
      </div>
    </div>
  );
}
