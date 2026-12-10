[@panaudia/lasa-client](../index.md) / SinkPlayer

# Class: SinkPlayer

Defined in: [src/audio/player.ts:151](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L151)

Plays one sink track: the transport worker decodes into a shared
jitter ring, and an `AudioWorklet` renders it. Obtain one from
[LasaClient.playSink](LasaClient.md#playsink), or build one directly with
[SinkPlayer.create](#create) for a custom graph.

## Methods

### clearEvents()

```ts
clearEvents(): void;
```

Defined in: [src/audio/player.ts:220](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L220)

Empties the event ring.

#### Returns

`void`

***

### dispose()

```ts
dispose(): Promise<void>;
```

Defined in: [src/audio/player.ts:388](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L388)

Stops playout and closes this player's `AudioContext`. Idempotent.

#### Returns

`Promise`\<`void`\>

***

### getAudioGraphReport()

```ts
getAudioGraphReport(): AudioGraphReport;
```

Defined in: [src/audio/player.ts:356](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L356)

Channel-count-relevant graph state (stereo diagnostics).

#### Returns

[`AudioGraphReport`](../interfaces/AudioGraphReport.md)

***

### getDecoderConfig()

```ts
getDecoderConfig(frameDurationUs?): SinkAudioConfig;
```

Defined in: [src/audio/player.ts:319](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L319)

The decoder config the worker should use for this player's sink.

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `frameDurationUs` | `number` | `5000` |

#### Returns

[`SinkAudioConfig`](../interfaces/SinkAudioConfig.md)

***

### getEvents()

```ts
getEvents(): PlayoutEvent[];
```

Defined in: [src/audio/player.ts:215](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L215)

Buffer discontinuities since the last [SinkPlayer.clearEvents](#clearevents), oldest first (bounded ring).

#### Returns

[`PlayoutEvent`](../interfaces/PlayoutEvent.md)[]

***

### getJitterStats()

```ts
getJitterStats(): JitterBufferSnapshot | null;
```

Defined in: [src/audio/player.ts:346](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L346)

Latest v4 jitter snapshot from the worklet, or null before the first.

#### Returns

[`JitterBufferSnapshot`](../interfaces/JitterBufferSnapshot.md) \| `null`

***

### getProcessorError()

```ts
getProcessorError(): Error | null;
```

Defined in: [src/audio/player.ts:210](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L210)

Set once the worklet processor has thrown; the player renders silence from then on.

#### Returns

`Error` \| `null`

***

### getRingHandoff()

```ts
getRingHandoff(): SinkRingHandoff;
```

Defined in: [src/audio/player.ts:308](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L308)

The shared ring + geometry for the worker's `setSinkTrack`.

#### Returns

[`SinkRingHandoff`](../interfaces/SinkRingHandoff.md)

***

### getTapB()

```ts
getTapB(): StereoMeterReport | null;
```

Defined in: [src/audio/player.ts:351](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L351)

Latest Tap B window (stereo-ness of the rendered output), or null.

#### Returns

[`StereoMeterReport`](../interfaces/StereoMeterReport.md) \| `null`

***

### getVolume()

```ts
getVolume(): number;
```

Defined in: [src/audio/player.ts:341](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L341)

Current output gain.

#### Returns

`number`

***

### resume()

```ts
resume(): Promise<void>;
```

Defined in: [src/audio/player.ts:329](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L329)

Resume the AudioContext (autoplay policies suspend it pre-gesture).

#### Returns

`Promise`\<`void`\>

***

### setStatsListener()

```ts
setStatsListener(listener): void;
```

Defined in: [src/audio/player.ts:228](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L228)

Per-window stats callback (latency harnesses; null to remove).
Fires once per worklet stats window with its receipt timestamp.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `listener` | [`SinkStatsListener`](../type-aliases/SinkStatsListener.md) \| `null` |

#### Returns

`void`

***

### setVolume()

```ts
setVolume(volume): void;
```

Defined in: [src/audio/player.ts:336](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L336)

Output gain, 0 to 1 (linear).

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `volume` | `number` |

#### Returns

`void`

***

### create()

```ts
static create(options?): Promise<SinkPlayer>;
```

Defined in: [src/audio/player.ts:238](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L238)

Builds the audio graph and the shared ring. Requires cross-origin
isolation (the SDK's hard requirement) — throws otherwise. Must be
called from a user-gesture context on browsers that require one for
AudioContext.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `options` | [`SinkPlayerOptions`](../interfaces/SinkPlayerOptions.md) |

#### Returns

`Promise`\<`SinkPlayer`\>
