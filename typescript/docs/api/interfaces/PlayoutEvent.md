[@panaudia/lasa-client](../index.md) / PlayoutEvent

# Interface: PlayoutEvent

Defined in: [src/audio/player.ts:133](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L133)

One buffer discontinuity, timestamped at receipt on main.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="atms"></a> `atMs` | `number` | performance.now() at receipt. | [src/audio/player.ts:140](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L140) |
| <a id="fillframes"></a> `fillFrames` | `number` | - | [src/audio/player.ts:136](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L136) |
| <a id="kind"></a> `kind` | \| `"underrun"` \| `"overrun"` \| `"lap"` \| `"insert"` \| `"drop"` \| `"trim"` \| `"processor-error"` | A buffer discontinuity kind, or `processor-error` (see [SinkPlayer.getProcessorError](../classes/SinkPlayer.md#getprocessorerror)). | [src/audio/player.ts:135](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L135) |
| <a id="reads"></a> `reads` | `number` | Worklet read count at the event (2.667 ms per read at 48 kHz). | [src/audio/player.ts:138](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L138) |
