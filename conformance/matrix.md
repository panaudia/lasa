# Conformance matrix

*First matrix, built by hand on 2026-09-03. Every row is an
assertion id carried in `lasa-core.md` or `lasa-base-profile.md`,
and `matrix_test.go` holds this file and the spec text to the same
id set. The test column is a mapping by test name. Rows the uplink
observer (`observer.go`) closes name `TestUplinkObserver`. The spec
text is the source of truth for ids. Add or retire an assertion in the spec and in this
file together, and the test refuses the pair when they differ.*

## Conventions

- An id follows the sentence, list item or table cell that states
  the obligation, as `[C-4.6-3]` after the terminating punctuation.
  Where one sentence carries obligations on two parties it carries
  two ids.
- Ids are section-scoped and never renumbered. A retired assertion
  keeps its id with a retired note. Prefixes: `C` core, `P` base
  profile. The `D` prefix is reserved for the diagnostics document,
  whose rows are parked in `matrix-diagnostics.md`.
- **Party**: S Space, C client, B both as codec peers, I issuer.
- **Obs**: W wire-observable, F needs a fixture item, X by
  inspection only.
- **Tests**: `conformance:` names a test in this package that tests the row from the wire. A SHOULD the implementation does not follow reports as `advisory`, not `fail`. The rest are names in the repo's unit and e2e corpus, unverified.
- **Triage**: what it takes to close the row, see the table at the
  end.



### Core §2

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-2-1 | One identifier grammar `[a-z0-9-]{1,128}` covers every embedded id. A violation in a config rejects with `0x1A5A00` | S | W | TestValidIdentifier, TestParseConnectionConfigRejects | hostile client later |
| C-2-2 | Issuers SHOULD mint client and entity ids as lowercase UUIDs | I | X |  | inspection |
| C-2-3 | Implementations MUST NOT assume structure beyond the grammar. A non-UUID id is admitted | S, C | W |  | hostile client later |
| C-2-4 | State keys are `[a-z0-9.-]`, at most 512 bytes | S | W | conformance: TestStateKeyRules; TestValidKey, TestSilentDrops | closed |
| C-2-5 | A ticket's `aud` MUST equal the space id | S | W | conformance: TestRejectionCodes; TestTicketVerifyRejects | closed |

### Core §3

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-3-1 | The three namespace shapes and the track-name table are exactly as given | S | W | conformance: TestSinkOffering; TestNamespaceTupleRoundTrip, TestE2E* | closed |
| C-3-2 | A Space MUST offer `binaural` and `ambi2` for every entity that has a sink | S | W | conformance: TestSinkOffering; TestE2ESinkFormatOffering | closed |
| C-3-3 | A Space SHOULD offer `ambi3` when its render order is 3 or higher | S | F | conformance: TestSinkOffering, TestSinkOfferingAtOrder3; TestE2EAmbi3AtOrder3 | closed |
| C-3-4 | Formats carry no authorization dimension. A connection permitted a sink may take any offered format | S | W | conformance: TestSinkOffering | closed |
| C-3-5 | A subscription to a sink that does not exist is refused | S | W | conformance: TestSinkOffering | closed |

### Core §3.1

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-3.1-1 | The subscribe authorization table: owner (plus profile grants) for entity sinks, own client only for state sinks, anyone for presence, the Space only for sources | S | W | conformance: TestSinkOffering; TestAuthzMatrix, TestE2EUnauthorizedSink | closed |
| C-3.1-2 | A client MAY publish only its own `source` namespaces (PUBLISH_NAMESPACE). An out-of-binding subscribe or namespace publication MUST be rejected | S | W |  | hostile client later |

### Core §3.2

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-3.2-1 | The Space renders a sink only while at least one subscription is active | S | X | TestReleaseStopsUnpublishedRender | inspection |
| C-3.2-2 | A new sink subscription joins at live with no history | S | W | conformance: TestSinkIdsAcrossChurn | closed |
| C-3.2-3 | Concurrent formats on one sink are permitted, each flowing during overlap | S | W | conformance: TestSinkConcurrentFormats | closed |
| C-3.2-4 | On entity departure its sink tracks end and live subscriptions are closed with PUBLISH_DONE, status TRACK_ENDED | S | W | conformance: TestSinkEndsOnDeparture; TestDropEntityEndsTracks | closed |

### Core §3.3

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-3.3-1 | On admission the Space subscribes to the `mono-object` source track of every entity the connection instantiates | S | W | conformance: TestSourceSubscriptions; TestE2EPublishAudioAndPose | closed |
| C-3.3-2 | On admission the Space subscribes to the `state` track in the client's source namespace | S | W | conformance: TestSourceSubscriptions; TestE2EStateSyncAndReconnect | closed |
| C-3.3-3 | The Space MUST NOT require a namespace publication (PUBLISH_NAMESPACE) before it subscribes | S | W | conformance: TestSourceSubscriptions; TestE2EPublishAudioAndPose | closed |
| C-3.3-4 | A client MUST accept the Space's subscription to every source track of its own, including for an entity that never sends | C | W |  | client harness later |
| C-3.3-5 | A client SHOULD NOT send on a source track before it has accepted the Space's subscription to it | C | W |  | client harness later |
| C-3.3-6 | A client SHOULD reject a subscription to any track that is not one of its own source tracks | C | W |  | client harness later |

