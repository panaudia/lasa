# LASA Base Profile

*Draft 2, 2026-12-08. Companion to `lasa-core.md`.*

The base profile claims the reserved key prefix `lasa.`. It defines
three things: the standard keys, the roles, and how long each key
lasts. The three belong together. Keys are of no use without rules for
who may write them, and roles have nothing to govern without keys.

This profile is not optional. Every conforming Space implements it
(core §1.1). The core and the profile are not divided by feature. The
core is the mechanism, and the profile is the set of keys and their
meaning.

The mechanism that synchronises state does not interpret any key, and
it needs
nothing in this document in order to work. Whatever reads these keys
and acts on them is a consumer of the profile, and is not part of the
core mechanism. The mixer of the reference implementation is such a
consumer.

An entity definition carries the fields of this profile directly, in
the entity schema of the core (`schemata/entity.schema.json`). The
fields are `name`, `priority`, `heard-in`, `hears`, `frame`, `dof` and
`render` (core §4.2).

## Terms

Each term below has one meaning throughout. Terms that the core
defines have the meaning the core gives them. They include Space,
client, connection, entity, instantiate, own, present and in use.

- **Consumer**: any component that reads keys of this profile and acts
  on what they say. The Space is a consumer when it enforces a block.
  A renderer is a consumer when it applies a gain.
- **Source** and **sink**: an entity's source is what it publishes.
  Its sink, if it has one, is the rendered audio it receives (core
  §3).
- **Channel**: a named group that joins sources to sinks (§4).
- **Connection-scoped** and **space-scoped**: the two lifetimes of a
  key (§3).
- **Claim records**: the client key and the entity existence markers
  (§6). They are the records of which ids are in use (core §4.4).
- **Sweep**: the removal of a connection's connection-scoped keys when
  the connection ends (§3).

## 1. Value conventions

Every value under `lasa.` is UTF-8 text. It is one of three types,
Boolean, String or Number, and it is encoded as JSON encodes that
type. [P-1-1] The core's limit of 64 KiB on a value is far above
anything this profile needs.

#### Attrs

Attrs are flattened to dotted paths. Only objects are flattened.

- A nested attrs object in a Connection Config or in a Ticket becomes
  one key for each leaf, in the form `attrs.a.b = v`.
- A leaf is a Boolean, a String or a Number.
- An array is invalid anywhere in attrs.

These three rules are one assertion. [P-1-2] Arrays are excluded
because keys made from array indexes would bring
in rules about order, and errors when an array changed size, that a
flat store cannot handle. An application that needs a list encodes a
JSON array inside one String value.

An attribute name follows the identifier grammar of the core.

## 2. Roles

There are five roles: `admin`, `presenter`, `moderator`, `producer`
and `audience`.

#### Which roles a connection has

- A ticketed connection carries its roles in the ticket, in the
  `roles` member of the `lasa` claim.
- A ticket whose roles claim is absent or empty is granted exactly
  `audience`. Every unticketed connection is granted exactly
  `audience`. [P-2-1]

The core carries role names without interpreting them (core §4.3).
This profile gives them their meaning, and this profile refuses the
names it does not know. A ticket that carries a role name outside the
five above causes the connection to be rejected at admission, as an
invalid ticket (core §4.6, `0x1A5A01`). [P-2-2]

#### How roles become access rules

A role is a short name for a set of the core's access rules (core
§6.4). A connection's access is the union of two things: the rules of
its roles, given below, and the explicit grants in its ticket's
`permissions`.

Permissions may name any prefix, including a prefix under `lasa.`. A
ticket can in this way make a narrow grant without granting a whole
role. [P-2-12]

The scopes below match an exact key or a prefix extended by a dot, as
the core defines. A grant that applies to any entity is expanded into
scopes with `*` segments (core §6.4).

#### Rules about values

Some rules concern the value that is written, and not who may write
it. They are the allowed values of a key, and the protection of
`admin` in §5. These rules apply however the writer
obtained its write access.

Consumers apply these rules. The store does not. The store knows
nothing about this profile (core §6.1), so a write whose value is
outside the documented values of its key is accepted, echoed and
delivered like any other write. It has no effect. Consumers ignore it,
and the last value that did take effect remains in force. [P-2-10]

### audience

A connection with the `audience` role may write the keys below, when
`{entity-id}` is one of its own entities. [P-2-3]

