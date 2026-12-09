/**
 * AudioWorkletProcessor that captures microphone Float32 audio at the hardware
 * sample rate, resamples cleanly to 16,000 Hz mono via linear interpolation,
 * converts to 16-bit signed PCM (little-endian), and posts 100ms buffers.
 */
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetSampleRate = 16000;
    this.chunkSizeSamples = 1600; // 100ms at 16kHz
    this.outputBuffer = new Int16Array(this.chunkSizeSamples);
    this.outputIndex = 0;

    // Resampling state preserved across 128-frame render quanta
    this.phase = 0;
    this.lastSample = 0;
    this.hasLastSample = false;
  }

  pushSample(floatSample) {
    const clamped = Math.max(-1, Math.min(1, floatSample));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    this.outputBuffer[this.outputIndex++] = int16;

    if (this.outputIndex >= this.chunkSizeSamples) {
      const completed = this.outputBuffer.slice(0);
      this.port.postMessage(completed.buffer, [completed.buffer]);
      this.outputIndex = 0;
    }
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) {
      return true;
    }

    const channel = input[0];
    if (!channel || channel.length === 0) {
      return true;
    }

    const inputRate = sampleRate;
    if (inputRate === this.targetSampleRate) {
      for (let i = 0; i < channel.length; i++) {
        this.pushSample(channel[i]);
      }
      return true;
    }

    const step = inputRate / this.targetSampleRate;
    if (!this.hasLastSample) {
      this.lastSample = channel[0];
      this.hasLastSample = true;
    }

    let pos = this.phase;
    while (pos < channel.length) {
      const index0 = Math.floor(pos);
      const frac = pos - index0;

      const s0 = index0 < 0 ? this.lastSample : channel[index0];
      const s1 =
        index0 + 1 < channel.length ? channel[index0 + 1] : channel[channel.length - 1];

      const interpolated = s0 + (s1 - s0) * frac;
      this.pushSample(interpolated);
      pos += step;
    }

    this.phase = pos - channel.length;
    this.lastSample = channel[channel.length - 1];
    return true;
  }
}

registerProcessor('pcm-capture-processor', PcmCaptureProcessor);
