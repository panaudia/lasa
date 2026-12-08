# Conformance matrix: diagnostics

*Parked on 2026-12-08. This file holds everything `matrix.md` carried
for the diagnostics document (`lasa-diagnostics.md`, the two `debug`
tracks), which left the main branch ahead of its implementation.
`matrix_test.go` does not read this file. The columns and conventions
are those of `matrix.md`, plus the Debug column described below.*

There are two parts. The first is the Debug column that every table
in `matrix.md` used to carry, kept here as one table. The second is
the `D-*` rows, the diagnostics document's own assertions.

To restore both when the diagnostics document returns: move the `D-*`
sections back into `matrix.md`, put the Debug column back from the
table below, add the document to the file list in `matrix_test.go`,
and recount the totals.

## Debug corroboration of core and base profile rows

The Debug column named the debug-track event or sample that
corroborates an assertion. An assertion passes on its wire effect and
never on a debug message alone. Rows of `matrix.md` not listed here
had an empty Debug cell.

| Id | Assertion | Debug |
|---|---|---|
| C-3-2 | A Space MUST offer `binaural` and `ambi2` for every entity that has a sink | subscribe.rejected(no-such-track) |
| C-3-5 | A subscription to a sink that does not exist is refused | subscribe.rejected(no-such-track) |
| C-3.1-1 | The subscribe authorization table: owner (plus profile grants) for entity sinks, own client only for state sinks, anyone for presence, the space only for sources | subscribe.rejected(unauthorized) |
| C-3.1-2 | A client MAY announce only its own `source` namespaces. An out-of-binding subscribe or announce MUST be rejected | subscribe.rejected(unauthorized) |
| C-3.2-1 | The server renders a sink only while at least one subscription is active | sample entity.render |
| C-4.2-10 | A sender MUST NOT emit an offset exceeding the declaration (uplink) | sample entity.ingest discarded(offset-over-declaration) |
| C-5.1-7 | A receiver MUST discard packets with unknown bits set | sample entity.ingest discarded(reserved-bits) |
| C-5.1-8 | Bit 2 clear with a nonzero offset is discarded | sample entity.ingest discarded(offset-without-flag) |
| C-5.1-9 | Bit 2 set with a zero offset is discarded | sample entity.ingest discarded(zero-offset) |
| C-6.1-3 | Group op count is capped. An over-cap group is dropped whole, never partially applied | write.dropped(group-cap) |
| C-6.2-3 | Silent drop on parse failure | write.dropped(parse) |
| C-6.2-4 | Silent drop on key grammar or 512-byte violation | write.dropped(key) |
| C-6.2-5 | Silent drop on value over 64 KiB | write.dropped(value) |
| C-6.2-6 | Silent drop on group over cap | write.dropped(group-cap) |
| C-6.2-7 | Silent drop when denied by role or permission rules | write.dropped(denied) |
| C-6.2-8 | Silent drop when the op arrives after the disconnect sweep has begun. A superseded connection's in-flight writes are never applied for the successor | write.dropped(swept) |
| C-6.2-9 | A write under a `set` or `clear` grant without `read` is applied and its echo dropped | write.unechoed(no-read) |
| C-6.2-10 | A write outside the subscribed prefixes produces no echo on that connection | write.unechoed(out-of-scope) |
| C-6.2-12 | Silent drop when the key matches no write grant | write.dropped(no-grant) |
| C-6.3-3 | `[""]` subscribes to everything. An empty set is a protocol error | subscribe.rejected(empty-set) |
| C-6.5-1 | On subscribe the server answers with exactly one of delta or snapshot | sample subscription.state |
| C-6.5-5 | The server MUST snapshot when it cannot prove a delta complete, and MAY otherwise | sample subscription.state |
| C-6.6-8 | Gate 1: epoch mismatch snapshots | sample subscription.state gate=1 |
| C-6.6-9 | Gate 2: set-hash mismatch snapshots | sample subscription.state gate=2 |
| C-6.6-10 | Gate 3: seq below the watermark snapshots | sample subscription.state gate=3 |
| C-6.6-11 | Gate 4: unprovable visibility since the cursor snapshots | sample subscription.state gate=4 |
| C-6.6-12 | Gate 5: seq ahead of head at the same epoch snapshots | sample subscription.state gate=5 |
| C-6.6-13 | Gate 6: otherwise delta, or snapshot at discretion | sample subscription.state gate=6 |
| C-6.6-14 | A fresh client presents nothing and lands on snapshot | sample subscription.state gate=0 |
| C-6.6-15 | A mid-session visibility change terminates the state subscription via MoQ termination, keeping session and audio up | state.terminated(visibility-change) |
| C-6.7-3 | A server MUST reject a non-canonical prefix set (duplicated, unsorted, non-minimal) or a non-minimal cursor seq | subscribe.rejected(non-canonical) |
| P-2-1 | Five roles exist. Absent or empty roles, and every unticketed connection, grant exactly `audience` | sample session roles |
| P-2-3 | `audience` writes `attrs.*`, `mute.*`, `solo.*` on its own entities only | write.dropped(denied) |
| P-2-10 | An out-of-range value is accepted, echoed and delivered, then ignored by consumers | value.ignored(out-of-range) |
| P-4-2 | Omitted or empty `heard-in` or `hears` becomes `["main"]`, materialised at admission | sample session entities |
| P-6-8 | Admission always writes at least one `heard-in` and one `hears` key | sample session entities |
| P-6-10 | A head-frame entity's own sink subscription is refused | subscribe.rejected(no-such-track) |
| P-6-12 | `dof` is enforced at ingest, and presence reflects the enforced pose | sample entity.ingest pose-ignored |