- `lasa.entity.{entity-id}.attrs.{attr-name}` (set and clear)
- `lasa.entity.{entity-id}.mute.{other-entity-id}` (set and clear)
- `lasa.entity.{entity-id}.solo.{other-entity-id}` (set and clear)

It reads `lasa.entity.` and `lasa.space.`. These are the keys meant
for participants. `lasa.client.` is deliberately left out. [P-2-4] The
claim records (§6) are for the Space to consume, and a client learns
about other participants from the entity keys and from presence.

Nothing in these keys is secret, and that includes client ids (core
§8). The value of an entity's marker names its owner. Names and attrs
exist to be shown to other participants. A user who has been muted
should be able to see it.

### presenter

A `presenter` has everything that `audience` has. It also has one
privilege at admission: a presenter's ticket allows the Connection
Config to carry ad-hoc entity definitions directly (core §4.2).
[P-2-5]

### moderator

A `moderator` has everything that `audience` has. It may also write
the keys below. [P-2-6]

- `lasa.entity.{entity-id}.dof` (set and clear, any entity)
- `lasa.space.entity.muted.{entity-id}` (set and clear)
- `lasa.space.client.blocked.{client-id}` (set and clear)

### producer

A `producer` has everything that `audience` has. It may also write the
keys below. [P-2-7]

- `lasa.entity.{entity-id}.heard-in.{channel-name}` (set and clear)
- `lasa.entity.{entity-id}.hears.{channel-name}` (set and clear)
- `lasa.entity.{entity-id}.priority` (set and clear)
- `lasa.entity.{entity-id}.render.gain` (set and clear)
- `lasa.entity.{entity-id}.render.attenuation` (set and clear)
- `lasa.entity.{entity-id}.render.size` (set and clear)
- `lasa.entity.{entity-id}.render.directivity` (set and clear)
- `lasa.space.role.blocked.{role-name}` (set and clear)
- `lasa.space.channel.muted.{channel-name}` (set and clear)
- `lasa.space.channel.gain.{channel-name}` (set and clear)
- `lasa.space.channel.attenuation.{channel-name}` (set and clear)

A producer's writes may target any entity. The role is for the person
who controls the mix. Its entity grants are not limited to the
connection's own entities, as those of `audience` are.

For the `render.*` keys and for the channel overrides, a `clear`
returns the key to its documented default. An absent key means the
default.

A producer may also subscribe to the sink tracks of any entity. It
then hears the Space exactly as that entity hears it (the privacy
statement in core §3.1). The grant exists because a person who
controls the mix needs to check what listeners hear. [P-2-8]

Sink formats are not restricted by role (core §3). A connection that
may subscribe to a sink may take it in any format that the Space
offers.

### admin

An `admin` has the union of the other four roles. That union includes
the producer's grant to subscribe to any sink. It also has one grant
that belongs to none of the four: an admin cannot be blocked (§5).
[P-2-9]

### Application space

Application space is every key that does not begin with `lasa.`.

- A ticketed connection has no access to application space unless its
  ticket's `permissions` grant it.
- In an unticketed Space, access to application space is unrestricted.
  This is consistent with the weakness of that mode (core §8).

Both rules are one assertion. [P-2-11]

## 3. Key lifetime

A key is either **connection-scoped** or **space-scoped**. §6 marks
each key as one or the other.

#### Connection-scoped keys

When a connection ends, the Space removes its connection-scoped keys.
This removal is the **sweep**.

- The Space sweeps with ordinary `clear` ops. They are given seqs,
  grouped, compacted and recorded as tombstones like any other write.
  Nothing on the wire marks an op as part of a sweep.
- A sweep runs when the connection ends, immediately. There is no
  grace period. [P-3-1]
- The Space SHOULD clear the entity existence marker first, or in the
  same group as the rest of the sweep. A reader that sees the sweep
  partly done is then covered by the rule that keys are ignored while
  the marker is absent (§6). [P-3-2]

The claim records are the client key and the entity existence markers
(§6). They are the authority for which ids are in use (core §4.4). A
claim record must therefore exist exactly while its connection is
connected. [P-3-3]

When a connection is superseded (core §4.4), the core's rule about
order applies. The sweep of the superseded connection is completed or
cancelled before the admission writes of the connection that replaces
it.

#### Space-scoped keys

A space-scoped key survives reconnects. Moderation depends on this.
[P-3-4] A personal mute is
reset with the connection, but a client cannot escape a mute or a
block set on the Space by reconnecting.

