import { arrayBufferToBase64 } from './pcmUtils';

export interface AudioCaptureCallbacks {
  onPcmChunk: (base64Pcm16k: string) => void;
  onError?: (error: Error) => void;
}

/**
 * Captures microphone audio via AudioWorklet and emits 16kHz 16-bit PCM chunks.
 * Exposes an AnalyserNode for reactive UI visualization without coupling to React.
 */
export class AudioCaptureService {
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private silentGainNode: GainNode | null = null;
  private muted = false;
  private started = false;

  async start(callbacks: AudioCaptureCallbacks): Promise<void> {
    if (this.started) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        'Seu navegador não suporta captura de microfone (MediaDevices API).'
      );
    }

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      this.audioContext = new AudioContext({ sampleRate: 16000 });
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      await this.audioContext.audioWorklet.addModule(
        '/worklets/pcm-capture-processor.js'
      );

      this.sourceNode = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyserNode = this.audioContext.createAnalyser();
      this.analyserNode.fftSize = 256;
      this.analyserNode.smoothingTimeConstant = 0.75;

      this.workletNode = new AudioWorkletNode(
        this.audioContext,
        'pcm-capture-processor'
      );

      this.workletNode.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
        if (this.muted || !this.started) return;
        const base64 = arrayBufferToBase64(event.data);
        callbacks.onPcmChunk(base64);
      };

      // Keep the Web Audio graph clocked without playing mic audio back to speakers
      this.silentGainNode = this.audioContext.createGain();
      this.silentGainNode.gain.value = 0;

      this.sourceNode.connect(this.analyserNode);
      this.analyserNode.connect(this.workletNode);
      this.workletNode.connect(this.silentGainNode);
      this.silentGainNode.connect(this.audioContext.destination);

      this.started = true;
    } catch (err) {
      await this.dispose();
      const error =
        err instanceof Error
          ? err
          : new Error('Falha ao inicializar captura do microfone.');
      callbacks.onError?.(error);
      throw error;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  getAnalyserNode(): AnalyserNode | null {
    return this.analyserNode;
  }

  async dispose(): Promise<void> {
    this.started = false;

    if (this.workletNode) {
      this.workletNode.port.onmessage = null;
      this.workletNode.disconnect();
      this.workletNode = null;
    }

    if (this.analyserNode) {
      this.analyserNode.disconnect();
      this.analyserNode = null;
    }

    if (this.silentGainNode) {
      this.silentGainNode.disconnect();
      this.silentGainNode = null;
    }

    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }

    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        track.stop();
      }
      this.mediaStream = null;
    }

    if (this.audioContext) {
      if (this.audioContext.state !== 'closed') {
        await this.audioContext.close().catch(() => undefined);
      }
      this.audioContext = null;
    }
  }
}
