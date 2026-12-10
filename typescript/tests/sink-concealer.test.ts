// The sink concealer: what the worker writes into the jitter ring in
// place of a frame the reassembler gave up on. WebCodecs has no Opus
// concealment call, so the fill is made in PCM from the neighbouring
// decoded frames ("mirror"), or is silence.

import { describe, expect, it } from 'vitest';
import { SinkConcealer, CONCEAL_FADE_FRAMES } from '../src/audio/sink-concealer.js';

const N = 240; // 5 ms at 48 kHz

/** Collects what the concealer writes, as copies. */
function rig(mode: 'mirror' | 'silence' = 'mirror') {
  const written: Float32Array[] = [];
  const c = new SinkConcealer(mode, (pcm) => written.push(pcm.slice()));
  return { c, written };
}

/** An interleaved frame of a sine per channel; channel ch has its own
 * frequency so cross-channel leakage would show. */
function sine(startSample: number, channels: number, freqs: number[], amp = 0.5): Float32Array {
  const f = new Float32Array(N * channels);
  for (let i = 0; i < N; i++) {
    for (let ch = 0; ch < channels; ch++) {
      f[i * channels + ch] = amp * Math.sin((2 * Math.PI * freqs[ch]! * (startSample + i)) / 48000);
    }
  }
  return f;
}

function chan(f: Float32Array, channels: number, ch: number): number[] {
  const out: number[] = [];
  for (let i = ch; i < f.length; i += channels) out.push(f[i]!);
  return out;
}

function maxStep(x: number[]): number {
  let m = 0;
  for (let i = 1; i < x.length; i++) m = Math.max(m, Math.abs(x[i]! - x[i - 1]!));
  return m;
}

function rms(x: number[]): number {
  return Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
}