#### A known weakness

A space-scoped key is meant to last indefinitely, but it is held in a
store that is expected to be lost on occasion. The core's epochs exist
for that case. A restart, or a restore to an earlier state, can
therefore remove a block without anyone having cleared it. A Space
SHOULD persist `lasa.space.*` durably across restarts. [P-3-5]

## 4. Channels

Named **channels** join sources to sinks. A source S is audible to a
sink K if and only if S and K share at least one channel that is not
muted. [P-4-1]

#### Membership

An entity's memberships have a direction.

- `heard-in` lists the channels in which the entity's source is heard.
- `hears` lists the channels that the entity's sink listens to.

An entity whose config omits `heard-in`, or gives it as an empty
array, gets `["main"]`. The same applies to `hears`. [P-4-2]

Membership is resolved once, at admission, and every admitted entity
holds at least one channel. A config cannot make an entity silent by
declaration, because a source that sends a signal is audible
somewhere.

#### Render overrides on a channel

A channel may carry render overrides. They are optional, and they are
resolved for each pair of one source and one sink.

- A muted channel takes no part in the resolution.
- Among the unmuted channels that the pair shares, the highest channel
  gain is used. A channel with no gain set counts as 1.0.
- Among the same channels, the lowest channel attenuation that is set
  is used.

The two values that result are then combined with the source's own
`render.*` values, as follows.

**Gain is multiplied.** The effective gain is the source's
`render.gain` multiplied by the channel gain chosen above. Every gain
in this profile multiplies amplitude (§6).

- A channel with no gain set has a gain of 1.0. The default therefore
  changes nothing, and the balance between entities in a channel is
  kept when the whole channel is made louder or quieter.
- When some of the pair's shared unmuted channels have a gain set and
  others do not, the ones without take part at 1.0. A shared channel
  with no gain set therefore keeps the pair's channel gain at 1.0, and
  a lower gain on another channel cannot reduce it. The channel in
  which the pair is most audible decides.
- The result of the multiplication may be outside the range 0 to 3.0
  that each key has alone. What to do about headroom is for the
  renderer to decide. [P-4-3]

**Attenuation is replaced when it is set.** If at least one of the
pair's shared unmuted channels sets `channel.attenuation`, the lowest
such value replaces the source's `render.attenuation`. Otherwise the
source's own value applies unchanged.

- Not set is the default, and it is not a number.
- A channel with no attenuation set makes no rule about how level
  falls with distance. [P-4-4]

Membership is by pair, so the effective gain and the effective
attenuation belong to the pair of source and sink. One source may
correctly be rendered louder, or with a different fall of level over
distance, for listeners in one channel than for listeners in another.

## 5. Moderation

#### Muting an entity

`lasa.space.entity.muted.{entity-id}` silences the entity's source in
every render. It affects rendering only. It never affects the
connection. [P-5-1]

#### Blocking

There is no separate operation for removing a connection. The blocked
keys do both jobs. Setting `lasa.space.client.blocked.{client-id}` or
`lasa.space.role.blocked.{role-name}` has two effects.

- It ends every connection that matches and is connected now. [P-5-3]
- It refuses admission to matching connections until the block
  expires. [P-5-4]

The value gives the expiry. A value of 0 means that the block never
expires. Any other value is a time in Unix seconds, and the block
lasts until that time. [P-5-2] To remove a connection for a short
time, set a block with an expiry soon after.

The Space enforces a block, and in doing so it acts as a consumer of
this profile. At admission the check runs after the ticket is verified
and before entities are admitted (core §4.4, and core §4.6 for the
code, `0x1A5A06`).

#### An admin cannot be blocked

A connection whose ticket carries `admin` is unaffected by every
block. This covers `client.blocked` entries and role blocks alike, and
it includes blocks that name the connection's other roles. No block
refuses such a connection at admission, and no block ends it while it
is connected.

In addition, setting `lasa.space.role.blocked.admin` has no effect at
all. It is stored and delivered, and every consumer ignores it, as for
any value outside the documented values (§2).

The two paragraphs above are one assertion. [P-5-5]

These rules guarantee that any state of blocks can be undone from
within the protocol. An admin can always connect and clear the blocks.

## 6. Key vocabulary

### Connection-scoped