### Core §4.1

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-4.1-1 | The config is presented once, as CLIENT_SETUP parameter `0x1A5A1`, UTF-8 JSON | C | W | TestE2E* | client harness later |
| C-4.1-2 | The config is validated against `connection.schema.json`. A violation rejects with `0x1A5A00` | S | W | conformance: TestRejectionCodes; TestParseConnectionConfigRejects | closed |
| C-4.1-3 | At least one of `entities` and `setups` MUST be present, and both MAY be | S | W | conformance: TestRejectionCodes | closed |
| C-4.1-4 | On failure the Space terminates without completing SERVER_SETUP | S | W | conformance: TestRejectionCodes; TestWTRejectionCarriesCode | closed |
| C-4.1-5 | Behaviour is identical over WebTransport and raw QUIC | S | W | conformance: TestTransportParity; wt_test.go | closed |
| C-4.1-6 | A missing setup parameter rejects with `0x1A5A00` | S | W |  | hostile client later |

### Core §4.2

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-4.2-1 | Every `setup.id` MUST reference an entity in the ticket. Unknown or duplicate ids reject | S | W | conformance: TestRejectionCodes; TestResolveRejections | closed |
| C-4.2-2 | Instantiating a subset of ticket entities is permitted | S | W | conformance: TestTicketReuseAndSubset; TestResolveSetupsInstantiateSubset | closed |
| C-4.2-3 | Ad-hoc entities are admitted when unticketed or when the ticket authorises them, else `0x1A5A05` | S | W | conformance: TestRejectionCodes; TestResolveAdHocPermittedWithTicket, TestAdHocPermitted | closed |
| C-4.2-4 | No duplicate id within `setups`, within `entities`, or between an ad-hoc entity and any ticket-defined id | S | W | TestResolveRejections | hostile client later |
| C-4.2-5 | A duplicate id inside the ticket's own entities block rejects the ticket with `0x1A5A01` | S | W |  | hostile client later |
| C-4.2-6 | Zero-entity connections are legal and may subscribe presence, own state sink and granted sinks | S | W | conformance: TestObserver; TestResolveZeroEntityObserver, TestZeroEntityBinding | closed |
| C-4.2-7 | An entity definition requires `id` and `name` | S | W |  | hostile client later |
| C-4.2-8 | `quality` is 0 to 2 default 0, `redundancy` is 0 to 7 default 0, both fixed for the connection | S | W |  | hostile client later |
| C-4.2-9 | The Space SHOULD honour the sink redundancy request within policy | S | W | conformance: TestSinkRedundancy; TestSinkRedundancyEmission | closed |
| C-4.2-10 | A sender MUST NOT emit an offset exceeding the declaration (uplink) | C | W | conformance: TestUplinkObserver; TestUplinkRedundancyClamp | closed |
| C-4.2-11 | A sender MUST NOT emit an offset exceeding the declaration (sink) | S | W | conformance: TestSinkRedundancy; TestSinkRedundancyOffDefault | closed |
| C-4.2-12 | `lockstep` on the config declares one shared frame counter across every entity source track the connection instantiates | C | W | conformance: TestUplinkLockstep | closed |
| C-4.2-13 | The Space buffers a lockstep connection's sources as one stream provisioned at the members' maximum `quality` and `redundancy` | S | X |  | with the lockstep implementation |
| C-4.2-14 | A client SHOULD NOT declare lockstep for sources captured on separate clocks | C | X |  | inspection |

### Core §4.3

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-4.3-1 | The signature MUST verify against the configured issuer keys, any of several | S | F | conformance: TestRejectionCodes; TestTicketVerifyRejects, TestTicketMultipleIssuerKeys | closed |
| C-4.3-2 | `aud` MUST be the single-string form, never the array form | S | W |  | hostile client later |
| C-4.3-3 | `exp`, `nbf` and `iat` are enforced when present. Absent `exp` never expires | S | W | conformance: TestRejectionCodes; TestTicketVerifyRejects | closed |
| C-4.3-4 | Claims are held to the schema exactly. Any other member, `sub`, `azp`, `jti` included, rejects | S | W | TestTicketVerifySchemaEnforced | hostile client later |
| C-4.3-5 | `iss`, `aud` and `lasa` are required | S | W | TestTicketVerifySchemaEnforced | hostile client later |
| C-4.3-6 | `lasa.client_id` MUST equal the config's `client_id`, else `0x1A5A02` | S | W | conformance: TestRejectionCodes; TestParseClaimsRejects | closed |
| C-4.3-7 | Role names are held to the identifier grammar. Unknown names are refused per profile with `0x1A5A01` | S | W | conformance: TestRejectionCodes; TestValidRoles | closed |
| C-4.3-8 | Effective access is the union of role rules and ticket permissions | S | W | conformance: TestRulesUnion; TestRulesFor | closed |
| C-4.3-9 | Only configured signature algorithms are accepted, never `none` | S | W | TestTicketAlgorithmAllowlist | hostile client later |
| C-4.3-10 | A ticket carrying the legacy claim name `panaudia` in place of `lasa` MUST be accepted identically. One carrying both rejects with `0x1A5A01` | S | W | TestTicketLegacyClaimName | hostile client later |