## Diagnostics rows

### Diagnostics §1 Conventions

| Id | Assertion | Party | Obs | Debug | Tests | Triage |
|---|---|---|---|---|---|---|
| D-1-1 | Readers MUST ignore unknown kinds and unknown members | S, C | X |  |  | with the diagnostics implementation |
| D-1-2 | `detail` MUST NOT be parsed for program logic | S, C | X |  |  | with the diagnostics implementation |
| D-1-3 | Every scope is sampled on subscribe, then on change at most once per second, whole value each time | S, C | W |  |  | with the diagnostics implementation |
| D-1-4 | A publisher SHOULD bound debug buffering, drop rather than stall, and report losses as `debug.dropped` | S, C | W |  |  | with the diagnostics implementation |
| D-1-5 | A debug track MUST NOT alter its publisher's protocol behaviour | S, C | X |  |  | with the diagnostics implementation |

### Diagnostics §2 The Space's debug track

| Id | Assertion | Party | Obs | Debug | Tests | Triage |
|---|---|---|---|---|---|---|
| D-2-1 | A client MUST NOT depend on the debug track | C | X |  |  | with the diagnostics implementation |
| D-2-2 | The `debug` track is subscribable by the owning connection only | S | W | subscribe.rejected(unauthorized) |  | with the diagnostics implementation |
| D-2-3 | The debug subscribe carries no LASA SUBSCRIBE parameter | C | W |  |  | with the diagnostics implementation |
| D-2-4 | The track has no upstream half and carries no commands | S | X |  |  | with the diagnostics implementation |
| D-2-5 | One group per subscription instance, subgroup 0, object-ids incrementing by one, one JSON document per object | S | W |  |  | with the diagnostics implementation |
| D-2-6 | A debug subscription joins at live with no history beyond the opening samples | S | W |  |  | with the diagnostics implementation |
| D-2-7 | Event kinds, members and cause vocabularies are as tabled | S | W |  |  | with the diagnostics implementation |
| D-2-8 | One `write.dropped` per dropped message, `key` present whenever known | S | W |  |  | with the diagnostics implementation |
| D-2-9 | Sample scopes and members are as tabled, and a sample carries the whole value | S | W |  |  | with the diagnostics implementation |
| D-2-10 | On subscribe every existing scope is sampled, `session` first, before any event | S | W |  |  | with the diagnostics implementation |
| D-2-11 | Discard cause names are the §5.1 rules and the cursor epoch is sixteen lowercase hex characters | S | W |  |  | with the diagnostics implementation |
| D-2-12 | The track names only the connection's own inputs and entities | S | W |  |  | with the diagnostics implementation |
| D-2-13 | A Space offering the debug track reports resolved `heard-in` and `hears` in the `session` sample | S | W | sample session entities |  | with the diagnostics implementation |
| D-2-14 | A Space offering the debug track counts dof-ignored poses in the ingest sample | S | W | sample entity.ingest pose-ignored |  | with the diagnostics implementation |

### Diagnostics §3 The client's debug track

| Id | Assertion | Party | Obs | Debug | Tests | Triage |
|---|---|---|---|---|---|---|
| D-3-1 | A client MAY publish the client debug track. No Space behaviour depends on it and no client obligation is satisfied by it | C | X |  |  | with the diagnostics implementation |
| D-3-2 | The client track is subscribable by the Space only | C | W |  |  | with the diagnostics implementation |
| D-3-3 | A client publishes nothing on the track until the Space subscribes | C | W |  |  | with the diagnostics implementation |
| D-3-4 | One group per subscription instance, subgroup 0, object-ids incrementing by one, opening samples then live | C | W |  |  | with the diagnostics implementation |
| D-3-5 | Client sample scopes and members are as tabled | C | W |  |  | with the diagnostics implementation |
| D-3-6 | The store digest is SHA-256 over live entries sorted by key in the given encoding | C | W |  |  | with the diagnostics implementation |
| D-3-7 | Client discard cause names and the cursor epoch encoding are the server track's | C | W |  |  | with the diagnostics implementation |
| D-3-8 | `close.received` is the first event of the next subscription instance | C | W |  |  | with the diagnostics implementation |
| D-3-9 | A client reports the close code and never acts on the reason phrase | C | W, X |  |  | with the diagnostics implementation |
| D-3-10 | The client track narrates the publishing client's own state only | C | W |  |  | with the diagnostics implementation |
