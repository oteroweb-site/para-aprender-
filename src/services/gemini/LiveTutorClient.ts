import {
  ActivityHandling,
  GoogleGenAI,
  Modality,
  type LiveServerMessage,
  type Session,
} from '@google/genai';
import { buildTutorSystemInstruction } from '../../config/prompts';
import type { SessionConfig, TranscriptEntry } from '../../types/session';

export const LIVE_TUTOR_MODEL = 'gemini-3.8-live';

export interface LiveTutorCallbacks {
  onConnected?: () => void;
  onAudioChunk: (base64Pcm24k: string) => void;
  onInterrupted: () => void;
  onTranscriptChange: (entries: TranscriptEntry[]) => void;
  onTurnComplete?: () => void;
  onError: (error: Error) => void;
  onClose?: (reason?: string) => void;
}

/**
 * Pure Gemini Live API WebSocket client wrapping `@google/genai` (`gemini-3.8-live`).
 * Completely decoupled from Web Audio API and React UI.
 */
export class LiveTutorClient {
  private session: Session | null = null;
  private transcript: TranscriptEntry[] = [];
  private activeUserEntryId: string | null = null;
  private activeTutorEntryId: string | null = null;
  private callbacks: LiveTutorCallbacks | null = null;
  private isClosed = false;

