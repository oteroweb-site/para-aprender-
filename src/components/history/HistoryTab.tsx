import { useState } from 'react';
import {
  Award,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Trash2,
} from 'lucide-react';
import { TUTOR_FOCUSES } from '../../config/tutorPresets';
import type { ProgressStats } from '../../hooks/useProgressData';
import type { StoredSession } from '../../types/storage';
import { SessionReportView } from '../report/SessionReportView';
import { formatDuration } from '../session/LiveControls';
import { EvolutionChart } from './EvolutionChart';

interface HistoryTabProps {
  sessions: StoredSession[];
  stats: ProgressStats;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

function formatTotalMinutes(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hours}h ${rem}min`;
}

export function HistoryTab({
  sessions,
  stats,
  onDeleteSession,
}: HistoryTabProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock className="h-4 w-4 text-indigo-400" />
            Tempo Acumulado
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-100">
            {formatTotalMinutes(stats.totalPracticeSeconds)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <History className="h-4 w-4 text-emerald-400" />
            Aulas Realizadas
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-100">
            {stats.sessionCount}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Award className="h-4 w-4 text-sky-400" />
            Média Geral
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-100">
            {stats.averageOverallScore !== null
              ? `${stats.averageOverallScore}/100`
              : '—'}
          </div>
        </div>
      </div>

      {/* Evolution chart */}
      <EvolutionChart sessions={sessions} />

      {/* Session list */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-200">
          Aulas Anteriores
        </h3>

        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
            Você ainda não concluiu nenhuma sessão. Inicie uma conversa na aba{' '}
            <strong className="text-slate-200">Aula ao Vivo</strong>!
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => {
              const isExpanded = expandedId === session.id;
              const focusLabel =
                TUTOR_FOCUSES.find((f) => f.id === session.config.focus)
                  ?.label ?? session.config.focus;

              return (
                <div
                  key={session.id}
                  className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : session.id)
                      }
                      className="flex flex-1 flex-col items-start text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          {focusLabel}
                        </span>
                        <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                          {session.config.level.replace('_', '→')}
                        </span>
                        <span className="text-xs text-slate-400">
                          • {formatDuration(session.durationSeconds)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                        {session.report?.topicSummary ??
                          'Sessão salva sem relatório gerado'}
                      </p>
                      <span className="mt-1 text-[11px] text-slate-500">
                        {new Date(session.createdAt).toLocaleString('pt-BR', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </button>

                    <div className="flex items-center gap-3">
                      {session.report && (
                        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-sm font-bold text-indigo-300">
                          {session.report.scores.overall}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => void onDeleteSession(session.id)}
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/15 hover:text-rose-300"
                        aria-label="Excluir aula"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : session.id)
                        }
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                        aria-label={isExpanded ? 'Recolher' : 'Expandir'}
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-800 bg-slate-950/50 p-4">
                      <SessionReportView session={session} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