| Key | Values | Written by |
|---|---|---|
| `lasa.client.{id}` | `true` | Space only |
| `lasa.entity.{id}` | String: owning client id | Space only |
| `lasa.entity.{id}.name` | String | Space, from config, immutable |
| `lasa.entity.{id}.attrs.{attr}` | any §1 type | config, then owner at runtime |
| `lasa.entity.{id}.signed-attrs.{attr}` | any §1 type | Space, from ticket, immutable |
| `lasa.entity.{id}.heard-in.{channel}` | `true` | config, then `producer` |
| `lasa.entity.{id}.hears.{channel}` | `true` | config, then `producer` |
| `lasa.entity.{id}.priority` | `true` | config, then `producer` |
| `lasa.entity.{id}.render.gain` | Number 0.0–3.0 | config, then `producer` |
| `lasa.entity.{id}.render.attenuation` | Number 0.0–3.0 | config, then `producer` |
| `lasa.entity.{id}.render.size` | Number ≥ 0.0 | config, then `producer` |
| `lasa.entity.{id}.render.directivity` | Number 0.0–1.0 | config, then `producer` |
| `lasa.entity.{id}.frame` | `"world"` \| `"head"` | config only |
| `lasa.entity.{id}.dof` | 0 \| 3 \| 6 | config, then `moderator` |
| `lasa.entity.{id}.mute.{other-id}` | `true` | owner |
| `lasa.entity.{id}.solo.{other-id}` | `true` | owner |

### Space-scoped

| Key | Values | Written by |
|---|---|---|
| `lasa.space.entity.muted.{entity-id}` | `true` | `moderator` |
| `lasa.space.client.blocked.{client-id}` | Number ≥ 0 | `moderator` |
| `lasa.space.role.blocked.{role-name}` | Number ≥ 0 | `producer` |
| `lasa.space.channel.muted.{channel-name}` | `true` | `producer` |
| `lasa.space.channel.gain.{channel-name}` | Number 0–3.0, absent = 1.0 (identity) | `producer` |
| `lasa.space.channel.attenuation.{channel-name}` | Number 0–3.0, absent = no override | `producer` |

### Semantics

#### `lasa.client.{id}`

This key is the claim record of a client. It exists if and only if a
connection is currently using this client id (core §4.4). The Space
sets it at admission, before the admission writes of any entity, and
sweeps it immediately when the connection ends (§3). The value is
`true`, which is deliberately minimal. [P-6-1]

- A consumer MUST NOT depend on the key for anything except that it
  exists. The value can then be extended later. [P-6-3]
- The key is in the read scope of no role (§2). Consumers inside the
  Space, such as entry points and the check for blocks, read it
  through observers. A client never receives it. [P-6-2]

#### `lasa.entity.{id}`

This key is the existence marker of an entity, and its claim record.

- Only the Space sets it and clears it, when the entity's connection
  is made and when it ends. [P-6-4]
- Its value is the owning client id. That is the client whose
  connection instantiated the entity. Ownership can therefore be read
  wherever the entity can be seen. This visibility is a deliberate
  choice (core §8). A consumer that needs only to know that the entity
  exists treats the value as opaque.
- While this key is absent, every other key under the entity's prefix
  MUST be ignored. This rule is what makes the sweep safe while it is
  in progress (§3). [P-6-5]

#### `name`

A label for people to read. It need not be unique. It comes from the
config or from the ticket's definition. [P-6-6]

#### `attrs.{attr}` and `signed-attrs.{attr}`

Arbitrary values attached to the entity. LASA makes no use of them. It
forwards them to other clients.

- `attrs` come from the config or from the Setup. The owner may write
  them at run time.
- `signed-attrs` come from inside the signed ticket, which is a
  different guarantee of who authored them. They are immutable.
  [P-6-7]

Both are flattened as §1 describes.

#### `heard-in.{channel}` and `hears.{channel}`

The channels in which this entity is heard, and the channels that it
hears. The defaults are those of §4, and they are applied at
admission.

The Space writes the resulting membership into these keys. Where the
config omits a list or gives it empty, the Space writes `main`. While
the existence marker exists, the keys that exist are therefore exactly
the membership, and state needs no default rule of
its own. A consumer reads these keys as they stand and never applies
the default again. Admission always writes at least one. [P-6-8]

A `producer` can later clear the last key of a set. That is an act of
moderation at run time, and it leaves the entity inaudible.

#### `priority`

