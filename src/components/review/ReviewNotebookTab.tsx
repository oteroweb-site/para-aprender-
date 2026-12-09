import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Sparkles,
} from 'lucide-react';
import type { ReviewItem } from '../../types/storage';

interface ReviewNotebookTabProps {
  items: ReviewItem[];
  onToggleMastered: (id: string, mastered: boolean) => Promise<void>;
}

type KindFilter = 'all' | 'correction' | 'vocabulary';
type StatusFilter = 'pending' | 'all' | 'mastered';

export function ReviewNotebookTab({
  items,
  onToggleMastered,
}: ReviewNotebookTabProps) {
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (statusFilter === 'pending' && item.mastered) return false;
      if (statusFilter === 'mastered' && !item.mastered) return false;
      return true;
    });
  }, [items, kindFilter, statusFilter]);

  const pendingCount = items.filter((i) => !i.mastered).length;
  const masteredCount = items.filter((i) => i.mastered).length;

  return (
    <div className="space-y-5">
      {/* Header & stats */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-100">
            <BookOpenCheck className="h-5 w-5 text-indigo-400" />
            Caderno de Revisão
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Revise suas correções de estrutura e vocabulário acumulado antes de iniciar uma nova conversa.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 font-medium text-amber-200">
            {pendingCount} pendente(s)
          </span>
          <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-medium text-emerald-200">
            {masteredCount} dominado(s)
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
          {(
            [
              ['all', 'Tudo'],
              ['correction', 'Correções'],
              ['vocabulary', 'Vocabulário'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKindFilter(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                kindFilter === id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-slate-900/80 p-1">
          {(
            [
              ['pending', 'Para revisar'],
              ['mastered', 'Dominados'],
              ['all', 'Todos'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === id
                  ? 'bg-slate-700 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
          {items.length === 0
            ? 'Seu caderno será preenchido automaticamente ao encerrar sua primeira aula.'
            : 'Nenhum item encontrado com os filtros atuais.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition ${
                item.mastered
                  ? 'border-slate-800/70 bg-slate-900/40 opacity-75'
                  : 'border-slate-800 bg-slate-900/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    item.kind === 'correction'
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-indigo-500/15 text-indigo-300'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {item.kind === 'correction'
                    ? 'Estrutura / Gramática'
                    : 'Vocabulário'}
                </span>

                <button
                  type="button"
                  onClick={() => void onToggleMastered(item.id, !item.mastered)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    item.mastered
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-emerald-500/40 hover:text-emerald-200'
                  }`}
                >
                  {item.mastered ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Dominado
                    </>
                  ) : (
                    <>
                      <Circle className="h-3.5 w-3.5" />
                      Marcar dominado
                    </>
                  )}
                </button>
              </div>

              {item.kind === 'correction' && item.correction && (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="flex-1 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
                      <span className="mr-1.5 text-[10px] font-bold uppercase opacity-75">
                        Você disse:
                      </span>
                      {item.correction.youSaid}
                    </div>
                    <ArrowRight className="hidden h-4 w-4 shrink-0 text-slate-500 sm:block" />
                    <div className="flex-1 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
                      <span className="mr-1.5 text-[10px] font-bold uppercase opacity-75">
                        Natural:
                      </span>
                      {item.correction.naturalEnglish}
                    </div>
                  </div>
                  <p className="text-xs text-slate-400">
                    {item.correction.explanationPt}
                  </p>
                </div>
              )}

              {item.kind === 'vocabulary' && item.vocabulary && (
                <div className="mt-3 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-semibold text-indigo-300">
                      {item.vocabulary.term}
                    </span>
                    <span className="text-xs font-medium text-slate-300">
                      {item.vocabulary.translationPt}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 italic">
                    “{item.vocabulary.example}”
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