### Core §4.4

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-4.4-1 | In a ticketed Space every connection MUST present a ticket. None rejects with `0x1A5A01` | S | W | conformance: TestRejectionCodes; TestE2ETicketRequired, ticketed.spec | closed |
| C-4.4-2 | In an unticketed Space a config presenting a ticket MUST be rejected with `0x1A5A08` | S | W | conformance: TestRejectionCodes; ticketed.spec | closed |
| C-4.4-3 | Ticketed, and the new connection's `client_id` is in use: the new connection wins, and the existing connection is superseded with `0x1A5A0A` | S | W | conformance: TestSupersession; TestAdmitSupersedesSameClient, TestE2ESupersededCarriesCode | closed |
| C-4.4-4 | Ticketed, and the new connection presents the id of an entity that is present and that its client id does not own: rejected with `0x1A5A04`. The existing connection is never closed | S | W | conformance: TestRejectionCodes; TestAdmitTicketedRefusesCrossOwner | closed |
| C-4.4-5 | Unticketed, any collision on a client id or an entity id: the new connection wins, and the existing connection is superseded | S | W | conformance: TestSupersession; TestAdmitUnticketedSupersedesCrossOwner | closed |
| C-4.4-6 | An unticketed config carries `entities`, not `setups` | S | W |  | hostile client later |
| C-4.4-7 | Cleanup owed by a superseded connection MUST complete or cancel before the replacement's admission writes | S | W | conformance: TestSupersessionSweepOrder; TestSweepBeforeReplacementWrites | closed |
| C-4.4-8 | Collision and capacity refusals issue from one atomic point. Capacity rejects with `0x1A5A07` | S | F | TestAdmitCapacity, TestAdmitConcurrentCollisions | fixture item later |
| C-4.4-9 | The check for blocks runs after ticket verification and before collisions are decided, so a blocked id never supersedes a connection | S | W | conformance: TestBlocks; TestE2EBlockedReconnectCannotEvict | closed |
| C-4.4-10 | A connection with no entities uses its client id like any other, and collides on it | S | W | conformance: TestSupersession; TestAdmitObserverCollision | closed |

### Core §4.5

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-4.5-1 | Every connection presents a full config. A ticket remains valid for reconnection until `exp` | S | W | conformance: TestTicketReuseAndSubset | closed |
| C-4.5-2 | Continuity exists only in the state cursor. Media tracks carry none | S, C | W | conformance: TestSinkIdsAcrossChurn, TestUplinkObserver; covered by C-5.2 and C-6.6 | closed |

### Core §4.6

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-4.6-1 | Rejection is a session close carrying a code and reason on both transports | S | W | conformance: TestRejectionCodes; TestWTRejectionCarriesCode | closed |
| C-4.6-2 | Codes fit 32 bits and sit in the LASA range | B | W | conformance: TestBlocks, TestRejectionCodes, TestSupersession; 'MOQ error code tables' (TS) | closed |
| C-4.6-3 | Correctness MUST ride the code alone. A client MUST NOT require parsing the reason | C | W |  | client harness later |
| C-4.6-4 | Each code is emitted for its tabled cause and no other | S | W | TestE2E* (partial) | hostile client later |
| C-4.6-5 | `0x1A5A03` MUST NOT be reused | S | X |  | inspection |
| C-4.6-6 | The blocked reason SHOULD carry the block expiry | S | W | conformance: TestBlockReasonExpiry | closed |
| C-4.6-7 | An established session is closed with `0x1A5A06`, `0x1A5A0A` or `0x1A5A09` on live block, supersession or shutdown | S | W, F | conformance: TestBlocks, TestShutdownCode, TestSupersession; TestE2EBlockedWhileLiveCarriesCode, TestE2EShutdownSeversWithCode | closed |
| C-4.6-8 | A session ending for any other reason carries no LASA code | S | X |  | inspection |
| C-4.6-9 | After `0x1A5A09` the client MAY reconnect later | C | X |  | inspection |

