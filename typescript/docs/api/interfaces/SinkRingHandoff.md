[@panaudia/lasa-client](../index.md) / SinkRingHandoff

# Interface: SinkRingHandoff

Defined in: [src/audio/player.ts:83](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L83)

What the worker needs to write this player's ring.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="concealment"></a> `concealment` | [`ConcealmentMode`](../type-aliases/ConcealmentMode.md) | The fill for frames the reassembler gives up on. | [src/audio/player.ts:90](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L90) |
| <a id="jbufconfig"></a> `jbufConfig` | [`JitterBufferCoreConfig`](JitterBufferCoreConfig.md) | - | [src/audio/player.ts:84](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L84) |
| <a id="redundancy"></a> `redundancy` | `number` | Declared max redundancy offset, for the worker's reassembler. | [src/audio/player.ts:88](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L88) |
| <a id="sharedstorage"></a> `sharedStorage` | `Float32Array` | - | [src/audio/player.ts:85](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L85) |
| <a id="sharedwritepos"></a> `sharedWritePos` | `BigInt64Array` | - | [src/audio/player.ts:86](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L86) |
