import { useEffect, useState } from 'react';
import { Mic, MicOff, Radio, Volume2 } from 'lucide-react';
import { computeAnalyserLevel } from '../../audio/pcmUtils';
import type { SessionPhase, SpeakingActor } from '../../types/session';

interface AudioVisualizerProps {
  phase: SessionPhase;
  isMuted: boolean;
  isTutorSpeaking: boolean;
  getAnalysers: () => {
    userAnalyser: AnalyserNode | null;
    tutorAnalyser: AnalyserNode | null;
  };
}

const BAR_COUNT = 20;

export function AudioVisualizer({
  phase,
  isMuted,
  isTutorSpeaking,
  getAnalysers,
}: AudioVisualizerProps) {
  const [bars, setBars] = useState<number[]>(() => Array(BAR_COUNT).fill(0.08));
  const [actor, setActor] = useState<SpeakingActor>('idle');

  useEffect(() => {
    if (phase !== 'active') {
      setBars(Array(BAR_COUNT).fill(0.08));
      setActor('idle');
      return;
    }

    let rafId = 0;
    const userBuffer = new Uint8Array(128);
    const tutorBuffer = new Uint8Array(128);

    const tick = () => {
      const { userAnalyser, tutorAnalyser } = getAnalysers();
      let userLevel = 0;
      let tutorLevel = 0;

      if (userAnalyser && !isMuted) {
        userAnalyser.getByteTimeDomainData(userBuffer);
        userLevel = computeAnalyserLevel(userBuffer);
      }

      if (tutorAnalyser && isTutorSpeaking) {
        tutorAnalyser.getByteTimeDomainData(tutorBuffer);
        tutorLevel = computeAnalyserLevel(tutorBuffer);
      }

      const activeActor: SpeakingActor =
        isTutorSpeaking && tutorLevel >= 0.03
          ? 'tutor'
          : !isMuted && userLevel >= 0.05
            ? 'user'
            : isTutorSpeaking
              ? 'tutor'
              : 'idle';

      setActor(activeActor);

      const energy =
        activeActor === 'tutor'
          ? Math.max(0.18, tutorLevel)
          : activeActor === 'user'
            ? Math.max(0.16, userLevel)
            : 0.08;

      const time = performance.now() / 160;
      const nextBars = Array.from({ length: BAR_COUNT }, (_, idx) => {
        const wave = Math.abs(Math.sin(time + idx * 0.45));
        const centerWeight = 1 - Math.abs(idx - BAR_COUNT / 2) / (BAR_COUNT / 2 + 2);
        return Math.min(1, 0.08 + energy * (0.45 + 0.55 * wave) * centerWeight);
      });

      setBars(nextBars);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [phase, isMuted, isTutorSpeaking, getAnalysers]);

  const statusConfig = (() => {
    if (phase === 'connecting') {
      return {
        label: 'Conectando ao professor (gemini-3.8-live)...',
        badgeClass: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-300',
        barClass: 'bg-indigo-400/60',
        icon: Radio,
      };
    }
    if (phase === 'generating_report' || phase === 'ending') {
      return {
        label: 'Gerando relatório da aula...',
        badgeClass: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
        barClass: 'bg-amber-400/60',
        icon: Radio,
      };
    }
    if (phase !== 'active') {
      return {
        label: 'Pronto para iniciar sua conversa em inglês',
        badgeClass: 'border-slate-700 bg-slate-800/80 text-slate-300',
        barClass: 'bg-slate-700',
        icon: Mic,
      };
    }
    if (actor === 'tutor') {
      return {
        label: 'Professor falando...',
        badgeClass: 'border-indigo-500/50 bg-indigo-500/15 text-indigo-200',
        barClass: 'bg-indigo-400',
        icon: Volume2,
      };
    }
    if (isMuted) {
      return {
        label: 'Microfone mutado',
        badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
        barClass: 'bg-slate-600',
        icon: MicOff,
      };
    }
    if (actor === 'user') {
      return {
        label: 'Ouvindo você falar...',
        badgeClass: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200',
        barClass: 'bg-emerald-400',
        icon: Mic,
      };
    }
    return {
      label: 'Ouvindo • Pode falar em inglês',
      badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
      barClass: 'bg-emerald-400/70',
      icon: Mic,
    };
  })();

  const StatusIcon = statusConfig.icon;

  return (
    <div className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-slate-800/90 bg-gradient-to-b from-slate-900/90 to-slate-950 p-6 shadow-inner">
      <div
        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${statusConfig.badgeClass}`}
      >
        <StatusIcon className="h-3.5 w-3.5" />
        <span>{statusConfig.label}</span>
      </div>

      {/* Audio wave bars */}
      <div
        className="flex h-20 w-full max-w-md items-center justify-center gap-1.5"
        aria-hidden="true"
      >
        {bars.map((height, idx) => (
          <div
            key={idx}
            className={`w-2 rounded-full transition-all duration-75 ${statusConfig.barClass}`}
            style={{
              height: `${Math.round(height * 76)}px`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
