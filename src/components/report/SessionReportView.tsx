import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  Target,
} from 'lucide-react';
import type { StoredSession } from '../../types/storage';
import { formatDuration } from '../session/LiveControls';

interface SessionReportViewProps {
  session: StoredSession;
  onStartNewSession?: () => void;
}

function ScoreCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <span className={`text-lg font-bold ${accent}`}>{value}/100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-all ${
            accent.includes('indigo')
              ? 'bg-indigo-500'
              : accent.includes('emerald')
                ? 'bg-emerald-500'
                : 'bg-sky-500'
          }`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

export function SessionReportView({
  session,
  onStartNewSession,
}: SessionReportViewProps) {
  const [showTranscript, setShowTranscript] = useState(false);
  const { report } = session;

  return (
    <div className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <Award className="h-3.5 w-3.5" />
            Relatório da Sessão
          </div>
          <h2 className="text-xl font-bold text-slate-100">
            Resumo e Feedback Personalizado
          </h2>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Duração: {formatDuration(session.durationSeconds)}
            </span>
            <span>•</span>
            <span>
              {new Date(session.createdAt).toLocaleString('pt-BR', {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </span>
          </div>
        </div>

        {onStartNewSession && (
          <button
            type="button"
            onClick={onStartNewSession}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            <Sparkles className="h-4 w-4" />
            Nova Aula
          </button>
        )}
      </div>

      {!report ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          O relatório automático não pôde ser gerado para esta aula, mas a transcrição foi preservada abaixo.
        </div>
      ) : (
        <>
          {/* Scores */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <ScoreCard
              label="Pontuação Geral"
              value={report.scores.overall}
              accent="text-indigo-400"
            />
            <ScoreCard
              label="Compreensão e Fluência"
              value={report.scores.comprehensionFluency}
              accent="text-emerald-400"
            />
            <ScoreCard
              label="Precisão Gramatical"
              value={report.scores.grammaticalAccuracy}
              accent="text-sky-400"
            />
          </div>

          {/* Topic summary & Next goal */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
                <FileText className="h-3.5 w-3.5 text-indigo-400" />
                Tema Conversado
              </h3>
              <p className="text-sm leading-relaxed text-slate-200">
                {report.topicSummary}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-emerald-300 uppercase">
                <Target className="h-3.5 w-3.5" />
                Meta Prática para a Próxima Aula
              </h3>
              <p className="text-sm leading-relaxed text-emerald-100">
                {report.nextSessionGoal}
              </p>
            </div>
          </div>

          {/* Grammar & structure corrections */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Correções de Estrutura e Gramática ({report.corrections.length})
            </h3>

            {report.corrections.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-xs text-slate-400">
                Nenhum erro estrutural relevante detectado nesta sessão. Excelente!
              </p>
            ) : (
              <div className="space-y-2.5">
                {report.corrections.map((item, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                      <div className="flex-1 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                        <span className="mr-1.5 text-[10px] font-bold uppercase opacity-75">
                          You said:
                        </span>
                        {item.youSaid}
                      </div>
                      <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-500 sm:block" />
                      <div className="flex-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                        <span className="mr-1.5 text-[10px] font-bold uppercase opacity-75">
                          Natural English:
                        </span>
                        {item.naturalEnglish}
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-400">
                      {item.explanationPt}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Useful Vocabulary */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
              <BookMarked className="h-4 w-4 text-indigo-400" />
              Vocabulário e Expressões Úteis ({report.vocabulary.length})
            </h3>

            {report.vocabulary.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 text-xs text-slate-400">
                Nenhum termo adicional registrado para esta sessão.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {report.vocabulary.map((vocab, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-indigo-300">
                        {vocab.term}
                      </span>
                      <span className="text-xs text-slate-400">
                        {vocab.translationPt}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300 italic">
                      “{vocab.example}”
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Expandable raw transcript */}
      <div className="border-t border-slate-800 pt-4">
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="text-xs font-medium text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline"
        >
          {showTranscript
            ? 'Ocultar transcrição completa'
            : `Ver transcrição completa (${session.transcript.length} turnos)`}
        </button>

        {showTranscript && (
          <div className="mt-3 max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
            {session.transcript.map((entry) => (
              <div key={entry.id} className="text-xs leading-relaxed">
                <span
                  className={`mr-2 font-semibold ${
                    entry.speaker === 'user'
                      ? 'text-emerald-400'
                      : 'text-indigo-400'
                  }`}
                >
                  {entry.speaker === 'user' ? 'Você:' : 'Professor:'}
                </span>
                <span className="text-slate-300">{entry.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
