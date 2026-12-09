import { Gauge, HelpCircle, Languages, Loader2, X } from 'lucide-react';
import type { QuickHelperResult } from '../../types/session';

interface QuickSupportBarProps {
  disabled: boolean;
  isLoading: boolean;
  helperResult: QuickHelperResult | null;
  onSaySlower: () => void;
  onHowCanIReply: () => void;
  onTranslateLast: () => void;
  onDismissHelper: () => void;
}

export function QuickSupportBar({
  disabled,
  isLoading,
  helperResult,
  onSaySlower,
  onHowCanIReply,
  onTranslateLast,
  onDismissHelper,
}: QuickSupportBarProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-slate-400">
          Apoio rápido:
        </span>

        <button
          type="button"
          disabled={disabled}
          onClick={onSaySlower}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-indigo-400" />
          Say that slower
        </button>

        <button
          type="button"
          disabled={disabled || isLoading}
          onClick={onHowCanIReply}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
          ) : (
            <HelpCircle className="h-3.5 w-3.5 text-emerald-400" />
          )}
          How can I reply?
        </button>

        <button
          type="button"
          disabled={disabled || isLoading}
          onClick={onTranslateLast}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-amber-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Languages className="h-3.5 w-3.5 text-amber-400" />
          Translate last message
        </button>
      </div>

      {helperResult && (
        <div className="relative rounded-xl border border-indigo-500/30 bg-slate-900/95 p-4 shadow-lg">
          <button
            type="button"
            onClick={onDismissHelper}
            className="absolute top-3 right-3 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            aria-label="Fechar apoio"
          >
            <X className="h-4 w-4" />
          </button>

          <p className="mb-2 text-xs font-semibold tracking-wide text-indigo-300 uppercase">
            {helperResult.title}
          </p>

          {helperResult.kind === 'reply_options' && helperResult.items && (
            <ul className="space-y-2 pr-6">
              {helperResult.items.map((option, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-sm text-slate-100"
                >
                  <span className="mr-2 font-semibold text-emerald-400">
                    {idx + 1}.
                  </span>
                  {option}
                </li>
              ))}
            </ul>
          )}

          {helperResult.kind === 'translation' && (
            <div className="space-y-1.5 pr-6">
              {helperResult.originalText && (
                <p className="text-xs text-slate-400 italic">
                  “{helperResult.originalText}”
                </p>
              )}
              <p className="text-sm font-medium text-slate-100">
                {helperResult.translation}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
