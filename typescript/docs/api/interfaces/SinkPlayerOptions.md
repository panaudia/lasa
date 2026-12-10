[@panaudia/lasa-client](../index.md) / SinkPlayerOptions

# Interface: SinkPlayerOptions

Defined in: [src/audio/player.ts:38](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L38)

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="channelcount"></a> `channelCount?` | `number` | Channels (default 2 — binaural). | [src/audio/player.ts:42](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L42) |
| <a id="concealment"></a> `concealment?` | [`ConcealmentMode`](../type-aliases/ConcealmentMode.md) | How a lost frame that could not be repaired is filled. `'pitch'` (default) repeats the sound before the gap at its own period, so a held note carries on in phase, and falls back to `'mirror'` when the sound has no clear period. `'mirror'` continues the sound by reflecting the decoded frames either side of the gap. `'silence'` writes a silent frame. In every case a frame of the right length takes the lost one's place, so playout timing is unaffected. | [src/audio/player.ts:71](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L71) |
| <a id="debug"></a> `debug?` | `boolean` | - | [src/audio/player.ts:81](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L81) |
| <a id="jitterconfig"></a> `jitterConfig?` | `Partial`\<[`JitterBufferCoreConfig`](JitterBufferCoreConfig.md)\> | Advanced: override v4 jitter-buffer tuning, merged over the derived geometry. | [src/audio/player.ts:73](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L73) |
| <a id="latencyhint"></a> `latencyHint?` | `AudioContextLatencyCategory` | Latency hint for the AudioContext (default 'interactive'). | [src/audio/player.ts:44](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L44) |
| <a id="qualitylevel"></a> `qualityLevel?` | `number` | LASA quality level 0–2 for this sink's playout buffer — an intent ("how latency-tolerant is this stream"), mapped to {floor, robustness, capacity} inside the core. Client-local for the sink direction (no protocol involvement); default 0 (interactive). | [src/audio/player.ts:53](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L53) |
| <a id="redundancy"></a> `redundancy?` | `number` | The entity's declared maximum redundancy offset 0–7 (lasa-core.md §4.2) — the request that the Space emit repeats on this sink track. > 0 composes the FEC floor into the playout buffer (floors compose by max) and lets the worker's reassembler repair lost frames from the repeats. Default 0 (no FEC). | [src/audio/player.ts:61](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L61) |
| <a id="samplerate"></a> `sampleRate?` | `number` | Sample rate (default 48000). | [src/audio/player.ts:40](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L40) |
| <a id="statsevery"></a> `statsEvery?` | `number` | Worklet stats cadence in reads (128-sample quanta). Default 94 (~250 ms at 48 kHz). Latency harnesses shrink it (e.g. 6 ≈ 16 ms windows) to timestamp changes in the rendered output — the finer cadence costs one small postMessage per window, measurement only. | [src/audio/player.ts:80](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L80) |
| <a id="writerframesamples"></a> `writerFrameSamples?` | `number` | Writer frame (server's Opus output) in samples. Default 240 (5 ms @ 48 kHz). | [src/audio/player.ts:46](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L46) |