Marks this entity's source as important. Rendering should make every
effort to keep its accuracy and quality. Do not set it on every
entity, because that defeats its purpose.

#### `render.gain`

The gain multiplier of the source. An absent key means 1.0.

Gain multiplies amplitude. It is linear voltage gain, in which 0.5 is
−6 dB and 2.0 is +6 dB. This is the conventional reading in audio, and
it was fixed on 2026-08-04. It is multiplied with the channel gain,
for each pair (§4).

#### `render.attenuation`

The exponent of attenuation over distance. An absent key means 2.0.

- 0.0 keeps the source at the same level at every distance.
- 1.0 attenuates linearly.
- 2.0 is the natural inverse-square law.
- 3.0 falls off faster. This suits whispers and private conversation.

Fractional values have meaning. A value of 2.3 can feel more natural
than 2.0 in a virtual space. A channel attenuation that is set may
replace this value for a pair (§4).

#### `render.size`

The size of the source in metres. 0.0 is the default, and it is a
point source. How a renderer represents size is for the renderer to
decide.

#### `render.directivity`

Runs from 0.0 to 1.0. 0.0 is the default and is omnidirectional. 1.0
is the most directional. How a renderer interprets the value is for
the renderer to decide. [P-6-9]

#### `frame`

The reference frame of the entity's pose.

- `"world"` is the default. The pose is in the shared space.
- `"head"` places the source relative to the head of every listener.
  A sound that stays in the same place for each listener as that
  listener moves and turns is an example.

A head-frame entity appears on the presence track with the head-frame
flag set in its keyframe record (core §7). Its presence poses are
relative to the head, and are not positions in the shared space.

Two consequences were fixed on 2026-08-05.

- A head-frame entity is a source only. It has no position in the
  shared space, and nothing defines what it would hear. A subscription
  to the entity's sink tracks is refused. [P-6-10]
- A head-frame entity is absent from the ambisonic sink formats. Their
  sound fields are in the frame of the shared space, and cannot carry
  a source that is placed separately for each listener. It is rendered
  in `binaural` sinks only. [P-6-11]

#### `dof`

The entity's degrees of freedom.

- 6 is the default. The entity moves and turns freely.
- 3 turns in place.
- 0 is fixed.

A `clear` returns the key to the default, 6.

The Space enforces `dof` when poses arrive. For `dof` 3 it ignores the
position components of each arriving pose. For `dof` 0 it ignores the
whole pose, and the entity's pose is its initial pose. Presence shows
the pose as enforced, and never the pose as sent. [P-6-12]

#### Initial pose

This is a field of the config. It is not a state key.

The `initial-pose` of an entity definition places the entity when it
joins (core §4.2, with the coordinate conventions of core §5.1). The
entity's pose is the initial pose until the first accepted pose in a
packet replaces it. For `dof` 0 it remains the initial pose.

The Space uses the value at admission and never writes it into state.
[P-6-13] Presence carries the live position. A copy in state would be
out of date as soon as the entity moved.

#### `mute.{other}` and `solo.{other}`

Personal preferences of the owning entity. They are connection-scoped.

- **Mute works in both directions.** This was fixed on 2026-08-04.
  Muting an entity silences the pair both ways. The entity that mutes
  stops hearing the muted entity, and the muted entity stops hearing
  it. The word "mute" suggests slightly less than this, but it is what
  a user who mutes someone wants.
- **Solo** silences every entity except those that are soloed, and it
  does so for the listener that set it only. Solo takes precedence
  over personal mutes in both directions. An entity that is soloed is
  therefore audible to the listener that soloed it, even where a
  personal mute exists between them.
- **The moderation mute on the Space** (§5) takes precedence over
  both. No state of solo or personal mute makes a source audible when
  the Space has muted it.

The three rules above are one assertion. [P-6-14]

Both are reset on reconnect. [P-6-15] The client writes again what it
knows.

#### The space-scoped keys

`lasa.space.entity.muted`, `client.blocked`, `role.blocked` and
`channel.*` are described in §4 and §5.

## 7. Presence participation

Every entity appears on the presence track. A head-frame entity has
the head-frame flag set in its keyframe record, and its poses are
relative to the head (§6, `frame`). [P-7-1]

The loudness byte is the loudness of the source after `render.gain`
and before attenuation. Channel gains are left out, because they
differ for each pair (§4). Presence therefore carries one loudness for
each source, and not one for each pair. [P-7-2]