describe('SinkConcealer', () => {
  it('passes frames straight through when nothing is concealed', () => {
    const { c, written } = rig();
    const a = sine(0, 2, [440, 660]);
    const b = sine(N, 2, [440, 660]);
    c.output(10n, a, 2);
    c.output(11n, b, 2);
    expect(written).toEqual([a, b]);
    expect(c.filled).toBe(0);
  });

  it('silence mode writes one zero frame per concealed frame, in position', () => {
    const { c, written } = rig('silence');
    const a = sine(0, 2, [440, 660]);
    const b = sine(2 * N, 2, [440, 660]);
    c.output(10n, a, 2);
    c.conceal(11n);
    c.output(12n, b, 2);
    expect(written.length).toBe(3);
    expect(written[0]).toEqual(a);
    expect(written[1]).toEqual(new Float32Array(N * 2));
    expect(written[2]).toEqual(b);
    expect(c.filled).toBe(1);
  });

  it('holds a concealment until the frame after it is decoded', () => {
    const { c, written } = rig('silence');
    c.output(10n, sine(0, 1, [440]), 1);
    c.conceal(12n);
    c.output(11n, sine(N, 1, [440]), 1); // an output still in flight from before the gap
    expect(written.length).toBe(2);
    c.output(13n, sine(3 * N, 1, [440]), 1);
    expect(written.length).toBe(4);
    expect(written[2]).toEqual(new Float32Array(N));
  });

  it('mirror: one lost frame joins both neighbours with no step', () => {
    const { c, written } = rig();
    const prev = sine(0, 2, [440, 1000]);
    const next = sine(2 * N, 2, [440, 1000]);
    c.output(10n, prev, 2);
    c.conceal(11n);
    c.output(12n, next, 2);
    expect(written.length).toBe(3);
    const fill = written[1]!;
    expect(fill.length).toBe(N * 2);
    for (let ch = 0; ch < 2; ch++) {
      const p = chan(prev, 2, ch);
      const f = chan(fill, 2, ch);
      const n = chan(next, 2, ch);
      // Starts on the sample the real audio ended on, ends on the
      // sample it resumes with.
      expect(f[0]).toBeCloseTo(p[N - 1]!, 6);
      expect(f[N - 1]).toBeCloseTo(n[0]!, 6);
      // Across the whole joined stretch, no sample-to-sample step
      // bigger than the signal itself makes (with a little slack for
      // the cross-fade).
      const own = maxStep([...p, ...n]);
      expect(maxStep([...p, ...f, ...n])).toBeLessThan(own * 1.5);
      // And it is audio, not a hole.
      expect(rms(f)).toBeGreaterThan(rms(p) * 0.3);
    }
  });

  it('mirror: each channel is filled from its own neighbours only', () => {
    const { c, written } = rig();
    // Left carries a tone, right is silent: the fill must leave right silent.
    const prev = sine(0, 2, [440, 440]);
    const next = sine(2 * N, 2, [440, 440]);
    for (let i = 1; i < prev.length; i += 2) {
      prev[i] = 0;
      next[i] = 0;
    }
    c.output(1n, prev, 2);
    c.conceal(2n);
    c.output(3n, next, 2);
    expect(rms(chan(written[1]!, 2, 1))).toBe(0);
    expect(rms(chan(written[1]!, 2, 0))).toBeGreaterThan(0.1);
  });

  it('mirror: a steady level stays steady', () => {
    const { c, written } = rig();
    const dc = new Float32Array(N).fill(0.25);
    c.output(1n, dc, 1);
    c.conceal(2n);
    c.output(3n, dc, 1);
    for (const v of written[1]!) expect(v).toBeCloseTo(0.25, 6);
  });

  it('mirror: a run of two is continuous end to end', () => {
    const { c, written } = rig();
    const prev = sine(0, 1, [300]);
    const next = sine(3 * N, 1, [300]);
    c.output(1n, prev, 1);
    c.conceal(2n);
    c.conceal(3n);
    c.output(4n, next, 1);
    expect(written.length).toBe(4);
    const all = [...prev, ...written[1]!, ...written[2]!, ...next];
    expect(written[1]![0]).toBeCloseTo(prev[N - 1]!, 6);
    expect(written[2]![N - 1]).toBeCloseTo(next[0]!, 6);
    expect(maxStep(all)).toBeLessThan(maxStep([...prev, ...next]) * 1.5);
    expect(c.filled).toBe(2);
  });

  it('mirror: a long run fades to silence in the middle', () => {
    const { c, written } = rig();
    const prev = sine(0, 1, [300]);
    const next = sine(7 * N, 1, [300]);
    c.output(1n, prev, 1);
    for (let s = 2n; s <= 7n; s++) c.conceal(s); // six frames lost
    c.output(8n, next, 1);
    expect(written.length).toBe(8);
    const fills = written.slice(1, 7);
    // Fade out over CONCEAL_FADE_FRAMES, silence, fade in over the same.
    expect(CONCEAL_FADE_FRAMES).toBe(2);
    expect(rms([...fills[0]!])).toBeGreaterThan(rms([...fills[1]!]));
    expect(rms([...fills[2]!])).toBe(0);
    expect(rms([...fills[3]!])).toBe(0);
    expect(rms([...fills[5]!])).toBeGreaterThan(rms([...fills[4]!]));
    expect(fills[0]![0]).toBeCloseTo(prev[N - 1]!, 6);
    expect(fills[5]![N - 1]).toBeCloseTo(next[0]!, 6);
    const all = [...prev, ...fills.flatMap((f) => [...f]), ...next];
    expect(maxStep(all)).toBeLessThan(maxStep([...prev, ...next]) * 1.5);
  });

  it('mirror: with no frame before it, fades in to the next frame', () => {
    const { c, written } = rig();
    const next = sine(0, 1, [300]);
    next[0] = 0.2;
    c.conceal(5n);
    c.output(6n, next, 1);
    expect(written.length).toBe(2);
    const fill = written[0]!;
    expect(fill[0]).toBe(0);
    expect(fill[N - 1]).toBeCloseTo(0.2, 6);
    for (const v of fill) expect(Number.isFinite(v)).toBe(true);
  });

  it('mirror: ignores the frame before the gap when the frame shape changed across it', () => {
    const { c, written } = rig();
    c.output(1n, new Float32Array(N).fill(0.9), 1); // mono
    c.conceal(2n);
    const next = new Float32Array(N * 2).fill(0.2); // stereo
    c.output(3n, next, 2);
    const fill = written[1]!;
    expect(fill.length).toBe(N * 2);
    // Only the frame after the gap is used: a fade in from zero to it.
    expect([fill[0], fill[1]]).toEqual([0, 0]);
    expect(fill[fill.length - 1]).toBeCloseTo(0.2, 6);
    for (const v of fill) expect(v).toBeLessThanOrEqual(0.2 + 1e-6);
  });

  it('does not keep a reference to the caller\'s buffer', () => {
    const { c, written } = rig();
    const scratch = sine(0, 1, [300]);
    const prevCopy = scratch.slice();
    c.output(1n, scratch, 1);
    scratch.set(sine(2 * N, 1, [300])); // the worker reuses its decode scratch
    c.conceal(2n);
    c.output(3n, scratch, 1);
    expect(written[1]![0]).toBeCloseTo(prevCopy[N - 1]!, 6);
  });
});
