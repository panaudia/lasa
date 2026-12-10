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
 * WebCodecs has no such call, so the fill is made here in PCM from the
 * decoded audio around the gap. Three fills, in falling order of
 * quality:
 *
 * "pitch" (the default) repeats the sound before the gap at its own
 * period, so a held note carries on in phase:
 *
 * - The last CONCEAL_HISTORY samples of output are kept. On a loss the
 *   period is the lag, between 67 Hz and 1200 Hz, at which the last
 *   10 ms best matches the audio one lag earlier. The search runs on
 *   the sum of the channels and one period serves all of them, which
 *   keeps the level and timing relations of a binaural pair.
 * - The last period is repeated forwards for the length of the gap.
 *   Each time the repeat wraps there is a join that is only as smooth
 *   as the sound is periodic, so the step is taken out with an offset
 *   that decays over 1 ms.
 * - The repeat runs on CONCEAL_OVERLAP samples past the gap and is
 *   cross-faded into the frame after it. That frame is the one place
 *   the decoder itself is wrong: Opus frames overlap, and a decoder
 *   that was never given the lost packet starts the next frame from a
 *   stale tail. The cross-fade covers exactly that stretch.
 * - After CONCEAL_FADE_FRAMES frames the repeat fades out over as many
 *   again, so a long run ends in silence and does not buzz.
 *
 * It needs a full history and a clear period (a correlation of at
 * least CONCEAL_MIN_CORRELATION). Without either the fill is "mirror".
 *
 * "mirror" needs only the frames either side of the gap. The frame
 * before is continued by reflection (played backwards from its last
 * sample, then forwards, and so on), the frame after is extended the
 * same way backwards in time, and the two are cross-faded, each over
 * CONCEAL_FADE_FRAMES frames. A reflection starts on the very sample
 * the real audio ended on and keeps the frame's spectrum, but not the
 * phase of a held note.
 *
 * "silence" writes zero-content frames.
 *
 * Every fill is held until the frame after the gap comes out of the
 * decoder. That costs nothing: decode is asynchronous, so a fill could
 * never be written before then without landing ahead of outputs still
 * in flight.
 */

/** How a given-up frame is filled. */
export type ConcealmentMode = 'pitch' | 'mirror' | 'silence';

/** Frames a fill holds its level for, and then fades over (10 ms at
 * the 5 ms wire frame). */
export const CONCEAL_FADE_FRAMES = 2;

/** Samples of output kept for the period search: 30 ms at 48 kHz, the
 * wire rate (lasa-core.md §5). */
export const CONCEAL_HISTORY = 1440;

/** Samples of the frame after a gap that the pitch fill cross-fades
 * into: 2.5 ms, the Opus overlap. */
export const CONCEAL_OVERLAP = 120;

/** The least correlation at the best lag for it to count as a period. */
export const CONCEAL_MIN_CORRELATION = 0.5;

const CORR_WINDOW = 480; // 10 ms compared at each lag
const MIN_PERIOD = 40; // 1200 Hz
const MAX_PERIOD = 720; // 67 Hz
const JOIN_SAMPLES = 48; // 1 ms over which a wrap's step is taken out

export class SinkConcealer {
  /** Concealment frames written, cumulative. */
  filled = 0;
  /** Of those, the frames filled by pitch repeat. */
  pitched = 0;

  private readonly pending: bigint[] = [];
  // The last CONCEAL_HISTORY samples per channel written, interleaved
  // and right-aligned: the newest sample is at the end.
  private hist = new Float32Array(0);
  private histFrames = 0; // samples per channel of hist in use
  private histChannels = 0;
  private readonly mono = new Float64Array(CONCEAL_HISTORY);
  private scratch = new Float32Array(0);
  private ext = new Float32Array(0);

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
   * the fill for every concealed frame before it, then the frame. The
   * pitch fill cross-fades into the first CONCEAL_OVERLAP samples of
   * `pcm` in place.
   */
  output(seq: bigint, pcm: Float32Array, channels: number): void {
    if (channels !== this.histChannels) {
      // A different frame shape: nothing before it is usable.
      this.hist = new Float32Array(CONCEAL_HISTORY * channels);
      this.histFrames = 0;
      this.histChannels = channels;
    }
    let run = 0;
    while (run < this.pending.length && this.pending[run]! < seq) run++;
    if (run > 0) {
      this.pending.splice(0, run);
      this.fill(run, pcm, channels);
    }
    this.emit(pcm);
  }

  /** Writes a frame and takes it into the history. */
  private emit(pcm: Float32Array): void {
    this.write(pcm);
    const h = this.hist;
    if (pcm.length >= h.length) {
      h.set(pcm.subarray(pcm.length - h.length));
    } else {
      h.copyWithin(0, pcm.length);
      h.set(pcm, h.length - pcm.length);
    }
    const n = this.histChannels > 0 ? pcm.length / this.histChannels : 0;
    this.histFrames = Math.min(CONCEAL_HISTORY, this.histFrames + n);
  }

