[@panaudia/lasa-client](../index.md) / AudioGraphReport

# Interface: AudioGraphReport

Defined in: [src/audio/player.ts:97](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L97)

Snapshot of the playout graph's channel-count-relevant state (the old
SDK's stereo-diagnostics report, trimmed to this topology).

## Properties

| Property | Type | Defined in |
| ------ | ------ | ------ |
| <a id="context"></a> `context` | `object` | [src/audio/player.ts:98](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L98) |
| `context.baseLatencyMs` | `number` \| `null` | [src/audio/player.ts:101](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L101) |
| `context.outputLatencyMs` | `number` \| `null` | [src/audio/player.ts:102](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L102) |
| `context.sampleRate` | `number` | [src/audio/player.ts:99](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L99) |
| `context.state` | `string` | [src/audio/player.ts:100](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L100) |
| <a id="destination"></a> `destination` | `object` | [src/audio/player.ts:104](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L104) |
| `destination.channelCount` | `number` | [src/audio/player.ts:105](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L105) |
| `destination.channelCountMode` | `string` | [src/audio/player.ts:107](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L107) |
| `destination.channelInterpretation` | `string` | [src/audio/player.ts:108](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L108) |
| `destination.maxChannelCount` | `number` | [src/audio/player.ts:106](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L106) |
| <a id="ring"></a> `ring` | `object` | [src/audio/player.ts:116](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L116) |
| `ring.capacityFrames` | `number` | [src/audio/player.ts:119](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L119) |
| `ring.numChannels` | `number` | [src/audio/player.ts:118](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L118) |
| `ring.writerFrameSamples` | `number` | [src/audio/player.ts:117](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L117) |
| <a id="worklet"></a> `worklet` | `object` | [src/audio/player.ts:110](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L110) |
| `worklet.channelCount` | `number` | [src/audio/player.ts:112](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L112) |
| `worklet.channelCountMode` | `string` | [src/audio/player.ts:113](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L113) |
| `worklet.channelInterpretation` | `string` | [src/audio/player.ts:114](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L114) |
| `worklet.outputChannelCount` | `number` | [src/audio/player.ts:111](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L111) |
