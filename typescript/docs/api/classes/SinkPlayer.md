[@panaudia/lasa-client](../index.md) / SinkPlayer

# Class: SinkPlayer

Defined in: [src/audio/player.ts:149](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L149)

Plays one sink track: the transport worker decodes into a shared
jitter ring, and an `AudioWorklet` renders it. Obtain one from
[LasaClient.playSink](LasaClient.md#playsink), or build one directly with
[SinkPlayer.create](#create) for a custom graph.

## Methods

### clearEvents()

```ts
clearEvents(): void;
```

Defined in: [src/audio/player.ts:218](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L218)

Empties the event ring.

#### Returns

`void`

***

### dispose()

```ts
dispose(): Promise<void>;
```

Defined in: [src/audio/player.ts:386](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L386)

Stops playout and closes this player's `AudioContext`. Idempotent.

#### Returns

`Promise`\<`void`\>

***

### getAudioGraphReport()

```ts
getAudioGraphReport(): AudioGraphReport;
```

Defined in: [src/audio/player.ts:354](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L354)

Channel-count-relevant graph state (stereo diagnostics).

#### Returns

[`AudioGraphReport`](../interfaces/AudioGraphReport.md)

***

### getDecoderConfig()

```ts
getDecoderConfig(frameDurationUs?): SinkAudioConfig;
```

Defined in: [src/audio/player.ts:317](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L317)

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

Defined in: [src/audio/player.ts:213](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L213)

Buffer discontinuities since the last [SinkPlayer.clearEvents](#clearevents), oldest first (bounded ring).

#### Returns

[`PlayoutEvent`](../interfaces/PlayoutEvent.md)[]

***

### getJitterStats()

```ts
getJitterStats(): JitterBufferSnapshot | null;
```

Defined in: [src/audio/player.ts:344](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L344)

Latest v4 jitter snapshot from the worklet, or null before the first.

#### Returns

[`JitterBufferSnapshot`](../interfaces/JitterBufferSnapshot.md) \| `null`

***

### getProcessorError()

```ts
getProcessorError(): Error | null;
```

Defined in: [src/audio/player.ts:208](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L208)

Set once the worklet processor has thrown; the player renders silence from then on.

#### Returns

`Error` \| `null`

***

### getRingHandoff()

```ts
getRingHandoff(): SinkRingHandoff;
```

Defined in: [src/audio/player.ts:306](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L306)

The shared ring + geometry for the worker's `setSinkTrack`.

#### Returns

[`SinkRingHandoff`](../interfaces/SinkRingHandoff.md)

***

### getTapB()

```ts
getTapB(): StereoMeterReport | null;
```

Defined in: [src/audio/player.ts:349](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L349)

Latest Tap B window (stereo-ness of the rendered output), or null.

#### Returns

[`StereoMeterReport`](../interfaces/StereoMeterReport.md) \| `null`

***

### getVolume()

```ts
getVolume(): number;
```

Defined in: [src/audio/player.ts:339](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L339)

Current output gain.

#### Returns

`number`

***

### resume()

```ts
resume(): Promise<void>;
```

Defined in: [src/audio/player.ts:327](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L327)

Resume the AudioContext (autoplay policies suspend it pre-gesture).

#### Returns

`Promise`\<`void`\>

***

### setStatsListener()

```ts
setStatsListener(listener): void;
```

Defined in: [src/audio/player.ts:226](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L226)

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

Defined in: [src/audio/player.ts:334](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L334)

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

Defined in: [src/audio/player.ts:236](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L236)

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