  /** Writes `run` fill frames, each the length of `next`. */
  private fill(run: number, next: Float32Array, channels: number): void {
    const len = next.length;
    const n = channels > 0 ? len / channels : 0; // samples per channel per frame
    const shaped = Number.isInteger(n) && n >= 2;
    this.filled += run;
    if (this.mode === 'silence' || !shaped) {
      if (this.scratch.length < len) this.scratch = new Float32Array(len);
      const out = this.scratch.subarray(0, len);
      for (let j = 0; j < run; j++) {
        out.fill(0);
        this.emit(out);
      }
      return;
    }
    if (this.mode === 'pitch' && this.histFrames >= CONCEAL_HISTORY) {
      const period = this.findPeriod(channels);
      if (period > 0) {
        this.pitched += run;
        this.fillPitch(run, next, channels, n, period);
        return;
      }
    }
    this.fillMirror(run, next, channels, n);
  }

  /** The lag at which the newest CORR_WINDOW samples best match the
   * audio one lag earlier, or 0 when no lag matches well. */
  private findPeriod(channels: number): number {
    const m = this.mono;
    const h = this.hist;
    for (let i = 0; i < CONCEAL_HISTORY; i++) {
      let v = 0;
      for (let ch = 0; ch < channels; ch++) v += h[i * channels + ch]!;
      m[i] = v;
    }
    const x0 = CONCEAL_HISTORY - CORR_WINDOW;
    let xx = 0;
    for (let i = 0; i < CORR_WINDOW; i++) xx += m[x0 + i]! * m[x0 + i]!;
    if (xx === 0) return 0;
    let best = -1;
    let bestLag = 0;
    for (let lag = MIN_PERIOD; lag <= MAX_PERIOD; lag++) {
      const y0 = x0 - lag;
      let xy = 0;
      let yy = 0;
      for (let i = 0; i < CORR_WINDOW; i++) {
        const y = m[y0 + i]!;
        xy += m[x0 + i]! * y;
        yy += y * y;
      }
      if (yy === 0) continue;
      const c = xy / Math.sqrt(xx * yy);
      if (c > best) {
        best = c; // on a tie the shorter lag stands
        bestLag = lag;
      }
    }
    return best >= CONCEAL_MIN_CORRELATION ? bestLag : 0;
  }

  private fillPitch(run: number, next: Float32Array, channels: number, n: number, period: number): void {
    const h = this.hist;
    const overlap = Math.min(CONCEAL_OVERLAP, n);
    const total = run * n + overlap;
    if (this.ext.length < total * channels) this.ext = new Float32Array(total * channels);
    const ext = this.ext;
    const hold = CONCEAL_FADE_FRAMES * n;
    const base = (CONCEAL_HISTORY - period) * channels;
    for (let ch = 0; ch < channels; ch++) {
      // Where a straight line through the last two real samples would
      // have gone, less where the repeat starts: the step at each wrap.
      const last = h[(CONCEAL_HISTORY - 1) * channels + ch]!;
      const before = h[(CONCEAL_HISTORY - 2) * channels + ch]!;
      const step = last + (last - before) - h[base + ch]!;
      for (let t = 0; t < total; t++) {
        const g = t < hold ? 1 : Math.max(0, 1 - (t - hold) / hold);
        const r = t % period;
        let v = h[base + r * channels + ch]!;
        if (r < JOIN_SAMPLES) v += step * (1 - r / JOIN_SAMPLES);
        ext[t * channels + ch] = g * v;
      }
    }
    for (let j = 0; j < run; j++) {
      // emit shifts the history, but ext is already complete.
      this.emit(ext.subarray(j * n * channels, (j + 1) * n * channels));
    }
    const tail = run * n * channels;
    for (let k = 0; k < overlap; k++) {
      const w = (k + 1) / (overlap + 1);
      for (let ch = 0; ch < channels; ch++) {
        const i = k * channels + ch;
        next[i] = (1 - w) * ext[tail + i]! + w * next[i]!;
      }
    }
  }

  private fillMirror(run: number, next: Float32Array, channels: number, n: number): void {
    const len = next.length;
    if (this.scratch.length < run * len) this.scratch = new Float32Array(run * len);
    const out = this.scratch;
    // The frame before the gap: the newest n samples of the history.
    const havePrev = this.histFrames >= n;
    const prev = (CONCEAL_HISTORY - n) * channels;
    const h = this.hist;
    const total = run * n;
    const fade = Math.min(total, CONCEAL_FADE_FRAMES * n) - 1;
    for (let t = 0; t < total; t++) {
      const u = total - 1 - t; // samples until the gap ends
      const wa = havePrev ? Math.max(0, 1 - t / fade) : 0;
      const wb = Math.max(0, 1 - u / fade);
      const a = prev + reflect(n - 1 - t, n) * channels; // before, continued forwards
      const b = reflect(u, n) * channels; // after, continued backwards
      for (let ch = 0; ch < channels; ch++) {
        let v = 0;
        if (wa > 0) v += wa * h[a + ch]!;
        if (wb > 0) v += wb * next[b + ch]!;
        out[t * channels + ch] = v;
      }
    }
    // All frames are made before any is emitted: emit shifts the
    // history the reflection reads.
    for (let j = 0; j < run; j++) this.emit(out.subarray(j * len, (j + 1) * len));
  }
}

/** Index k folded back and forth into 0..n-1, repeating the end
 * samples: …, 1, 0, 0, 1, …, n-1, n-1, n-2, … */
function reflect(k: number, n: number): number {
  const m = ((k % (2 * n)) + 2 * n) % (2 * n);
  return m < n ? m : 2 * n - 1 - m;
}
