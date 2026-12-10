[@panaudia/lasa-client](../index.md) / SinkRingHandoff

# Interface: SinkRingHandoff

Defined in: [src/audio/player.ts:85](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L85)

What the worker needs to write this player's ring.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="concealment"></a> `concealment` | [`ConcealmentMode`](../type-aliases/ConcealmentMode.md) | The fill for frames the reassembler gives up on. | [src/audio/player.ts:92](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L92) |
| <a id="jbufconfig"></a> `jbufConfig` | [`JitterBufferCoreConfig`](JitterBufferCoreConfig.md) | - | [src/audio/player.ts:86](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L86) |
| <a id="redundancy"></a> `redundancy` | `number` | Declared max redundancy offset, for the worker's reassembler. | [src/audio/player.ts:90](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L90) |
| <a id="sharedstorage"></a> `sharedStorage` | `Float32Array` | - | [src/audio/player.ts:87](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L87) |
| <a id="sharedwritepos"></a> `sharedWritePos` | `BigInt64Array` | - | [src/audio/player.ts:88](https://github.com/panaudia/lasa/blob/main/typescript/src/audio/player.ts#L88) |