### Core §5.1

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-5.1-1 | Group id increments by exactly one per packet, object id is 0, no gaps. Pose-only packets increment too | C, S | W | conformance: TestSinkContinuity, TestUplinkObserver | closed |
| C-5.1-2 | Sink tracks are continuous at 200 packets per second regardless of content | S | W | conformance: TestSinkContinuity | closed |
| C-5.1-3 | `offset = 3` MUST mean exactly 15 ms | B | X | follows from C-5.1-1 | inspection |
| C-5.1-4 | Every fixed-width field is little-endian. Varints are RFC 9000 | B | W | golden vectors | golden vectors |
| C-5.1-5 | Flags bit assignments are as tabled | B | W | golden vectors | golden vectors |
| C-5.1-6 | Reserved bits MUST be zero on emission | C, S | W | conformance: TestUplinkObserver | closed |
| C-5.1-7 | A receiver MUST discard packets with unknown bits set | C, S | W | TestAudioDiscardRule, TestDepacketizerMalformedDiscard | hostile client later |
| C-5.1-8 | Bit 2 clear with a nonzero offset is discarded | C, S | W | TestAudioDiscardRule | hostile client later |
| C-5.1-9 | Bit 2 set with a zero offset is discarded | C, S | W | TestAudioDiscardRule | hostile client later |
| C-5.1-10 | Pose is 18 bytes, f32 xyz then int16 yaw pitch roll at ±π/32767 | B | W | TestPoseGoldenEncode, TestPoseGoldenDecode, TestPoseAngleClamp | golden vectors |
| C-5.1-11 | The mono-object pose is the freshest at assembly time | C | X |  | inspection |
| C-5.1-12 | With the redundancy bit set, a u16 length prefix precedes the primary and a full copy of frame `offset` ago follows. Without it, no prefix | B | W | conformance: TestUplinkObserver; TestMonoObjectGolden, TestUplinkRedundancyContinuousAudio | closed |
| C-5.1-13 | The referenced packet MUST be audio-bearing | C, S | W | conformance: TestUplinkObserver; TestUplinkRedundancyPoseOnlyReference | closed |
| C-5.1-14 | The uplink carries no timestamps | C | W | conformance: TestUplinkObserver | closed |
| C-5.1-15 | Sink ts is u64 unix microseconds of the first sample when bit 6 is set, emitted on start and about once per second, and `ts(seq)` is linear at 5 ms | S | W | conformance: TestSinkContinuity; TestSinkGolden | closed |
| C-5.1-16 | The ts anchor is per track instance and re-established after reconnect | S | W | conformance: TestSinkIdsAcrossChurn | closed |
| C-5.1-17 | A receiver MUST NOT use sink timestamps to schedule, align or drop audio. Playout is governed by the jitter buffer on fill alone, with no shared clock or presentation timestamp | C | X |  | inspection |

### Core §5.2

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-5.2-1 | A reconnect on the uplink is a new track instance and group ids restart at 0 | C | W | conformance: TestUplinkObserver | closed |
| C-5.2-2 | Sink ids start at 0 when rendering starts and run across subscriber churn. A joining subscription attaches at the current id | S | W | conformance: TestSinkIdsAcrossChurn | closed |
| C-5.2-3 | All receiver state for a track belongs to one subscription to it and is reset with that subscription, never carried to the next | C, S | W |  | client harness later |
| C-5.2-4 | On a lockstep connection every member emits at every frame (flags `0x00` when it has nothing), the counters never diverge, and all restart at 0 together | C | W | conformance: TestUplinkLockstep | closed |

### Core §5.3

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-5.3-1 | The three layouts are as given, and every section after flags is present if and only if its bit says so | B | W | golden vectors | golden vectors |
| C-5.3-2 | A mono-object packet carries one 5 ms mono Opus frame at 48 kHz. Flags `0x00` is legal and advances the sequence | B | W | conformance: TestUplinkObserver | closed |
| C-5.3-3 | A binaural packet carries one 5 ms stereo Opus frame | S | W |  | acoustic harness later |
| C-5.3-4 | `ambi2` is 9 and `ambi3` is 16 uncoupled mono streams in one RFC 7845 multistream packet, ACN order, SN3D | S | W | conformance: TestSinkOfferingAtOrder3; TestE2EAmbi3AtOrder3 | closed |

### Core §6.1

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-6.1-1 | Two operations, `set` and `clear`. Values are opaque, at most 64 KiB | S | W | TestSilentDrops | hostile client later |
| C-6.1-2 | Every op gets a seq from one monotonic incrementing run | S | W | conformance: TestSeqAndFlatStore | closed |
| C-6.1-3 | *Retired 2026-12-08*, MUST NOT be reused (formerly: group op count capped, an over-cap group dropped whole) | S | X |  | inspection |
| C-6.1-4 | The store is flat. Clearing a parent removes nothing | S | W | conformance: TestSeqAndFlatStore | closed |
| C-6.1-5 | Clients MUST ignore an op whose seq is at or below the current one for that key | C | W | TestResurrectionGuard, store.test.ts | client harness later |
| C-6.1-6 | Each op of a group is judged alone. A refused op is dropped and the other ops of the group are applied | S | W | conformance: TestGroupIsNotATransaction; TestGroupRefusedOpDroppedAlone | closed |
| C-6.1-7 | A group is never refused for its size. The Space MAY deliver a written group as several consecutive groups | S | W | conformance: TestGroupIsNotATransaction; TestClientGroupOverCapIsSplit, TestServerWriteCaps | closed |

