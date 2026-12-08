[@panaudia/lasa-client](../index.md) / CaptureHandle

# Interface: CaptureHandle

Defined in: [src/lasa/client.ts:81](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L81)

A running capture, returned by [LasaClient.startCapture](../classes/LasaClient.md#startcapture).

## Methods

### setPose()

```ts
setPose(pose): void;
```

Defined in: [src/lasa/client.ts:83](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L83)

Publish the entity's freshest pose — wait-free, call at any rate.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `pose` | [`Pose`](Pose.md) |

#### Returns

`void`

***

### stop()

```ts
stop(): Promise<void>;
```

Defined in: [src/lasa/client.ts:85](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L85)

Stops this entity's capture (same as [LasaClient.stopCapture](../classes/LasaClient.md#stopcapture)).

#### Returns

`Promise`\<`void`\>
