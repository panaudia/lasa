[@panaudia/lasa-client](../index.md) / AudioGraphReport

# Interface: AudioGraphReport

Defined in: [src/audio/player.ts:99](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L99)

Snapshot of the playout graph's channel-count-relevant state (the old
SDK's stereo-diagnostics report, trimmed to this topology).

## Properties

| Property | Type | Defined in |
| ------ | ------ | ------ |
| <a id="context"></a> `context` | `object` | [src/audio/player.ts:100](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L100) |
| `context.baseLatencyMs` | `number` \| `null` | [src/audio/player.ts:103](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L103) |
| `context.outputLatencyMs` | `number` \| `null` | [src/audio/player.ts:104](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L104) |
| `context.sampleRate` | `number` | [src/audio/player.ts:101](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L101) |
| `context.state` | `string` | [src/audio/player.ts:102](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L102) |
| <a id="destination"></a> `destination` | `object` | [src/audio/player.ts:106](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L106) |
| `destination.channelCount` | `number` | [src/audio/player.ts:107](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L107) |
| `destination.channelCountMode` | `string` | [src/audio/player.ts:109](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L109) |
| `destination.channelInterpretation` | `string` | [src/audio/player.ts:110](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L110) |
| `destination.maxChannelCount` | `number` | [src/audio/player.ts:108](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L108) |
| <a id="ring"></a> `ring` | `object` | [src/audio/player.ts:118](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L118) |
| `ring.capacityFrames` | `number` | [src/audio/player.ts:121](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L121) |
| `ring.numChannels` | `number` | [src/audio/player.ts:120](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L120) |
| `ring.writerFrameSamples` | `number` | [src/audio/player.ts:119](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L119) |
| <a id="worklet"></a> `worklet` | `object` | [src/audio/player.ts:112](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L112) |
| `worklet.channelCount` | `number` | [src/audio/player.ts:114](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L114) |
| `worklet.channelCountMode` | `string` | [src/audio/player.ts:115](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L115) |
| `worklet.channelInterpretation` | `string` | [src/audio/player.ts:116](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L116) |
| `worklet.outputChannelCount` | `number` | [src/audio/player.ts:113](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L113) |
