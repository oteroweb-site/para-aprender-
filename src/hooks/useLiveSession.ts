import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioCaptureService } from '../audio/AudioCaptureService';
import { AudioPlaybackService } from '../audio/AudioPlaybackService';
import { LiveTutorClient } from '../services/gemini/LiveTutorClient';
import {
  generateSessionReport,
  suggestQuickReplies,
  translateLastTutorMessage,
} from '../services/gemini/ReportGeneratorService';
import type {
  QuickHelperResult,
  SessionConfig,
  SessionPhase,
  TranscriptEntry,
} from '../types/session';
import type { StoredSession } from '../types/storage';

interface UseLiveSessionOptions {
  initialTranscriptVisible: boolean;
  onSessionPersisted: (session: StoredSession) => Promise<void>;
}

export function useLiveSession({
  initialTranscriptVisible,
  onSessionPersisted,
}: UseLiveSessionOptions) {
  const [phase, setPhase] = useState<SessionPhase>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [isTranscriptVisible, setIsTranscriptVisible] = useState(
    initialTranscriptVisible
  );
  const [isTutorSpeaking, setIsTutorSpeaking] = useState(false);
  const [quickHelper, setQuickHelper] = useState<QuickHelperResult | null>(null);
  const [isQuickHelperLoading, setIsQuickHelperLoading] = useState(false);
  const [completedSession, setCompletedSession] = useState<StoredSession | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const captureRef = useRef<AudioCaptureService | null>(null);
  const playbackRef = useRef<AudioPlaybackService | null>(null);
  const liveClientRef = useRef<LiveTutorClient | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const activeConfigRef = useRef<SessionConfig | null>(null);

  useEffect(() => {
    setIsTranscriptVisible(initialTranscriptVisible);
  }, [initialTranscriptVisible]);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const teardownMediaAndSocket = useCallback(async () => {
    stopTimer();
    liveClientRef.current?.close();
    liveClientRef.current = null;

    await Promise.all([
      captureRef.current?.dispose() ?? Promise.resolve(),
      playbackRef.current?.dispose() ?? Promise.resolve(),
    ]);
    captureRef.current = null;
    playbackRef.current = null;
    setIsTutorSpeaking(false);
  }, [stopTimer]);

  useEffect(() => {
    return () => {
      void teardownMediaAndSocket();
    };
  }, [teardownMediaAndSocket]);

  const startSession = useCallback(
    async (apiKey: string, config: SessionConfig) => {
      if (!apiKey.trim()) {
        setErrorMessage(
          'Configure sua GEMINI_API_KEY nas Configurações antes de iniciar.'
        );
        setPhase('error');
        return;
      }

      setErrorMessage(null);
      setCompletedSession(null);
      setQuickHelper(null);
      setTranscript([]);
      setElapsedSeconds(0);
      setIsMuted(false);
      setPhase('connecting');
      activeConfigRef.current = config;

      const playback = new AudioPlaybackService((playing) => {
        setIsTutorSpeaking(playing);
      });
      const capture = new AudioCaptureService();
      const client = new LiveTutorClient();

      playbackRef.current = playback;
      captureRef.current = capture;
      liveClientRef.current = client;

      try {
        await playback.init();

        await client.connect(apiKey, config, {
          onAudioChunk: (base64Pcm24k) => {
            playback.enqueueBase64Pcm(base64Pcm24k);
          },
          onInterrupted: () => {
            playback.interrupt();
          },
          onTranscriptChange: (entries) => {
            setTranscript(entries);
          },
          onError: (err) => {
            setErrorMessage(err.message);
            setPhase('error');
            void teardownMediaAndSocket();
          },
          onClose: () => {
            // Only treat unexpected closure during active session as notice
          },
        });

        await capture.start({
          onPcmChunk: (base64Pcm16k) => {
            client.sendAudioChunk(base64Pcm16k);
          },
          onError: (err) => {
            setErrorMessage(err.message);
          },
        });

        startedAtRef.current = Date.now();
        timerRef.current = window.setInterval(() => {
          setElapsedSeconds(
            Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000))
          );
        }, 1000);

        setPhase('active');
      } catch (err) {
        await teardownMediaAndSocket();
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Não foi possível iniciar a sessão de áudio.'
        );
        setPhase('error');
      }
    },
    [teardownMediaAndSocket]
  );

  const endSession = useCallback(
    async (apiKey: string) => {
      if (phase !== 'active' && phase !== 'connecting') return;

      setPhase('ending');
      const finalTranscript = liveClientRef.current?.getTranscript() ?? transcript;
      const finalDuration =
        startedAtRef.current > 0
          ? Math.max(1, Math.floor((Date.now() - startedAtRef.current) / 1000))
          : elapsedSeconds;
      const sessionConfig = activeConfigRef.current;

      await teardownMediaAndSocket();

      const hasDialogue = finalTranscript.some((t) => t.text.trim().length > 0);
      if (!hasDialogue || !sessionConfig) {
        setPhase('idle');
        return;
      }

      setPhase('generating_report');
      try {
        const report = await generateSessionReport(
          apiKey,
          finalTranscript,
          sessionConfig,
          finalDuration
        );

        const stored: StoredSession = {
          id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          createdAt: Date.now(),
          durationSeconds: finalDuration,
          config: sessionConfig,
          transcript: finalTranscript,
          report,
        };

        await onSessionPersisted(stored);
        setCompletedSession(stored);
        setPhase('completed');
      } catch (err) {
        // Still save the raw session even if report generation failed
        const fallbackStored: StoredSession = {
          id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          createdAt: Date.now(),
          durationSeconds: finalDuration,
          config: sessionConfig,
          transcript: finalTranscript,
          report: null,
        };
        await onSessionPersisted(fallbackStored).catch(() => undefined);
        setCompletedSession(fallbackStored);
        setErrorMessage(
          err instanceof Error
            ? `A aula foi salva, mas o relatório falhou: ${err.message}`
            : 'A aula foi salva, mas houve erro ao gerar o relatório.'
        );
        setPhase('completed');
      }
    },
    [
      elapsedSeconds,
      onSessionPersisted,
      phase,
      teardownMediaAndSocket,
      transcript,
    ]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      captureRef.current?.setMuted(next);
      if (next) {
        liveClientRef.current?.sendAudioStreamEnd();
      }
      return next;
    });
  }, []);

  const toggleTranscriptVisible = useCallback(() => {
    setIsTranscriptVisible((prev) => !prev);
  }, []);

  const triggerSayThatSlower = useCallback(() => {
    liveClientRef.current?.sendContextCommand(
      '[Silent student request: Say that slower] Please repeat your last response more slowly and clearly, keeping natural English.'
    );
  }, []);

  const triggerHowCanIReply = useCallback(
    async (apiKey: string, config: SessionConfig) => {
      if (!apiKey.trim()) return;
      try {
        setIsQuickHelperLoading(true);
        const currentTranscript =
          liveClientRef.current?.getTranscript() ?? transcript;
        const options = await suggestQuickReplies(
          apiKey,
          currentTranscript,
          config.level
        );
        setQuickHelper({
          kind: 'reply_options',
          title: 'Sugestões de resposta',
          items: options,
          createdAt: Date.now(),
        });
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Erro ao gerar sugestões.'
        );
      } finally {
        setIsQuickHelperLoading(false);
      }
    },
    [transcript]
  );

  const triggerTranslateLastMessage = useCallback(
    async (apiKey: string) => {
      const currentTranscript =
        liveClientRef.current?.getTranscript() ?? transcript;
      const lastTutorEntry = [...currentTranscript]
        .reverse()
        .find((entry) => entry.speaker === 'tutor' && entry.text.trim().length > 0);

      if (!lastTutorEntry) {
        setQuickHelper({
          kind: 'translation',
          title: 'Tradução da última fala',
          translation: 'Ainda não há nenhuma fala transcrita do professor.',
          createdAt: Date.now(),
        });
        return;
      }

      try {
        setIsQuickHelperLoading(true);
        const translation = await translateLastTutorMessage(
          apiKey,
          lastTutorEntry.text
        );
        setQuickHelper({
          kind: 'translation',
          title: 'Tradução da última fala do professor',
          originalText: lastTutorEntry.text,
          translation,
          createdAt: Date.now(),
        });
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Erro ao traduzir mensagem.'
        );
      } finally {
        setIsQuickHelperLoading(false);
      }
    },
    [transcript]
  );

  const dismissQuickHelper = useCallback(() => {
    setQuickHelper(null);
  }, []);

  const resetToIdle = useCallback(() => {
    setPhase('idle');
    setCompletedSession(null);
    setErrorMessage(null);
    setQuickHelper(null);
  }, []);

  const getAnalysers = useCallback(() => {
    return {
      userAnalyser: captureRef.current?.getAnalyserNode() ?? null,
      tutorAnalyser: playbackRef.current?.getAnalyserNode() ?? null,
    };
  }, []);

  return {
    phase,
    isMuted,
    elapsedSeconds,
    transcript,
    isTranscriptVisible,
    isTutorSpeaking,
    quickHelper,
    isQuickHelperLoading,
    completedSession,
    errorMessage,
    startSession,
    endSession,
    toggleMute,
    toggleTranscriptVisible,
    triggerSayThatSlower,
    triggerHowCanIReply,
    triggerTranslateLastMessage,
    dismissQuickHelper,
    resetToIdle,
    getAnalysers,
  };
}