### Core §6.2

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-6.2-1 | Upstream ops carry no seq. The Space assigns on acceptance | B | W | conformance: TestSeqAndFlatStore; 'upstream ops without seq' (TS) | closed |
| C-6.2-2 | An accepted op is echoed with its seq on the writer's own state sink | S | W | conformance: TestStateEchoAndReconnect; TestEchoCorners | closed |
| C-6.2-3 | Silent drop on parse failure | S | W | TestSilentDrops | hostile client later |
| C-6.2-4 | Silent drop on key grammar or 512-byte violation | S | W | TestSilentDrops | hostile client later |
| C-6.2-5 | Silent drop on value over 64 KiB | S | W | TestSilentDrops | hostile client later |
| C-6.2-6 | *Retired 2026-12-08*, MUST NOT be reused (formerly: silent drop on group over cap) | S | X |  | inspection |
| C-6.2-7 | Silent drop when denied by role or permission rules | S | W | TestSilentDrops | hostile client later |
| C-6.2-8 | Silent drop when the op arrives after the sweep of its connection has begun. Writes of a superseded connection still in transit are never applied for the connection that replaces it | S | W | TestSweptGenerationWriteDropped | hostile client later |
| C-6.2-9 | A write under a `set` or `clear` grant without `read` is applied and its echo dropped | S | W | TestEchoCorners | hostile client later |
| C-6.2-10 | A write outside the subscribed prefixes produces no echo on that connection | S | W | TestOutOfScopeAdvancesLiveFrontier | hostile client later |
| C-6.2-11 | Clients SHOULD subscribe to what they write | C | X |  | inspection |
| C-6.2-12 | Silent drop when the key matches no write grant | S | W | TestSilentDrops | hostile client later |
| C-6.2-13 | A Space SHOULD record a warning for each op it drops, for the operator | S | X | TestSilentDrops, TestGroupRefusedOpDroppedAlone | inspection |

### Core §6.3

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-6.3-1 | A client holds exactly one state subscription with prefixes fixed at subscribe time | S | W |  | raw layer later |
| C-6.3-2 | A key matching several prefixes is delivered once | S | W |  | raw layer later |
| C-6.3-3 | `[""]` subscribes to everything. An empty set is a protocol error | S | W | TestSubscribeParamsRejects | hostile client later |
| C-6.3-4 | Filtering is plain string prefix, so `foo` matches `foobar` | S | W |  | hostile client later |

### Core §6.4

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-6.4-1 | Both directions are filtered through one merged rule set | S | W | conformance: TestRulesUnion | closed |
| C-6.4-2 | Access scopes match exact key or dot-extended prefix, with a trailing dot stripped | S | W | TestScopeMatches | hostile client later |
| C-6.4-3 | The empty scope is the universal grant | S | W | TestScopeMatches | hostile client later |
| C-6.4-4 | A `*` segment matches exactly one identifier segment | S | W | TestScopeMatches | hostile client later |
| C-6.4-5 | Wildcards are legal only in rules that the Space expands. Ticket permissions remain literal | S | W |  | hostile client later |

### Core §6.5

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-6.5-1 | On subscribe the Space answers with exactly one of delta or snapshot | S | W |  | raw layer later |
| C-6.5-2 | A delta carries only the latest op per in-scope key with seq above the cursor, compacted, groups not preserved | S | W | conformance: TestStateEchoAndReconnect; TestSimReconnectDelta | closed |
| C-6.5-3 | A snapshot carries per-key seqs and never contains tombstones | S | W |  | raw layer later |
| C-6.5-4 | On snapshot the client discards its local store across subscribed prefixes and adopts it | C | W | TestSnapshotDeletionRule | client harness later |
| C-6.5-5 | The Space MUST snapshot when it cannot prove a delta complete, and MAY otherwise | S | W | TestCatchUpNeverLeaksPastH | raw layer later |
| C-6.5-6 | Every catch-up closes with a frontier carrying an explicit `(epoch, seq)`, inclusive | S | W | TestEmptyDeltaYieldsFrontier | raw layer later |
| C-6.5-7 | Frontiers are emitted periodically during live operation | S | W |  | raw layer later |
| C-6.5-8 | Delivery is live-first. Live ops flow immediately and catch-up streams alongside, uncoordinated | S | W |  | raw layer later |
| C-6.5-9 | Client rule 1: apply live ops under per-key dedup | C | W | store.test.ts | client harness later |
| C-6.5-10 | Client rule 2: apply a catch-up entry only if its seq exceeds the local per-key seq | C | W | store.test.ts | client harness later |
| C-6.5-11 | Client rule 3: when a snapshot completes, delete in-scope local keys absent from it with seq at or below the cut. Absence from a delta means unchanged | C | W | TestSnapshotDeletionRule | client harness later |

