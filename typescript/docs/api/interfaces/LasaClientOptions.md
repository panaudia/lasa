[@panaudia/lasa-client](../index.md) / LasaClientOptions

# Interface: LasaClientOptions

Defined in: [src/lasa/client.ts:103](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L103)

Options for [LasaClient.connect](../classes/LasaClient.md#connect). See `docs/connecting.md`.

## Properties

| Property | Type | Description | Defined in |
| ------ | ------ | ------ | ------ |
| <a id="clientid"></a> `clientId` | `string` | This client's public id within the Space. With a ticket it MUST match the `client_id` claim. | [src/lasa/client.ts:109](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L109) |
| <a id="debug"></a> `debug?` | `boolean` | Console logging from the client, worker and audio graph. | [src/lasa/client.ts:126](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L126) |
| <a id="entities"></a> `entities?` | [`LasaEntity`](LasaEntity.md)[] | Ad-hoc entity definitions (unticketed spaces, or presenter/admin tickets). | [src/lasa/client.ts:113](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L113) |
| <a id="lockstep"></a> `lockstep?` | `boolean` | Declare every entity's source track in step (lasa-core.md §4.2). The client does not yet share one counter across entities, so the declaration is honoured only for a single capture pipeline feeding every entity (lasa-core.md §5.2). | [src/lasa/client.ts:122](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L122) |
| <a id="onclosed"></a> `onClosed?` | (`info`) => `void` | The session closed after a completed handshake: a block set during the session, a supersession by a newer connection (lasa-core.md §4.4), a shutdown of the Space, or a network failure. closeCode carries a LASA §4.6 code when the Space closed the session deliberately. A rejected handshake surfaces as a LasaRejectionError from connect() instead, never here. | [src/lasa/client.ts:135](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L135) |
| <a id="servercertificatehashbase64"></a> `serverCertificateHashBase64?` | `string` | Dev-cert pinning (base64 SHA-256 from the Space boot log). | [src/lasa/client.ts:124](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L124) |
| <a id="setups"></a> `setups?` | [`LasaSetup`](LasaSetup.md)[] | Instantiations of ticket-defined entities, by id. | [src/lasa/client.ts:115](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L115) |
| <a id="spaceid"></a> `spaceId` | `string` | The Space to join. In a ticketed Space this MUST equal the ticket's `aud` claim. | [src/lasa/client.ts:107](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L107) |
| <a id="ticket"></a> `ticket?` | `string` | Signed JWT ticket. Required by a ticketed Space, refused by an unticketed one. | [src/lasa/client.ts:111](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L111) |
| <a id="url"></a> `url` | `string` | WebTransport endpoint, e.g. https://host:4443/lasa | [src/lasa/client.ts:105](https://github.com/panaudia/lasa/blob/main/typescript/src/lasa/client.ts#L105) |
