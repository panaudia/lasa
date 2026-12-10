// Lockstep replay of the sink-reassembler fixtures exported by the Go
// reference (panaudia-bridge bridge/reassembler_test.go →
// fixtures/reassembler/*.json): the same packets in, the same released
// events out — event-for-event, payload-for-payload — plus counter
// equality. Regenerate the fixtures after any reassembler change:
//
//	REASM_EXPORT_DIR=$(pwd)/../lasa/typescript/tests/fixtures/reassembler \
//	  go test ./bridge/ -run TestExportReassemblerFixtures
//
// (run from the panaudia-bridge repo root).

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SinkReassembler, REASM_SKIP_THRESHOLD } from '../src/audio/sink-reassembler.js';

interface ReasmFixture {
  name: string;
  lag: number;
  skipThreshold: number;
  packets: [number, number][]; // [seq, redOffset] in arrival order
  events: [number, number][]; // [seq, kind]: 0 = audio, 1 = conceal
  counters: {
    delivered: number;
    repaired: number;
    concealed: number;
    skipped: number;
    stale: number;
  };
}

const FIXTURE_DIR = join(__dirname, 'fixtures', 'reassembler');

/** The synthetic payload rule shared with the Go generator: frame seq's
 * payload is its seq as u32 little-endian. */
function canonPayload(seq: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, seq >>> 0, true);
  return b;
}

describe('sink-reassembler fixture replay (lockstep with Go)', () => {
  const files = readdirSync(FIXTURE_DIR).filter((f) => f.endsWith('.json'));
  it('has the fixture set', () => {
    expect(files.length).toBeGreaterThanOrEqual(8);
  });

  for (const file of files) {
    it(file.replace(/\.json$/, ''), () => {
      const fx = JSON.parse(readFileSync(join(FIXTURE_DIR, file), 'utf8')) as ReasmFixture;
      expect(fx.skipThreshold).toBe(REASM_SKIP_THRESHOLD);

      const ra = new SinkReassembler(fx.lag);
      const got: [number, number][] = [];
      for (const [seq, redOffset] of fx.packets) {
        const events = ra.push(
          BigInt(seq),
          canonPayload(seq),
          redOffset,
          redOffset > 0 ? canonPayload(seq - redOffset) : null
        );
        for (const e of events) {
          const s = Number(e.seq);
          if (e.audio === null) {
            got.push([s, 1]);
          } else {
            // Released content must be the frame's own payload whether
            // it came from the primary or a repaired copy.
            expect(e.audio, `payload of seq ${s}`).toEqual(canonPayload(s));
            got.push([s, 0]);
          }
        }
      }
      expect(got).toEqual(fx.events);
      expect({
        delivered: ra.delivered,
        repaired: ra.repaired,
        concealed: ra.concealed,
        skipped: ra.skipped,
        stale: ra.stale,
      }).toEqual(fx.counters);
    });
  }
});

// No redundancy declared (lag 0). Ports of the Go reference's lag-0
// tests (panaudia-bridge bridge/reassembler_test.go): the worker runs
// the reassembler on every sink track, so a lost frame is always
// noticed and concealed in place, never passed to the jitter buffer as
// a hole (finding F5).
describe('sink-reassembler with no redundancy declared (lag 0)', () => {
  const pay = new Uint8Array([1, 2, 3]);
  type Want = [number, boolean]; // [seq, concealed]
  function push(ra: SinkReassembler, seq: number): Want[] {
    return ra.push(BigInt(seq), pay, 0, null).map((e) => [Number(e.seq), e.audio === null] as Want);
  }

  it('conceals a lost frame when the packet two ahead proves it', () => {
    const ra = new SinkReassembler(0);
    for (let seq = 0; seq < 5; seq++) expect(push(ra, seq)).toEqual([[seq, false]]);
    expect(push(ra, 6)).toEqual([]); // 5 might only be reordered: 6 is held
    expect(push(ra, 7)).toEqual([
      [5, true],
      [6, false],
      [7, false],
    ]);
    expect(push(ra, 8)).toEqual([[8, false]]); // back on the fast path
    expect(push(ra, 5)).toEqual([]); // the real 5, late: never delivered twice
    expect([ra.concealed, ra.stale, ra.repaired, ra.skipped]).toEqual([1, 1, 0, 0]);
  });

  it('tolerates one packet of reordering', () => {
    const ra = new SinkReassembler(0);
    expect(push(ra, 0)).toEqual([[0, false]]);
    expect(push(ra, 2)).toEqual([]);
    expect(push(ra, 1)).toEqual([
      [1, false],
      [2, false],
    ]);
    expect([ra.concealed, ra.stale]).toEqual([0, 0]);
  });

  it('skips an outage in one step and conceals only its last frame', () => {
    const ra = new SinkReassembler(0);
    expect(push(ra, 0)).toEqual([[0, false]]);
    expect(push(ra, 21)).toEqual([]); // 1..19 provably dead: one skip
    expect(ra.skipped).toBe(19);
    expect(push(ra, 22)).toEqual([
      [20, true],
      [21, false],
      [22, false],
    ]);
    expect([ra.concealed, ra.skipped]).toEqual([1, 19]);
  });

  it('conceals a run of two as two frames in order', () => {
    const ra = new SinkReassembler(0);
    expect(push(ra, 0)).toEqual([[0, false]]);
    expect(push(ra, 3)).toEqual([[1, true]]); // 1 proven dead, 2 not yet
    expect(push(ra, 4)).toEqual([
      [2, true],
      [3, false],
      [4, false],
    ]);
  });
});
