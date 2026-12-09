import { Captions, CaptionsOff, Loader2, Mic, MicOff, PhoneOff, Play } from 'lucide-react';
import type { SessionPhase } from '../../types/session';

interface LiveControlsProps {
  phase: SessionPhase;
  isMuted: boolean;
  isTranscriptVisible: boolean;
  elapsedSeconds: number;
  hasApiKey: boolean;
  onStart: () => void;
  onEnd: () => void;
  onToggleMute: () => void;
  onToggleTranscript: () => void;
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function LiveControls({
  phase,
  isMuted,
  isTranscriptVisible,
  elapsedSeconds,
  hasApiKey,
  onStart,
  onEnd,
  onToggleMute,
  onToggleTranscript,
}: LiveControlsProps) {
  const isActive = phase === 'active';
  const isBusy =
    phase === 'connecting' ||
    phase === 'ending' ||
    phase === 'generating_report';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="flex items-center gap-3">
        {phase === 'idle' || phase === 'completed' || phase === 'error' ? (
          <button
            type="button"
            disabled={!hasApiKey}
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 disabled:shadow-none"
          >
            <Play className="h-4 w-4 fill-current" />
            Iniciar Conversa
          </button>
        ) : (
          <button
            type="button"
            disabled={phase === 'ending' || phase === 'generating_report'}
            onClick={onEnd}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PhoneOff className="h-4 w-4" />
            )}
            {phase === 'generating_report'
              ? 'Gerando relatório...'
              : phase === 'connecting'
                ? 'Cancelar'
                : 'Encerrar Sessão'}
          </button>
        )}

        {(isActive || phase === 'connecting') && (
          <span className="rounded-lg border border-slate-700/80 bg-slate-950 px-3 py-1.5 font-mono text-sm text-slate-200">
            {formatDuration(elapsedSeconds)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!isActive}
          onClick={onToggleMute}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
            isMuted
              ? 'border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
              : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800'
          } disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {isMuted ? (
            <>
              <MicOff className="h-4 w-4" />
              Sem áudio
            </>
          ) : (
            <>
              <Mic className="h-4 w-4 text-emerald-400" />
              Microfone ativo
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTranscript}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
            isTranscriptVisible
              ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200'
              : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-800'
          }`}
        >
          {isTranscriptVisible ? (
            <>
              <Captions className="h-4 w-4" />
              Ocultar transcrição
            </>
          ) : (
            <>
              <CaptionsOff className="h-4 w-4 text-slate-400" />
              Mostrar transcrição
            </>
          )}
        </button>
      </div>
    </div>
  );
}
