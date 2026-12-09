import type { StoredSession } from '../../types/storage';

interface EvolutionChartProps {
  sessions: StoredSession[];
}

export function EvolutionChart({ sessions }: EvolutionChartProps) {
  const scoredChronological = [...sessions]
    .filter((s) => s.report !== null)
    .sort((a, b) => a.createdAt - b.createdAt)
    .slice(-15);

  if (scoredChronological.length < 2) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 text-center text-xs text-slate-400">
        Conclua pelo menos 2 aulas com relatório para visualizar seu gráfico de evolução.
      </div>
    );
  }

  const width = 640;
  const height = 200;
  const padX = 36;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const toPoints = (
    extractor: (s: StoredSession) => number
  ): { x: number; y: number; value: number }[] => {
    return scoredChronological.map((s, idx) => {
      const x =
        padX +
        (idx / Math.max(1, scoredChronological.length - 1)) * innerW;
      const value = extractor(s);
      const y = padY + innerH - (value / 100) * innerH;
      return { x, y, value };
    });
  };

  const fluencyPts = toPoints(
    (s) => s.report?.scores.comprehensionFluency ?? 0
  );
  const grammarPts = toPoints((s) => s.report?.scores.grammaticalAccuracy ?? 0);

  const toPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-200">
          Evolução das Últimas {scoredChronological.length} Aulas
        </h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Fluência
          </span>
          <span className="inline-flex items-center gap-1.5 text-sky-300">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Gramática
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-48 w-full overflow-visible"
        role="img"
        aria-label="Gráfico de evolução da pontuação"
      >
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padY + innerH - (tick / 100) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="rgba(148, 163, 184, 0.14)"
                strokeDasharray="4 4"
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        <path
          d={toPath(fluencyPts)}
          fill="none"
          stroke="#34d399"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={toPath(grammarPts)}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {fluencyPts.map((pt, idx) => (
          <circle
            key={`f_${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={3.5}
            className="fill-emerald-400 stroke-slate-950"
            strokeWidth={1.5}
          />
        ))}
        {grammarPts.map((pt, idx) => (
          <circle
            key={`g_${idx}`}
            cx={pt.x}
            cy={pt.y}
            r={3.5}
            className="fill-sky-400 stroke-slate-950"
            strokeWidth={1.5}
          />
        ))}
      </svg>
    </div>
  );
}
