import { describe, expect, it } from 'vitest';
import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  computeAnalyserLevel,
  downsampleFloat32,
  float32ToInt16Pcm,
  int16PcmToFloat32,
} from './pcmUtils';

describe('pcmUtils', () => {
  it('downsamples 48kHz Float32 audio to 16kHz cleanly', () => {
    const input = new Float32Array(480);
    for (let i = 0; i < input.length; i++) {
      input[i] = Math.sin((2 * Math.PI * i) / 48);
    }

    const downsampled = downsampleFloat32(input, 48000, 16000);
    expect(downsampled.length).toBe(160);
    expect(downsampled[0]).toBeCloseTo(0, 4);
  });

  it('returns an independent copy when inputRate equals targetRate', () => {
    const input = new Float32Array([0.1, -0.2, 0.5]);
    const result = downsampleFloat32(input, 16000, 16000);
    expect(result).not.toBe(input);
    expect(Array.from(result)).toEqual(Array.from(input));
  });

  it('converts Float32 <-> Int16 PCM with clamping', () => {
    const input = new Float32Array([-1.5, -1, 0, 1, 1.5]);
    const int16 = float32ToInt16Pcm(input);
    expect(Array.from(int16)).toEqual([-32768, -32768, 0, 32767, 32767]);

    const back = int16PcmToFloat32(int16);
    expect(back[0]).toBeCloseTo(-1, 4);
    expect(back[2]).toBe(0);
    expect(back[3]).toBeCloseTo(1, 4);
  });

  it('round-trips ArrayBuffer to Base64 and back', () => {
    const original = new Int16Array([1200, -3400, 0, 32767, -32768]);
    const base64 = arrayBufferToBase64(original.buffer);
    const decoded = new Int16Array(base64ToArrayBuffer(base64));
    expect(Array.from(decoded)).toEqual(Array.from(original));
  });

  it('computes normalized RMS analyser level between 0 and 1', () => {
    const silent = new Uint8Array(64).fill(128);
    expect(computeAnalyserLevel(silent)).toBe(0);

    const loud = new Uint8Array(64).fill(255);
    expect(computeAnalyserLevel(loud)).toBe(1);
  });
});