  async connect(
    apiKey: string,
    config: SessionConfig,
    callbacks: LiveTutorCallbacks
  ): Promise<void> {
    if (!apiKey.trim()) {
      throw new Error('Configure sua GEMINI_API_KEY antes de iniciar a sessão.');
    }

    this.callbacks = callbacks;
    this.transcript = [];
    this.activeUserEntryId = null;
    this.activeTutorEntryId = null;
    this.isClosed = false;

    const ai = new GoogleGenAI({
      apiKey: apiKey.trim(),
      httpOptions: { apiVersion: 'v1beta' },
    });

    const systemInstruction = buildTutorSystemInstruction(config);

    this.session = await ai.live.connect({
      model: LIVE_TUTOR_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: config.voiceName || 'Aoede',
            },
          },
        },
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        inputAudioTranscription: {
          languageCodes: ['en'],
        },
        outputAudioTranscription: {
          languageCodes: ['en'],
        },
        realtimeInputConfig: {
          activityHandling: ActivityHandling.START_OF_ACTIVITY_INTERRUPTS,
        },
      },
      callbacks: {
        onopen: () => {
          this.callbacks?.onConnected?.();
        },
        onmessage: (message: LiveServerMessage) => {
          this.handleServerMessage(message);
        },
        onerror: (event: ErrorEvent) => {
          const message =
            event?.message || 'Erro de conexão com a Gemini Live API.';
          this.callbacks?.onError(new Error(message));
        },
        onclose: (event: CloseEvent) => {
          this.isClosed = true;
          this.finalizeActiveEntries();
          this.callbacks?.onClose?.(event?.reason || undefined);
        },
      },
    });
  }

  /**
   * Streams 16kHz mono 16-bit PCM audio chunk (base64) to the live session.
   */
  sendAudioChunk(base64Pcm16k: string): void {
    if (!this.session || this.isClosed || !base64Pcm16k) return;

    this.session.sendRealtimeInput({
      audio: {
        mimeType: 'audio/pcm;rate=16000',
        data: base64Pcm16k,
      },
    });
  }

  /**
   * Signals end of active microphone stream (e.g., when user mutes) so VAD
   * flushes the turn immediately instead of waiting for silence timeout.
   */
  sendAudioStreamEnd(): void {
    if (!this.session || this.isClosed) return;
    this.session.sendRealtimeInput({ audioStreamEnd: true });
  }

  /**
   * Sends a silent contextual instruction to the tutor (e.g., "Say that slower").
   */
  sendContextCommand(instructionText: string): void {
    if (!this.session || this.isClosed) return;

    this.session.sendClientContent({
      turns: [
        {
          role: 'user',
          parts: [{ text: instructionText }],
        },
      ],
      turnComplete: true,
    });
  }

  getTranscript(): TranscriptEntry[] {
    return this.transcript.map((entry) => ({ ...entry }));
  }

  close(): void {
    if (this.isClosed) return;
    this.isClosed = true;
    this.finalizeActiveEntries();
    try {
      this.session?.close();
    } catch {
      // Ignore close errors
    }
    this.session = null;
  }

  private handleServerMessage(message: LiveServerMessage): void {
    const content = message.serverContent;
    if (!content) return;

    if (content.interrupted) {
      this.finalizeEntry(this.activeTutorEntryId);
      this.activeTutorEntryId = null;
      this.callbacks?.onInterrupted();
    }

    // Audio chunks returned by the model (24kHz PCM)
    if (content.modelTurn?.parts) {
      for (const part of content.modelTurn.parts) {
        if (
          part.inlineData?.data &&
          (!part.inlineData.mimeType ||
            part.inlineData.mimeType.startsWith('audio/'))
        ) {
          this.callbacks?.onAudioChunk(part.inlineData.data);
        }
      }
    }

    // User speech transcription
    if (content.inputTranscription?.text) {
      this.appendTranscriptFragment(
        'user',
        content.inputTranscription.text,
        Boolean(content.inputTranscription.finished)
      );
    } else if (content.inputTranscription?.finished && this.activeUserEntryId) {
      this.finalizeEntry(this.activeUserEntryId);
      this.activeUserEntryId = null;
    }

    // Tutor speech transcription
    if (content.outputTranscription?.text) {
      this.appendTranscriptFragment(
        'tutor',
        content.outputTranscription.text,
        Boolean(content.outputTranscription.finished)
      );
    } else if (content.outputTranscription?.finished && this.activeTutorEntryId) {
      this.finalizeEntry(this.activeTutorEntryId);
      this.activeTutorEntryId = null;
    }

    if (content.turnComplete) {
      this.finalizeActiveEntries();
      this.callbacks?.onTurnComplete?.();
    }
  }

  private appendTranscriptFragment(
    speaker: 'user' | 'tutor',
    rawFragment: string,
    isFinished: boolean
  ): void {
    const fragment = rawFragment;
    if (!fragment) return;

    // Switching speakers closes the opposite open turn cleanly
    if (speaker === 'user' && this.activeTutorEntryId) {
      this.finalizeEntry(this.activeTutorEntryId);
      this.activeTutorEntryId = null;
    } else if (speaker === 'tutor' && this.activeUserEntryId) {
      this.finalizeEntry(this.activeUserEntryId);
      this.activeUserEntryId = null;
    }

    const activeId =
      speaker === 'user' ? this.activeUserEntryId : this.activeTutorEntryId;

    if (activeId) {
      const existing = this.transcript.find((entry) => entry.id === activeId);
      if (existing) {
        // Guard against cumulative vs delta transcription fragments
        if (fragment.startsWith(existing.text) && fragment.length >= existing.text.length) {
          existing.text = fragment;
        } else {
          existing.text = `${existing.text}${fragment}`;
        }
        existing.isFinal = isFinished;
        if (isFinished) {
          if (speaker === 'user') this.activeUserEntryId = null;
          else this.activeTutorEntryId = null;
        }
        this.emitTranscript();
        return;
      }
    }

    const newId = `${speaker}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.transcript.push({
      id: newId,
      speaker,
      text: fragment.trimStart(),
      timestamp: Date.now(),
      isFinal: isFinished,
    });

    if (!isFinished) {
      if (speaker === 'user') this.activeUserEntryId = newId;
      else this.activeTutorEntryId = newId;
    }

    this.emitTranscript();
  }

  private finalizeActiveEntries(): void {
    let changed = false;
    if (this.activeUserEntryId) {
      changed = this.finalizeEntry(this.activeUserEntryId) || changed;
      this.activeUserEntryId = null;
    }
    if (this.activeTutorEntryId) {
      changed = this.finalizeEntry(this.activeTutorEntryId) || changed;
      this.activeTutorEntryId = null;
    }
    if (changed) {
      this.emitTranscript();
    }
  }

  private finalizeEntry(id: string | null): boolean {
    if (!id) return false;
    const entry = this.transcript.find((item) => item.id === id);
    if (!entry) return false;
    entry.text = entry.text.trim();
    entry.isFinal = true;
    return true;
  }

  private emitTranscript(): void {
    this.callbacks?.onTranscriptChange(this.getTranscript());
  }
}