### Core §6.6

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-6.6-1 | The cursor `(epoch, seq, set-hash)` is persisted atomically and never ahead of the persisted store | C | X | TestPersistRoundTrip | inspection |
| C-6.6-2 | A client that does not persist its store MUST NOT persist a cursor | C | W |  | client harness later |
| C-6.6-3 | No cursor is persisted before the first catch-up frontier has been applied | C | W | conformance: TestStateEchoAndReconnect; TestCursorNotBeforeFirstCatchUpFrontier | closed |
| C-6.6-4 | Epoch is 8 opaque bytes compared for equality. The Space makes a new one whenever continuity is unprovable | S | F | TestEpochChange, TestSimCrashMidCatchUp | fixture item later |
| C-6.6-5 | Set-hash is SHA-256 over the canonical prefix encoding | B | W | TestSetHashDefinition | hostile client later |
| C-6.6-6 | With frontiers on both paths the client persists the maximum seq per epoch | C | W |  | client harness later |
| C-6.6-7 | Tombstones are flushed after a TTL. Neither TTL nor watermark is advertised, and clients handle either response | S, C | F | TestGCFlushMovesWatermark | fixture item later |
| C-6.6-8 | Gate 1: epoch mismatch snapshots | S | F | TestEpochAndSetHashGates | fixture item later |
| C-6.6-9 | Gate 2: set-hash mismatch snapshots | S | W | TestEpochAndSetHashGates | hostile client later |
| C-6.6-10 | Gate 3: seq below the watermark snapshots | S | F | TestGCFlushMovesWatermark | fixture item later |
| C-6.6-11 | Gate 4: unprovable visibility since the cursor snapshots | S | W | TestGate4RulesHash | hostile client later |
| C-6.6-12 | Gate 5: seq ahead of head at the same epoch snapshots | S | W | TestGateSemantics | hostile client later |
| C-6.6-13 | Gate 6: otherwise delta, or snapshot at discretion | S | W | TestGateSemantics | hostile client later |
| C-6.6-14 | A fresh client presents nothing and lands on snapshot | S | W | TestSimFreshSyncAndLive | raw layer later |
| C-6.6-15 | A mid-session visibility change terminates the state subscription via MoQ termination, keeping session and audio up | S | F | TestLaggedTerminatesSubscriptionOnly (related) | fixture item later |
| C-6.6-16 | After such termination the client re-subscribes and hits the gate | C | W |  | client harness later |
| C-6.6-17 | Global rule-set changes MAY be an epoch bump plus termination of all state subscriptions | S | X |  | inspection |

### Core §6.7

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-6.7-1 | The subscribe parameter is KVP `0x1A5A3` with the given layout | B | W | TestSubscribeParamsGolden | hostile client later |
| C-6.7-2 | Every varint in the parameter MUST be minimal | C | W | TestSubscribeParamsRejects | hostile client later |
| C-6.7-3 | A Space MUST reject a non-canonical prefix set (duplicated, unsorted, non-minimal) or a non-minimal cursor seq | S | W | TestSubscribeParamsRejects, TestCanonicalPrefixes | hostile client later |
| C-6.7-4 | A fresh client sends flags 0 and omits the cursor block | C | W |  | client harness later |
| C-6.7-5 | Message encodings for `set`, `clear`, `group`, `frontier`, `begin` are as given, and groups do not nest | B | W | TestStateGolden, TestStateParseRejects | hostile client later |
| C-6.7-6 | Implementations MUST select the layout by track direction | B | W | TestStateDirectionMatters | hostile client later |
| C-6.7-7 | `begin` opens a catch-up closed by a `frontier`, and snapshot entries are `set`s with seqs | S | W |  | hostile client later |
| C-6.7-8 | The Space SHOULD preserve a written group's boundaries in live delivery and never in catch-up | S | W | TestGroupDeliveredWhole | raw layer later |
| C-6.7-9 | Clients MUST NOT depend on group boundaries | C | W |  | client harness later |
| C-6.7-10 | Each subscription instance is a fresh MoQ group. Subgroup 0 carries live ops and periodic frontiers, subgroup 1 the catch-up. Object ids increment within each subgroup | S | W | 'catch-up ordering errors' (TS) | hostile client later |
| C-6.7-11 | The source track is one group, one subgroup, ordered ops | C | W |  | client harness later |
| C-6.7-12 | The subgroup id identifies the path, and a client MAY depend on that | C | X |  | inspection |

