import { useEffect, useRef } from 'react';
import { Ear } from 'lucide-react';
import type { TranscriptEntry } from '../../types/session';

interface LiveTranscriptDrawerProps {
  entries: TranscriptEntry[];
  isVisible: boolean;
}

export function LiveTranscriptDrawer({
  entries,
  isVisible,
}: LiveTranscriptDrawerProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isVisible) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [entries, isVisible]);

  if (!isVisible) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-4 text-xs text-slate-500">
        <Ear className="h-4 w-4 text-slate-500" />
        <span>
          Transcrição em tempo real oculta para você treinar o ouvido. Clique em{' '}
          <strong className="text-slate-300">Mostrar transcrição</strong> quando precisar conferir.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
          Transcrição em Tempo Real
        </h3>
        <span className="text-[11px] text-slate-500">
          {entries.length} turno(s)
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">
          As falas aparecerão aqui conforme a conversa acontecer...
        </p>
      ) : (
        <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
          {entries.map((entry) => {
            const isUser = entry.speaker === 'user';
            return (
              <div
                key={entry.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-emerald-500/15 text-emerald-100 border border-emerald-500/25'
                      : 'bg-slate-800/90 text-slate-100 border border-slate-700/70'
                  }`}
                >
                  <div className="mb-0.5 text-[10px] font-semibold tracking-wider uppercase opacity-70">
                    {isUser ? 'Você' : 'Professor'}
                  </div>
                  <p>{entry.text}</p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
