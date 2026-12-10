/**
 * The sink concealer: what goes into the jitter ring in place of a
 * frame the reassembler gave up on. It sits between the decoder's
 * output and the ring.
 *
 * Why a frame must be written at all (finding F5, jitter-v4 design
 * §14): a frame simply left out is indistinguishable, inside the
 * buffer, from the sender running slow, and is repaid later with a
 * synthetic insert. Something of the right length has to occupy the
 * lost frame's position.
 *
 * What is written. The Go clients ask the Opus decoder to conceal.
 * WebCodecs has no such call, so the fill is made here in PCM, from
 * the decoded frames either side of the gap ("mirror"):
 *
 * - The frame before the gap is continued by reflection: played
 *   backwards from its last sample, then forwards, and so on. A
 *   reflection starts on the very sample the real audio ended on, and
 *   over 5 ms keeps the frame's spectrum, so it reads as the sound
 *   carrying on, not as audio played backwards.
 * - The frame after the gap is extended the same way, backwards in
 *   time, so its reflection ends on the sample the real audio resumes
 *   with.
 * - The two are cross-faded: the first fades out over
 *   CONCEAL_FADE_FRAMES frames from the start of the gap, the second
 *   fades in over the same length up to its end. One or two lost
 *   frames are a straight cross-fade between the neighbours; a longer
 *   run dips, and from twice the fade length has silence in the
 *   middle, so a reflection never loops for long enough to buzz.
 * - Each channel is filled from its own neighbours with the same
 *   weights, which keeps the level and timing relations between the
 *   channels of a binaural pair.
 *
 * Both neighbours are needed, so a concealment is held until the frame
 * after it comes out of the decoder. That costs nothing: decode is
 * asynchronous, so the fill could never be written before then without
 * landing ahead of outputs still in flight.
 *
 * "silence" writes zero-content frames instead: the behaviour before
 * the mirror fill, kept for comparison by ear.
 */

/** How a given-up frame is filled. */
export type ConcealmentMode = 'mirror' | 'silence';

/** Frames over which each neighbour's reflection fades (10 ms at the
 * 5 ms wire frame). */
export const CONCEAL_FADE_FRAMES = 2;

export class SinkConcealer {
  /** Concealment frames written, cumulative. */
  filled = 0;

  private readonly pending: bigint[] = [];
  private prev = new Float32Array(0); // copy of the last decoded frame
  private prevLen = 0; // samples of prev in use; 0 = none yet
  private prevChannels = 0;
  private scratch = new Float32Array(0);

  /**
   * @param mode  the fill.
   * @param write receives each frame for the ring, in order. The buffer
   *              is only valid during the call.
   */
  constructor(
    private readonly mode: ConcealmentMode,
    private readonly write: (pcm: Float32Array) => void
  ) {}

  /** Records that frame seq was given up on. Call in ascending order. */
  conceal(seq: bigint): void {
    this.pending.push(seq);
  }

  /**
   * Takes decoded frame seq (interleaved, `channels` channels): writes
   * the fill for every concealed frame before it, then the frame.
   */
  output(seq: bigint, pcm: Float32Array, channels: number): void {
    let run = 0;
    while (run < this.pending.length && this.pending[run]! < seq) run++;
    if (run > 0) {
      this.pending.splice(0, run);
      this.fill(run, pcm, channels);
    }
    this.write(pcm);
    if (this.prev.length < pcm.length) this.prev = new Float32Array(pcm.length); // grow only
    this.prev.set(pcm);
    this.prevLen = pcm.length;
    this.prevChannels = channels;
  }

  /** Writes `run` fill frames, each the length of `next`. */
  private fill(run: number, next: Float32Array, channels: number): void {
    const len = next.length;
    if (this.scratch.length < len) this.scratch = new Float32Array(len);
    const out = this.scratch.subarray(0, len);
    const n = channels > 0 ? len / channels : 0; // samples per channel per frame
    const mirror = this.mode === 'mirror' && Number.isInteger(n) && n >= 2;
    // The frame before the gap is usable only if it has the same shape.
    const havePrev = mirror && this.prevLen === len && this.prevChannels === channels;
    const total = run * n;
    const fade = Math.min(total, CONCEAL_FADE_FRAMES * n) - 1;
    for (let j = 0; j < run; j++) {
      this.filled++;
      if (!mirror) {
        out.fill(0);
        this.write(out);
        continue;
      }
      for (let i = 0; i < n; i++) {
        const t = j * n + i; // samples since the gap began
        const u = total - 1 - t; // samples until it ends
        const wa = havePrev ? Math.max(0, 1 - t / fade) : 0;
        const wb = Math.max(0, 1 - u / fade);
        const a = reflect(n - 1 - t, n) * channels; // prev, continued forwards
        const b = reflect(u, n) * channels; // next, continued backwards
        for (let ch = 0; ch < channels; ch++) {
          let v = 0;
          if (wa > 0) v += wa * this.prev[a + ch]!;
          if (wb > 0) v += wb * next[b + ch]!;
          out[i * channels + ch] = v;
        }
      }
      this.write(out);
    }
  }
}

/** Index k folded back and forth into 0..n-1, repeating the end
 * samples: …, 1, 0, 0, 1, …, n-1, n-1, n-2, … */
function reflect(k: number, n: number): number {
  const m = (((k % (2 * n)) + 2 * n) % (2 * n));
  return m < n ? m : 2 * n - 1 - m;
}