### Core §7

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-7-1 | Presence datagrams are group-per-packet, object 0, incrementing by one | S | W | conformance: TestPresence; TestE2EPresence | closed |
| C-7-2 | Flags bit 0 marks a keyframe. Other bits are MBZ with the discard rule | S, C | W | TestPresenceRejects | hostile client later |
| C-7-3 | Delta and keyframe layouts are as given | B | W | conformance: TestPresence; TestPresenceDeltaGolden, TestPresenceKeyframeGolden | closed |
| C-7-4 | `kflags` bit 0 is head-frame, bits 1 to 7 MBZ, keyframes only | B | W | TestRosterHeadFrameCarried | hostile client later |
| C-7-5 | Records parse to the end of the datagram. Loudness is u8 at −0.5 dB per step, 255 silence | B | W | TestLoudness, TestPresenceMultiRecordRoundTrip | golden vectors |
| C-7-6 | Indexes are defined by keyframes. A keyframe is one or more chunks, each with `first` | S, C | W | conformance: TestPresence; TestAuthorKeyframeChunking, TestRosterChunkedKeyframe | closed |
| C-7-7 | Generation increments only on membership change | S | W | conformance: TestPresenceGeneration | closed |
| C-7-8 | A delta whose gen does not match the last keyframe MUST be discarded | C | W | TestRosterStaleGenerationDiscarded | client harness later |
| C-7-9 | The Space SHOULD emit a keyframe immediately on membership change | S | W | conformance: TestPresenceGeneration | closed |
| C-7-10 | All per-index state resets on gen change | C | W | TestRosterGenerationChangeResets | client harness later |
| C-7-11 | Records are latest-wins by group id per index | C | W | TestRosterLatestWinsByGroupID, TestRosterLateKeyframeChunkDoesNotRewind | client harness later |
| C-7-12 | Departure is keyframe absence. Deltas never signal departure | S, C | W | conformance: TestPresence | closed |
| C-7-13 | An unknown index in a delta is ignored | C | W | TestRosterUnknownIndexIgnored | client harness later |
| C-7-14 | The index is never authoritative and may change across generations | C | X |  | inspection |
| C-7-15 | Head-frame entities appear on presence with the flag set | S | W | conformance: TestPresence | closed |

### Core §8

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-8-1 | The entity marker's value names its owning client and is readable by every participant | S | W | conformance: TestAdmissionKeysAndSweep | closed |

### Core §9

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| C-9-1 | Wire constants are as tabled (parameter keys, code range, 512, 65536, group cap, epoch width, frame) | B | W | covered piecewise above | golden vectors |

### Base profile §1

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| P-1-1 | Values under `lasa.` are UTF-8 JSON Boolean, String or Number | S | W |  | hostile client later |
| P-1-2 | Attrs flatten to dotted leaf paths. Arrays anywhere in attrs are invalid | S | W | TestAttrArraysRejected | hostile client later |

### Base profile §2

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| P-2-1 | Five roles exist. Absent or empty roles, and every unticketed connection, grant exactly `audience` | S | W | conformance: TestBlocks; TestDefaultRoles | closed |
| P-2-2 | A role name outside the five rejects with `0x1A5A01` | S | W | conformance: TestRejectionCodes; TestValidRoles | closed |
| P-2-3 | `audience` writes `attrs.*`, `mute.*`, `solo.*` on its own entities only | S | W | TestRulesFor, TestComposeAgainstProfileText | hostile client later |
| P-2-4 | `audience` reads `lasa.entity.` and `lasa.space.`, never `lasa.client.` | S | W | conformance: TestAdmissionKeysAndSweep; TestParseOpTable | closed |
| P-2-5 | `presenter` may carry ad-hoc entities in the config | S | W | conformance: TestRoles; TestAdHocPermitted | closed |
| P-2-6 | `moderator` writes `dof` on any entity, `space.entity.muted.*`, `space.client.blocked.*` | S | W | TestComposeAgainstProfileText | hostile client later |
| P-2-7 | `producer` writes the tabled `heard-in`, `hears`, `priority`, `render.*` and `space.*` keys on any entity | S | W | TestComposeAgainstProfileText | hostile client later |
| P-2-8 | `producer` may subscribe any entity's sink | S | W | conformance: TestRoles; TestSinkAllGrant, TestSinkAll | closed |
| P-2-9 | `admin` is the union of all four | S | W | conformance: TestRoles; TestComposeAgainstProfileText | closed |
| P-2-10 | An out-of-range value is accepted, echoed and delivered, then ignored by consumers | S | W, X |  | hostile client later |
| P-2-11 | Ticketed connections have no application-space access without `permissions`. Unticketed spaces are unrestricted there | S | W |  | hostile client later |
| P-2-12 | Ticket `permissions` may target `lasa.` prefixes as a fine-grained grant | S | W |  | hostile client later |

### Base profile §3

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| P-3-1 | Connection-scoped keys are swept with ordinary `clear` ops when the connection ends, immediately, with no grace period | S | W | conformance: TestAdmissionKeysAndSweep; TestE2EDepartureSweep | closed |
| P-3-2 | The Space SHOULD clear the existence marker first or in the same group | S | W | TestSweepMarkerFirstGroup | raw layer later |
| P-3-3 | Claim record presence equals connectedness | S | W | conformance: TestAdmissionKeysAndSweep | closed |
| P-3-4 | Space-scoped keys survive reconnects | S | W | conformance: TestSpaceScopedSurvives | closed |
| P-3-5 | A Space SHOULD durably persist `lasa.space.*` across restarts | S | F |  | fixture item later |

### Base profile §4

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| P-4-1 | Source is audible to sink if and only if they share at least one unmuted channel | S | W | server repo engine tests (acoustic harness later) | acoustic harness later |
| P-4-2 | Omitted or empty `heard-in` or `hears` becomes `["main"]`, materialised at admission | S | W | conformance: TestAdmissionKeysAndSweep | closed |
| P-4-3 | Gain composes multiplicatively with the highest channel gain, unset counting as identity | S | W | server repo engine tests (acoustic harness later) | acoustic harness later |
| P-4-4 | The lowest set channel attenuation replaces the source's, otherwise the source's applies | S | W | server repo engine tests (acoustic harness later) | acoustic harness later |

