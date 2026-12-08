# Conformance matrix: diagnostics rows

*Parked on 2026-12-08. These are the `D-*` rows that `matrix.md`
carried for `lasa-diagnostics.md`, removed from it when that document
left the main branch ahead of its implementation. `matrix_test.go`
does not read this file. When the diagnostics document returns, move
these rows back into `matrix.md`, add the document to the test's file
list, and recount the totals there. The columns and conventions are
those of `matrix.md`.*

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
