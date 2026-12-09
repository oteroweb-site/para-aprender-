import { base64ToArrayBuffer, int16PcmToFloat32 } from './pcmUtils';

const GEMINI_OUTPUT_SAMPLE_RATE = 24000;
const INITIAL_JITTER_BUFFER_SEC = 0.035;

/**
 * Streams 24kHz 16-bit PCM audio chunks from Gemini Live seamlessly using
 * scheduled Web Audio AudioBufferSourceNodes with instant barge-in cancellation.
 */
export class AudioPlaybackService {
  private audioContext: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private isPlaying = false;
  private onStateChange?: (playing: boolean) => void;

  constructor(onStateChange?: (playing: boolean) => void) {
    this.onStateChange = onStateChange;
  }

  async init(): Promise<void> {
    if (!this.audioContext || this.audioContext.state === 'closed') {
      this.audioContext = new AudioContext({
        sampleRate: GEMINI_OUTPUT_SAMPLE_RATE,
      });
      this.gainNode = this.audioContext.createGain();
      this.analyserNode = this.audioContext.createAnalyser();
      this.analyserNode.fftSize = 256;
      this.analyserNode.smoothingTimeConstant = 0.75;

      this.gainNode.connect(this.analyserNode);
      this.analyserNode.connect(this.audioContext.destination);
    }

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  enqueueBase64Pcm(base64Pcm24k: string): void {
    if (!this.audioContext || !this.gainNode || !base64Pcm24k) return;

    if (this.audioContext.state === 'suspended') {
      void this.audioContext.resume();
    }

    const arrayBuffer = base64ToArrayBuffer(base64Pcm24k);
    if (arrayBuffer.byteLength < 2) return;

    const int16View = new Int16Array(arrayBuffer);
    const float32Samples = int16PcmToFloat32(int16View);

    const audioBuffer = this.audioContext.createBuffer(
      1,
      float32Samples.length,
      GEMINI_OUTPUT_SAMPLE_RATE
    );
    audioBuffer.getChannelData(0).set(float32Samples);

    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.gainNode);

    const now = this.audioContext.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + INITIAL_JITTER_BUFFER_SEC;
    }

    const scheduledTime = this.nextStartTime;
    this.nextStartTime += audioBuffer.duration;

    this.activeSources.add(source);
    this.updatePlayingState(true);

    source.onended = () => {
      this.activeSources.delete(source);
      source.disconnect();
      if (this.activeSources.size === 0) {
        this.updatePlayingState(false);
      }
    };

    source.start(scheduledTime);
  }

  /**
   * Immediately halts all queued/playing tutor audio on user interruption (barge-in).
   */
  interrupt(): void {
    for (const source of this.activeSources) {
      try {
        source.onended = null;
        source.stop();
        source.disconnect();
      } catch {
        // Ignore already-stopped source nodes
      }
    }
    this.activeSources.clear();
    this.nextStartTime = 0;
    this.updatePlayingState(false);
  }

  getAnalyserNode(): AnalyserNode | null {
    return this.analyserNode;
  }

  async dispose(): Promise<void> {
    this.interrupt();

    if (this.analyserNode) {
      this.analyserNode.disconnect();
      this.analyserNode = null;
    }
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    if (this.audioContext) {
      if (this.audioContext.state !== 'closed') {
        await this.audioContext.close().catch(() => undefined);
      }
      this.audioContext = null;
    }
  }

  private updatePlayingState(playing: boolean): void {
    if (this.isPlaying !== playing) {
      this.isPlaying = playing;
      this.onStateChange?.(playing);
    }
  }
}