### Base profile §5

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| P-5-1 | `space.entity.muted` silences a source in every render and never the connection | S | W | acoustic harness later | acoustic harness later |
| P-5-2 | A `client.blocked` or `role.blocked` value of 0 never expires, otherwise until that unix-seconds time | S | W | conformance: TestBlocks; TestE2EBlockedAtConnect | closed |
| P-5-3 | Setting a block ends every connection that matches and is connected, with `0x1A5A06` | S | W | conformance: TestBlocks; TestE2EBlockedWhileLive | closed |
| P-5-4 | A block refuses admission to matching connections until it expires | S | W | conformance: TestBlocks; TestE2EBlockedAtConnect, TestE2ERoleBlockedAudienceDefault | closed |
| P-5-5 | Admin is unblockable, and `role.blocked.admin` has no effect | S | W | conformance: TestBlocks | closed |

### Base profile §6

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| P-6-1 | `lasa.client.{id}` is set at admission before the admission writes of any entity and swept when the connection ends, value `true` | S | W |  | inspection |
| P-6-2 | `lasa.client.{id}` is in no role's read scope and clients never receive it | S | W | conformance: TestAdmissionKeysAndSweep | closed |
| P-6-3 | Consumers MUST NOT depend on the client record beyond presence | C | X |  | inspection |
| P-6-4 | `lasa.entity.{id}` is written by the Space only, value the owning client id | S | W | conformance: TestAdmissionKeysAndSweep | closed |
| P-6-5 | All other keys under an entity prefix MUST be ignored while its marker is absent | C | W |  | client harness later |
| P-6-6 | `name` is written by the Space from config and immutable | S | W | conformance: TestStateEchoAndReconnect | closed |
| P-6-7 | `attrs.*` are owner-writable at runtime. `signed-attrs.*` come from the ticket and are immutable | S | W | conformance: TestAttrs | closed |
| P-6-8 | Admission always writes at least one `heard-in` and one `hears` key | S | W | conformance: TestAdmissionKeysAndSweep | closed |
| P-6-9 | `render.*` defaults and ranges are as tabled | S | X |  | inspection |
| P-6-10 | A head-frame entity's own sink subscription is refused | S | W | conformance: TestHeadFrameSinkRefused | closed |
| P-6-11 | Head-frame entities are absent from ambisonic sinks and render in binaural only | S | W | acoustic harness later | acoustic harness later |
| P-6-12 | `dof` is enforced when poses arrive, and presence reflects the enforced pose | S | W | conformance: TestPoseRules; head_test.go (server repo) | closed |
| P-6-13 | `initial-pose` is the entity's pose until the first accepted packet pose, and is never materialised into state | S | W | conformance: TestPoseRules | closed |
| P-6-14 | Mute is bidirectional, solo wins over mute, the moderation mute on the Space takes precedence over both | S | W | server repo engine tests (acoustic harness later) | acoustic harness later |
| P-6-15 | Mute and solo reset on reconnect | S | W | conformance: TestMuteResetOnReconnect; follows from P-3-1 | closed |

### Base profile §7

| Id | Assertion | Party | Obs | Tests | Triage |
|---|---|---|---|---|---|
| P-7-1 | All entities appear on presence, head-frame ones flagged | S | W | conformance: TestPresence | closed |
| P-7-2 | Loudness is post-`render.gain`, pre-attenuation, one per source | S | W | acoustic harness later | acoustic harness later |

## Totals

| Class | Count |
|---|---|
| Assertions | 229 |
| Space party (S alone or with another) | 174 |
| Client party (C alone or with another) | 50 |
| Wire-observable (W) | 200 |
| Needs fixture (F) | 10 |
| By inspection (X) | 21 |
| With a named test today | 177 |
| With no test found by name | 52 |

## Triage after the polite-client pass (2026-09-03)

| Triage | Count |
|---|---|
| closed | 99 |
| hostile client later | 55 |
| client harness later | 22 |
| inspection | 20 |
| raw layer later | 11 |
| acoustic harness later | 8 |
| fixture item later | 7 |
| golden vectors | 6 |
| with the lockstep implementation | 1 |

"Closed" means a test in this package tests the row from the
wire on the reference, both transports. "Raw layer later" rows need
the two state paths (begin, frontier, subgroup ids), which the polite
client hides but which are not refusals. "Golden vectors" rows are
codec layouts held byte-identical across Go and TypeScript by
`typescript/tests/vectors/lasa-wire.json`. "Hostile client later" rows
are refusals and codec rules that only a raw MoQ client can provoke.
"Client harness later" rows are client obligations the permissive
server tests. "Polite client, open" rows are obligations of the Space the
existing client could reach and nobody has written the test for yet.
