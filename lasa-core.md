# LASA Core

*Draft 2, 2026-12-08. Companion to `lasa-base-profile.md`. LASA Core
defines the audio tracks and the data tracks that LASA uses, and how
MoQ carries them. It also defines the mechanism of LASA's distributed
state store. It does not define what the state means. The base profile
defines that.*

## Terms

Each term below has one meaning throughout.

- **Space**: the party that hosts the virtual acoustic environment
  and accepts connections. This document calls that party "the
  Space".
- **Client**: a program that connects to a Space.
- **Connection**: one MoQ session that a client has opened to a Space
  with one Connection Config (§4.1). One client id has one connection
  to a Space at a time (§4.4).
- **Entity**: a participant in the Space. An entity can publish audio
  and pose. An entity that has a sink can receive rendered audio (§3).
- **Instantiate**: a connection instantiates an entity when its
  Connection Config names the entity and the Space admits the
  connection (§4.2). A connection instantiates any number of entities,
  including none.
- **Own**: an entity is owned by the client id of the connection that
  instantiates it. A connection owns the entities of its client id.
- **Present**: an entity is present in a Space while the Space holds
  it as existing. In normal operation that is from the moment a
  connection instantiates it until that connection ends.
- **Binding**: the set of track tuples that the Space derives from a
  connection's Connection Config, and against which it checks the
  connection's subscriptions (§3.1, §4.1).
- **Issuer**: the party that signs tickets (§4.3).
- **Group id**: the group id of the MoQ object that carries a packet.
  On audio tracks and on the presence track it numbers the packets
  (§1.4, §5.1, §7).
- **Track instance**: one track within one MoQ session (§5.2).
- **Op**: one state operation, a `set` or a `clear` (§6.1). A `group`
  is a message that holds several ops.
- **Seq**: the sequence number that the state store assigns to an op
  (§6.1).
- **In scope**: a key is in scope for a subscription when it matches
  one of the subscription's prefixes (§6.3).
- **Visibility**: what a connection's access rules permit it to read
  (§6.4).

## 1. Introduction

A LASA **Space** is a virtual acoustic environment hosted on a server.
A **client** connects to a Space. It publishes audio and pose for one
or more **entities**, and it subscribes to audio that the Space
renders.

A client connects under a client id, and one client id has one
connection to a Space at a time. The connection instantiates entities,
and they belong to its client id. An entity is what the other
participants hear and see. A client is the program behind its
entities, and it has no position or sound of its own. A connection
may have no entities at all.

LASA has three families of audio format.

- **`mono-object`** is the input format. It is one mono Opus stream
  together with a pose, for each entity.
- **`ambi2`** and **`ambi3`** are output formats. They are the Space's
  rendering in 2nd and 3rd order ambisonics, with 9 and 16 channels,
  ACN channel order and SN3D normalisation.
- **`binaural`** is an output format. It is the Space's rendering in
  binaural stereo.

LASA also synchronises shared data between a Space and its clients, in
the manner of a game engine. It does this with a small key/value
**state store**. The Space assigns a sequence number to every change.
A client can resume a subscription from where it stopped. The Space
filters what each connection may read and write, by role and by
permission.

LASA is defined on MoQ only. It does not define a packet format that
is independent of the transport. MoQ provides the session, the
subscriptions and the identity of each track. Information that would
otherwise need a header field in every packet is carried by the
identity of the track. A client negotiates a format by subscribing to
the track of that format.

The MoQ version is draft 16 of MoQ Transport
(`draft-ietf-moq-transport-16`). Every MoQ message, parameter and term
in this document is the one that draft defines. That draft negotiates
the version outside the MoQ session, so a LASA connection names the
version with the token `moqt-16`. On raw QUIC the token is the ALPN.
On WebTransport it is the subprotocol that the client offers (§9).

### 1.1 Core and profiles

This document specifies the **core**: the media tracks and the
mechanism of the state store. It does not specify the keys that the
state store holds.

State keys that begin with the prefix **`lasa.`** belong to the **base
profile**, which the companion document `lasa-base-profile.md`
describes. The base profile defines the standard keys of LASA, the
roles, the rendering options and the permissions, among other things.
The base profile is not optional. Every conforming Space implements
it.

All other keys are available to applications, and an application can
define its own profile. An application profile adds keys alongside the
base profile. It does not replace the base profile.

There is no mechanism for discovering profiles, and there is no
registry of them. A client learns by other means which application
keys a Space uses.

### 1.2 Conformance language

The words MUST, MUST NOT, SHOULD and MAY have the meanings given in
RFC 2119. Material that is not normative appears in indented *Note*
blocks, and in the sections that say they are not normative.

### 1.3 Overview of a connection

This section is not normative. It describes one connection from start
to finish, so that the later sections can be read in context. Each
step names the section that specifies it.

```
Client                                        Space
  |                                             |
  |--- open QUIC or WebTransport, moqt-16 ----->|
  |--- CLIENT_SETUP with Connection Config ---->|
  |                                             |  admission
  |<-------------- SERVER_SETUP ----------------|  (or a close with a code)
  |                                             |
  |<-- subscribe mono-object, state source -----|
  |--- accept, with a track alias for each ---->|
  |=== mono-object packets ====================>|
  |--- state ops ------------------------------>|
  |                                             |
  |--- subscribe a sink format ---------------->|
  |<== sink packets ============================|
  |                                             |
  |--- subscribe state sink, with prefixes ---->|
  |<-- catch-up payload and live ops -----------|
  |                                             |
  |--- subscribe presence --------------------->|
  |<== presence packets ========================|
```

Single lines are messages and reliable streams. Double lines are
datagrams.

#### Before connecting

A client needs three things: the address of the Space, the space id
and a client id (§2). In a ticketed Space it also needs a ticket,
which an issuer has signed for that client id and that space id
(§4.3). The ticket can define the client's entities.

#### Opening the session

1. The client opens a MoQ session over raw QUIC or over WebTransport.
   It names the MoQ version with the token `moqt-16` (§1).
2. The client sends CLIENT_SETUP. This message carries the Connection
   Config, which states the client id, the ticket if there is one, and
   the entities that the connection instantiates (§4.1, §4.2).

#### Admission

3. The Space decides from that one message whether to admit the
   connection. It validates the config (§4.1). In a ticketed Space it
   verifies the ticket (§4.3). It works out which entities the
   connection instantiates (§4.2). It checks whether any of the
   connection's ids is already in use, and it may supersede an older
   connection or reject the new one (§4.4).
4. If the Space admits the connection, it completes SERVER_SETUP. If
   it does not, it closes the session with a code that gives the
   reason (§4.6).

The Space derives the connection's binding from the ids in the config.
It checks the connection's subscriptions against the binding from
then on (§3.1, §4.1).

#### Using the session

The activities below are independent. A client takes the ones it
needs, in any order. It may start or stop each subscription of its own
at any time (§3.2).

- **Publishing audio and pose.** The client does not ask to publish.
  As soon as the connection is admitted, the Space subscribes to the
  `mono-object` source track of each entity that the connection
  instantiates (§3, §3.3). The client accepts each subscription and
  can then send on that track. Each packet is for one 5 ms frame, and
  it carries audio, a pose, both or neither (§5).
- **Listening.** The client subscribes to the sink of one of its
  entities, in the format it wants: `binaural`, `ambi2` or `ambi3`
  (§3). The Space starts to render for that entity and sends 200
  packets per second until the last subscription ends (§3.2, §5).
- **Reading state.** The client subscribes to its own state sink
  track, and gives the key prefixes that it wants (§6.3). The Space
  sends each new op as it is accepted. Alongside those it sends one
  catch-up payload, which brings the client up to date (§6.5). A
  client that kept its store from an earlier connection presents a
  cursor, so that the Space can send only what the client is missing
  (§6.6).
- **Writing state.** The Space also subscribes to the `state` track in
  the client's source namespace when the connection is admitted
  (§3.3). The client accepts the subscription and publishes ops on
  that track. An op that the Space accepts returns to the client on
  its state sink, if the client's subscription and read access cover
  the key. That return is the only acknowledgement (§6.2).
- **Following presence.** The client subscribes to the presence track.
  The Space sends the poses and loudness of entities, for display
  (§7).

#### Ending

A session ends when the client closes it, when the transport fails,
on a protocol error, or when the Space closes it deliberately. The
Space closes a session deliberately for a block, a supersession or a
shutdown, and it gives a code in each case (§4.6).

When a connection ends, its entities leave the Space and their sink
tracks end (§3.2). The base profile removes the state keys that
belonged to the connection (base profile §3).

A client that connects again makes a new connection, with a full
Connection Config. Nothing continues from the earlier connection
except the state cursor (§4.5).

### 1.4 How LASA uses MoQ

This section is not normative. It lists each part of MoQ that LASA
uses and says what LASA uses it for. The sections cited give the
rules. LASA adds no framing of its own beneath MoQ: every LASA packet
is the payload of one MoQ object.

#### The MoQ object model

MoQ delivers **objects**. An object is a block of bytes. Each object
belongs to a **track**, and within the track it is addressed by a
**group id** and an **object id**. A track is named by a **namespace**,
which is a tuple of strings, and a **track name**, which is one string.

An object travels in one of two ways. It can be sent alone in a QUIC
datagram, which is unreliable and unordered. Or it can be sent on a
QUIC stream, which is reliable and ordered. Objects sent on streams
are further divided into **subgroups**, and each subgroup of a group
is one stream.

A party receives a track by subscribing to it. Once the publisher has
accepted the subscription, the track is referred to on the wire by a
short number, the **track alias**, in place of its full name.

#### What LASA uses each part for

| MoQ | Use in LASA | Section |
|---|---|---|
| Session | One connection. One client, one Connection Config | §4 |
| Version token | `moqt-16`, which selects draft 16 | §1 |
| CLIENT_SETUP parameter `0x1A5A1` | Carries the Connection Config | §4.1 |
| Session close code | Gives the reason for a rejection or a deliberate close | §4.6 |
| Namespace | Says whose track it is: an entity's, a client's or the Space's, and in which direction | §3 |
| Track name | Names the wire format of the track | §3 |
| SUBSCRIBE from the client | Starts a sink, the state sink or presence | §3.2, §6.3, §7 |
| SUBSCRIBE from the Space | Opens each source track of the client | §3.3 |
| SUBSCRIBE_OK and the track alias | Accepts a subscription and gives the number that marks its packets | §3.4 |
| REQUEST_ERROR | Refuses a subscription | §3.4 |
| SUBSCRIBE parameter `0x1A5A3` | Carries the prefixes and the cursor of a state subscription | §6.7 |
| PUBLISH_DONE | Ends a subscription from the publisher's side | §3.2, §3.4 |
| PUBLISH_NAMESPACE | Permitted for a client's own source namespaces. Never needed | §3.1, §3.3 |
| Datagram | Carries audio, pose and presence | §5, §7 |
| Stream | Carries state | §6.7 |

#### Group, subgroup and object on each track

LASA uses the group id, the subgroup id and the object id in two
different ways. Which way depends on how the track is delivered.

| Track | Delivery | Group id | Subgroup id | Object id |
|---|---|---|---|---|
| `mono-object` | datagram | The frame number. One group for each packet, increasing by one | not used | always 0 |
| `binaural`, `ambi2`, `ambi3` | datagram | The frame number, in the same way | not used | always 0 |
| `presence` | datagram | The packet number, increasing by one | not used | always 0 |
| `state`, sink | stream | One group for each subscription | 0 is the live path, 1 is the catch-up path | increases within each subgroup |
| `state`, source | stream | One group for the connection | one subgroup | in order |

On a datagram track, each packet is one object in a group of its own.
The group id therefore counts packets, and LASA uses it as the
sequence number. This is why no audio or presence payload contains a
sequence field (§5.1, §7). On an audio track one packet is one 5 ms
frame, so within one unbroken run the group id is also a measure of
time (§5.2).

On the state tracks the group id counts nothing. The order of ops
comes from the stream, and the position of an op in the history of
the store comes from its seq, which is a field in the payload (§6.1).

The group id in this document is always this MoQ group id. It is not
a field that LASA defines. Lockstep, for example, adds no
numbering of its own. It requires the source tracks of one connection
to use the same group id for the same capture frame (§4.2).

One name is used twice. The state protocol has a message called
`group`, which holds several ops that are applied together (§6.1). It
is not related to a MoQ group. In §6, "group" means that message
unless the text says "MoQ group".

## 2. Identifiers

One grammar governs every identifier that can appear inside a state
key or a namespace tuple. These identifiers are entity ids, client
ids, space ids, channel names, role names and attribute names.
[C-2-1]

```
identifier = [a-z0-9-]{1,128}     (lowercase alphanumeric + hyphen, 1–128 bytes)
```

An identifier contains no dots. An identifier inside a dotted key can
therefore always be separated from its neighbours. A lowercase UUID
fits the grammar. An issuer that cannot otherwise guarantee that ids
are unique within a space SHOULD create client ids and entity ids as
lowercase RFC 9562 UUIDs. [C-2-2] An implementation MUST NOT assume
that an identifier has any structure beyond the grammar. [C-2-3]

A state key is a sequence of the characters `[a-z0-9.-]`, and it is at
most 512 bytes long. [C-2-4]

The **space id** is an identifier that the deployment assigns. It is
the first element of every namespace tuple. A Ticket's `aud` claim
MUST equal it (§4.3). [C-2-5]

## 3. Tracks and namespaces

A track is identified in full by a MoQ pair: a namespace tuple and a
track name. There are three shapes of namespace tuple. [C-3-1]

- `(space, "entity", entity-id, direction)` carries per-entity media.
- `(space, "client", client-id, direction)` carries per-client state.
- `(space, "presence")` is the one space-wide broadcast.

`direction` is `source` or `sink`. It is always stated from the point
of view of the entity or the client. `source` is what the entity or
client sends, and `sink` is what it receives.

A track name is the name of a format. Each track name fixes one
complete wire format. A changed layout gets a new track name, and
never a version byte. A client negotiates a format by subscribing to
the track that has the format's name. There is no catalog, and there
is no negotiation inside the session. A new format is a new track
name, and adding one breaks nothing that exists.

| Tuple | Track name | Publisher | Subscriber | Delivery |
|---|---|---|---|---|
| `(space, "entity", e, "source")` | `mono-object` | client | Space | datagram |
| `(space, "entity", e, "sink")` | `binaural`, `ambi2`, `ambi3` | Space | client | datagram |
| `(space, "client", c, "source")` | `state` | client | Space | stream |
| `(space, "client", c, "sink")` | `state` | Space | client | stream |
| `(space, "presence")` | `presence` | Space | client | datagram |

A subscriber receives a track by sending a MoQ SUBSCRIBE message for
it. The Space subscribes to the source tracks when it admits the
connection (§3.3). A client subscribes to the others when it chooses
(§3.2, §6.3, §7).

A conforming Space MUST offer `binaural` and `ambi2` for every entity.
[C-3-2] It SHOULD also offer `ambi3` when its internal render order is
3 or higher. The internal order may be higher than the order of the
highest wire format. [C-3-3] A format has no authorization of its own.
A connection that may subscribe to an entity's sink may take that sink
in any format the Space offers. [C-3-4]

There is one exception. A profile MAY define entities that have no
sink at all. The base profile does so for its head-frame entities,
which are sources only (base profile §6, `frame`). The Space refuses a
subscription to a sink that does not exist. The obligation to offer
formats applies only to entities that have sinks. [C-3-5]

### 3.1 Subscribe and publish-namespace authorization

The Space enforces authorization at one point. It checks each
subscribe and each namespace publication against the connection's
**binding**. The binding is the set of track tuples that the Space
derives from the Connection Config when the connection is made (§4.1).
[C-3.1-1]

| Track | May subscribe |
|---|---|
| `(space, "entity", e, "sink")` (any format) | the connection owning e, with further grants as profile policy |
| `(space, "client", c, "sink")` / `state` | the connection with client id c only |
| `(space, "presence")` | any connected client |
| `(space, "entity", e, "source")` | the Space only |
| `(space, "client", c, "source")` | the Space only |

Publishing a namespace (MoQ PUBLISH_NAMESPACE) follows the same rule
as subscribe. A client MAY publish only its own `source` namespaces. A
subscribe or a namespace publication whose namespace tuple is outside
the connection's binding MUST be rejected.
[C-3.1-2]

> *Note (privacy): a connection that subscribes to an entity's sink
> hears the Space exactly as that entity hears it. The base profile
> grants this to the `admin` and `producer` roles as well as to the
> owner. A deployment should tell its users so.*

### 3.2 Sink lifecycle

Each sink format is an independent track. While the entity is present,
subscription is the only signal that starts or stops a sink.

- The Space renders and encodes an entity's sink only while at least
  one subscription to any of its formats is active. [C-3.2-1]
- A new subscription starts at the current packet. It receives no
  earlier packets. [C-3.2-2]
- Several formats may be subscribed at once, and the Space encodes
  each one separately. To switch format, a client subscribes to the
  new format and then unsubscribes from the old one. Both flow during
  the overlap. [C-3.2-3] Any limit on concurrency is deployment
  policy.
- When an entity leaves, its sink tracks end with it. The Space closes
  every active subscription to them with MoQ PUBLISH_DONE, status
  TRACK_ENDED. [C-3.2-4]

> *Note: an entity never declares whether it acts as a source or as a
> listener. The Connection Config has no field for this, by design. An
> entity is a source when it publishes on its source track. It is a
> listener when it holds a sink subscription. Either can start or stop
> at any moment in the session. A declaration could only repeat what
> the Space can already observe, or contradict it, and each
> contradiction would need a rule to resolve it. An entity that stays
> silent, that never subscribes, or that publishes pose without audio
> is an ordinary case.*

### 3.3 Source subscriptions

A client does not ask to publish. The Space subscribes to the client's
source tracks, and the client publishes on a track after it has
accepted that subscription. The Space derives the name of each source
track from the Connection Config (§4.1).

#### What the Space does

- When the Space admits a connection, it subscribes to the
  `mono-object` source track of every entity that the connection
  instantiates. [C-3.3-1]
- At the same time it subscribes to the `state` track in the client's
  source namespace. [C-3.3-2]
- The Space makes each of these subscriptions once.
- The Space MUST NOT require a client to publish a namespace (MoQ
  PUBLISH_NAMESPACE) before it subscribes. [C-3.3-3] A client MAY
  publish its own source namespaces (§3.1), and doing so changes
  nothing.

#### What the client does

- A client MUST accept the Space's subscription to the source track of
  every entity that its connection instantiates, and to its own
  `state` source track. [C-3.3-4] This applies to an entity that will
  never send. An entity that only listens has a source track that
  carries no packets.
- A client SHOULD NOT send on a source track before it has accepted
  the Space's subscription to that track. [C-3.3-5] The Space discards a
  datagram that it cannot match to an accepted subscription.
- A client MAY start to send on an accepted source track at any later
  moment, and MAY stop and start again. Nothing is negotiated when it
  does.
- A client SHOULD reject a subscription to any track that is not one
  of its own source tracks. [C-3.3-6]

When a connection ends, its source subscriptions end with it.

### 3.4 Subscriptions on the wire

This section is not normative. It describes the MoQ messages behind
the rules of §3.1 to §3.3, and it carries no assertion ids.

#### What a SUBSCRIBE contains

A MoQ SUBSCRIBE message has four parts: a request id, the namespace,
the track name and a list of parameters. LASA puts all of its meaning
in the namespace and the track name (§3). The state sink subscription
adds one parameter of its own, with key `0x1A5A3` (§6.7). Nothing else
in the message has a meaning in LASA.

MoQ defines parameters of its own for a subscription, among them
SUBSCRIBER PRIORITY, GROUP ORDER, SUBSCRIPTION FILTER, FORWARD and
DELIVERY TIMEOUT. LASA gives none of them a meaning, and this document
does not say what a Space does with them. Where a subscription starts
is decided by LASA's own rules: a sink subscription starts at the
current packet (§3.2), and a state subscription starts where its
cursor and the rules of §6.6 put it.

#### The reply and the track alias

The party that receives a SUBSCRIBE is the publisher of the track. It
replies with SUBSCRIBE_OK to accept, or with REQUEST_ERROR to refuse.

SUBSCRIBE_OK carries a **track alias**. The alias is a number that the
publisher chooses, and it stands for the track for the rest of the
subscription. Every datagram and every stream that carries objects of
the track has the alias in its header, in place of the namespace and
the track name. The alias is the only thing that connects a packet to
its track.

The rule that MoQ makes, that the publisher chooses the alias, has two
consequences in LASA.

- For a sink, the state sink and presence, the Space chooses the
  alias. The client reads it from SUBSCRIBE_OK and uses it to
  recognise the packets of that subscription.
- For a source track, the client chooses the alias, because the
  client is the publisher. The client puts it in the SUBSCRIBE_OK that
  it sends to the Space, and then in every packet it sends on that
  track. This is why a packet sent before the subscription cannot be
  delivered (§3.3). Until the Space has the SUBSCRIBE_OK it has no
  alias to match the packet to.

#### Ending a subscription

A subscription ends in one of three ways.

- The subscriber sends UNSUBSCRIBE. A client stops a sink in this way
  (§3.2).
- The publisher sends PUBLISH_DONE, which is MoQ's message for ending
  a subscription from the publisher's side. The Space does this for
  the sinks of an entity that has left, with status TRACK_ENDED
  (§3.2). The Space also ends a state subscription from its side when
  the connection's visibility changes (§6.6).
- The connection ends, and every subscription ends with it.

#### Refusals

In MoQ the reply that refuses a subscription is REQUEST_ERROR. That
message carries an error code and a reason phrase. Draft 16 defines
these codes for the causes that arise in LASA.

| Cause | Section | Draft 16 code |
|---|---|---|
| The namespace is not a LASA namespace | §3 | DOES_NOT_EXIST |
| The track is outside the connection's binding | §3.1 | UNAUTHORIZED |
| The sink format is not offered by this Space | §3 | DOES_NOT_EXIST |
| The state subscribe parameter is missing or malformed | §6.3, §6.7 | NOT_SUPPORTED |
| The Space cannot serve the subscription | none | INTERNAL_ERROR |

This document does not yet require a particular message or code for
a refusal.

## 4. Connection

### 4.1 The Connection Config is carried in CLIENT_SETUP

A client presents a **Connection Config** exactly once, when the MoQ
session is established. It is a setup parameter of the CLIENT_SETUP
message. [C-4.1-1]

- The parameter key is `0x1A5A1`. The key is odd, so the value is a
  length-prefixed byte string.
- The value is the Connection Config as UTF-8 JSON
  (`schemata/connection.schema.json`):

```
{ "client_id": <identifier>,
  "ticket":    <JWT string>,        (optional)
  "entities":  [Entity, ...],       (see entity.schema.json)
  "setups":    [Setup, ...],        (see setup.schema.json; requires ticket)
  "lockstep":  <boolean> }          (optional, default false; §4.2)
```

At least one of `entities` and `setups` MUST be present, and both MAY
be present. [C-4.1-3] The config MUST validate against
`connection.schema.json`. A config that does not validate causes the
connection to be rejected with `0x1A5A00` (§4.6). [C-4.1-2] A
CLIENT_SETUP that carries no config parameter at all is rejected in
the same way. [C-4.1-6]

The Space authenticates the session from this one message. It derives
every permitted track tuple from the client id and the entity ids in
the config. That set of tuples is the connection's binding, and the
Space enforces §3.1 against it from then on. If the Space accepts the
config, it completes SERVER_SETUP. If it does not, it ends the session
(§4.6) without completing the handshake. [C-4.1-4] The procedure is
identical over WebTransport and over raw QUIC. [C-4.1-5]

### 4.2 Entities and Setups

#### The two ways an entity comes to exist

An entity comes to exist on a connection in one of two ways.

- **A Setup instantiates an entity that the ticket defines.** A Setup
  has the form `{id, attrs, initial-pose}`. Its `id` refers to an
  entity definition inside the signed ticket. The ticket carries the
  definition, and the ticket's signature guarantees who authored it.
  The Setup supplies the parts that are known only at run time. These
  are an initial pose, which overrides the default in the ticket's
  definition, and unsigned attrs. Every `setup.id` MUST refer to an
  entity in the ticket. An unknown id or a duplicate id causes the
  connection to be rejected. [C-4.2-1] A connection may instantiate
  only some of the entities that its ticket defines. [C-4.2-2]
- **An ad-hoc entity is defined directly in the config**, in
  `entities`. The Space admits ad-hoc entities when it is unticketed,
  or when the ticket authorizes them. In the base profile the `admin`
  and `presenter` roles authorize them. [C-4.2-3]

#### Duplicate ids

The id of a Setup necessarily also appears in the entities block of
the ticket. That is how a Setup refers to its definition, and it is
not a collision. The rules are these.

- No id may appear twice in the `setups` list.
- No id may appear twice in the `entities` list.
- No ad-hoc entity id may equal an id that the ticket defines, whether
  or not the connection instantiates that id. An ad-hoc entity cannot
  take the place of a signed definition.

Any violation causes the connection to be rejected. [C-4.2-4] A
duplicate id inside the ticket's own entities block is an error by the
issuer. It causes the ticket itself to be rejected, with `0x1A5A01`.
[C-4.2-5]

#### Connections with no entities

A connection with no entities is legal (`entities: []`). An observer
or a control console connects in this way. Such a connection may
subscribe to `presence`, to its own state sink, and to any entity
sinks that its grants allow. [C-4.2-6]

#### The entity definition

An entity definition (`schemata/entity.schema.json`) has a required
`id` and a required `name`. The `name` is for people to read. It need
not be unique, and other participants can see it (base profile §6).
[C-4.2-7] All other fields are optional.

The schema covers both the core and the base profile, by design. The
fields `id`, `attrs`, `initial-pose` and the two declarations below
belong to the core. The fields `name`, `priority`, `heard-in`,
`hears`, `frame`, `dof` and `render` belong to the base profile, which
defines their meaning (base profile §6). One schema holds both sets
because the base profile is not optional (§1.1).

#### Quality and redundancy declarations

An entity definition MAY carry two declarations about the entity's
audio path. The audio path is the stream that the entity publishes and
the sink track that the Space renders for it. Each direction has a
jitter buffer at its receiving end, and one declaration configures
both buffers. Both declarations are fixed for the life of the
connection. [C-4.2-8] They exist so that each receiver can set up its
buffer before the first packet arrives. Without them a receiver would
learn what it needs only from the first audible failure.

**`quality`** is an integer from 0 to 2, with a default of 0. It
states how much latency the path can tolerate.

- Level 0 is interactive. Latency is kept to a minimum.
- Level 1 is resilient. It accepts a moderate amount of added latency
  in return for materially fewer artifacts.
- Level 2 is for playback and broadcast. Latency is unimportant, and
  uninterrupted delivery without artifacts is what matters.

The level states an intent, and not a set of parameters. Each receiver
maps the level onto its own buffering policy, and a receiver can
change that mapping without a change to the protocol. The Space
applies the level to its ingest buffer. The client applies its own
declaration to its playout buffer.

For the sink direction, the `quality` declaration is never sent to
anyone. The client wrote the declaration and is also the receiver of
the sink. A client MAY therefore depart from it locally. An entity
whose two directions need different treatment needs no support from
the protocol.

**`redundancy`** is an integer from 0 to 7, with a default of 0. It is
the maximum redundancy offset (§5.1) on this path, and 0 means no
redundancy. It limits the sender in both directions: the entity when
it sends on its source track, and the Space when it sends on that
entity's sink track. For the sink direction the declaration is also
the client's request for redundancy, and the Space SHOULD honour the
request within deployment policy. [C-4.2-9] A redundant copy can
repair a loss only if the receiver's buffer already spans the offset.
Each receiver therefore sets its buffer depth from the declaration:
the Space for its ingest buffer, and the client for its playout
buffer. A sender MUST NOT send an offset greater than the declaration.
[C-4.2-10] [C-4.2-11] Within that limit the sender chooses for each
packet whether to send redundancy (§5.1).

The two declarations are independent inputs. Each gives a minimum
buffer depth, and the two combine as the greater of them.

Because the declarations are part of the entity definition, an entity
that the ticket defines carries them under the ticket's signature.
Elevated quality costs the Space buffer memory for the entity, and
sink redundancy costs it outgoing bandwidth. Whether an ad-hoc entity
may claim either is deployment policy.

#### Lockstep

A Connection Config MAY set `lockstep` to `true`. The field is one
boolean for the whole connection, and its default is `false`. It
declares that every entity the connection instantiates publishes its
source track in step with the others. The members share one frame
counter, so the same group id on any two members names the same
capture frame (§5.2). [C-4.2-12] The group id is the MoQ group id of
the packet (§1.4), and lockstep adds no field of its own.

The lockstep set is every entity that the connection instantiates. It
includes them whether the ticket defines them or they are ad-hoc, and
it includes head-frame entities. When the connection has fewer than
two entities the flag has no effect.

The Space buffers the sources of a lockstep connection as one stream.
It sets up that buffer for the highest `quality` and the highest
`redundancy` that any member declares. One member that declares a
higher level therefore adds its latency to the whole set. [C-4.2-13]
Each member's own `redundancy` still limits that member's own sender.

Lockstep describes sources that one capture device produces. Sources
captured on separate clocks cannot be brought into step by a
declaration, and a client SHOULD NOT declare lockstep for them.
[C-4.2-14]

> *Note: the flag is in the config, and not in the ticket or in state,
> for three reasons. It costs the Space nothing that the per-entity
> declarations have not already authorised. The client that declares
> it bears the latency that it adds. The Space must set up the buffer
> before the first packet arrives.*

### 4.3 Tickets

A **Ticket** is a signed JWT (`schemata/ticket.schema.json`). EdDSA
(Ed25519) is RECOMMENDED. A Space accepts only the signature
algorithms that it is configured for. A ticket that names any other
algorithm, `none` included, is an invalid ticket (`0x1A5A01`).
[C-4.3-9]

#### What the Space verifies

The Space MUST verify the following.

- The signature, against the issuer key or keys configured for the
  Space. [C-4.3-1]
- The `aud` claim, which MUST equal the space id. This check prevents
  a ticket issued for one Space from being used in another.
- The `exp`, `nbf` and `iat` claims, which are enforced when present.
  A ticket without `exp` never expires. An issuer should set `exp`
  deliberately, because it is the only limit on the reuse of a ticket
  (§4.5). [C-4.3-3]

#### The claims

The claims object is a deliberately limited profile of JWT. It is held
exactly to the normative schema.

- `iss`, `aud` and `lasa` are required. [C-4.3-5]
- `exp`, `nbf` and `iat` are optional, and are enforced when present.
- `aud` MUST be a single string, and never the array form that JWT
  also allows. [C-4.3-2]
- Any other member causes the ticket to be rejected. This includes
  registered JWT claims such as `sub`, `azp` and `jti`. [C-4.3-4]

A ticket grants rights. It does not describe an identity. If the Space
admitted a claim that it does not use, the claim would appear to have
a function. `jti` in particular is absent by design. The rule that one
client id has one connection at a time comes from the client id itself
(§4.4), so an id for each token would govern nothing.

#### The `lasa` claim

The `lasa` claim carries four members.

- `client_id`, which MUST equal the `client_id` of the Connection
  Config.
- `roles`, which is optional.
- `permissions`, which is optional. It holds three arrays of key
  prefixes, named `set`, `clear` and `read`.
- `entities`, which is optional. [C-4.3-6]

Role names belong to profiles, and the core does not interpret them.
The ticket schema requires only that a role name fits the identifier
grammar (§2). Refusing an unknown role name is profile policy, applied
at admission (base profile §2). [C-4.3-7] A connection's access to
state is the union of the rules of its roles and the permissions of
its ticket (§6.4). [C-4.3-8]

The `lasa` claim was formerly named `panaudia`. A ticket that carries
`panaudia` in place of `lasa` MUST be accepted, and the Space treats
it in exactly the same way. A ticket that carries both names is
rejected with `0x1A5A01`. [C-4.3-10] New tickets carry `lasa`.

### 4.4 Space mode, the right to use an id, and admission

#### Space mode

A Space is either ticketed or unticketed. The mode is fixed in the
Space's configuration, and there is no mixed mode.

- In a ticketed Space every connection MUST present a ticket.
  [C-4.4-1]
- In an unticketed Space a Connection Config that presents a ticket
  MUST be rejected with `0x1A5A08`. [C-4.4-2]

The second rule has this reason. A client that presents a ticket
expects the ticket's signature to establish its identity. An
unticketed Space identifies a connection only by the ids that its
Connection Config claims. If such a Space admitted the connection, the
client would receive the weaker kind of identity without being told.

Unticketed mode is a development mode. It is intended for development,
demonstrations and closed networks. A connection's identity is the set
of ids it presents, and whoever presents an id holds it. Nothing
guarantees who authored the ids. A
Connection Config for an unticketed Space carries `entities` directly.
It carries no `setups`, because `setups` require a ticket. [C-4.4-6]

#### The right to use an id, and the use of it

A client id or an entity id has two separate properties.

- The **right to use** a client id is the right to connect under that
  client id and to instantiate its entity ids. In a ticketed Space the
  signed ticket grants this right from `nbf` to `exp`. The right does
  not depend on any connection.
- An id is **in use** while a connection is acting under it. At most
  one connection uses an id at any time.

Three further points apply.

- In a ticketed Space the identity is the signed `client_id` claim.
  It is not the JWT that carries the claim. A renewed ticket bearing
  the same `client_id` grants the same right.
- The right to use an entity id is subordinate to the right to use
  the client id that carries it.
- A connection with no entities uses its client id in the same way as
  any other connection. [C-4.4-10]

#### Collisions at admission

A collision occurs when a new connection presents an id that is
already in use, or the id of an entity that is present. To
**supersede** a connection is to close it entirely and to admit the
new connection in its place. The Space closes a superseded connection
with `0x1A5A0A` (§4.6).

One principle decides every collision. When the new connection and
the existing connection hold the same right to the id, the new
connection wins. When they hold different rights that name the same
id, the new connection is refused.

The principle gives three rules.

1. **Ticketed Space, and the new connection's `client_id` is in use.**
   The new connection wins, and the existing connection is superseded.
   [C-4.4-3]

   A client that reconnects therefore never waits for the Space to
   detect that its earlier session has failed. A second consequence
   is that two devices sharing one ticket cannot both hold a session.
   A deployment that wants several devices connected issues a ticket
   for each, with a different client id.

2. **Ticketed Space, and the new connection presents the id of an
   entity that is present and that its client id does not own.**
   The new connection is rejected with `0x1A5A04`. The rule applies
   when the entity belongs to another client. It also applies when no
   current connection accounts for the entity. [C-4.4-4]

   Two different rights that name one entity id are an error of
   coordination on the issuing side. Neither right takes precedence, and
   the Space never closes an existing connection because of an entity
   id. An entity that is present but that no connection accounts for
   is an anomaly in the embedder or the issuer. Refusing the new
   connection makes the anomaly visible. Letting the new connection
   take the id would hide it.

3. **Unticketed Space, and any collision, on a client id or on an
   entity id.** The new connection wins, and the
   existing connection is superseded. [C-4.4-5]

   An unticketed Space grants no rights, so it cannot distinguish a
   client reclaiming its own id from a different client taking that
   id. The rule was chosen so that a client restarted during
   development can reconnect immediately. The weakness of the mode is
   accepted (§8).

#### Order of the admission steps

Three of the admission checks have a fixed order. This document does
not fix the order of the others.

1. The Space verifies the ticket, in a ticketed Space (§4.3).
2. It applies the block check, which refuses with `0x1A5A06` (base
   profile §5). This check runs before the collision check, so a
   blocked id that reconnects is refused before it can supersede any
   connection. [C-4.4-9]
3. In one atomic step it decides collisions and capacity and makes
   the **admission writes**. The admission writes are the state
   writes that a Space makes when it admits a connection. Collision
   refusals and capacity refusals therefore all come from this one
   point. [C-4.4-8]

Step 3 happens at the single point where the Space orders state
writes. That is also where the Space decides which ids are in use.

A superseded connection may owe state cleanup. That cleanup MUST be
completed or cancelled before the admission writes of the replacement
connection are applied. [C-4.4-7]

The core defines no wire format for the records of ids in use. The
base profile stores the records as state keys. These are
`lasa.client.{id}`, and the entity existence markers, whose values
name the owning client (base profile §§3, 6).

### 4.5 Reconnect

Reconnecting is not a concept of the protocol. Every connection is a
new connection that presents a full Connection Config. In the terms of
§4.4, a client that reconnects uses the same ids again, and its new
connection supersedes any earlier connection that is still half open.

Continuity from one connection to the next exists in one place only,
where it is designed explicitly: the state cursor (§6.6). Media tracks
have no continuity. All per-track ids and all receiver state for a
track belong to one track instance, which is one track within one MoQ
session (§5.2). [C-4.5-2]

A ticket remains valid for further connections until `exp`. [C-4.5-1]
The right to use an id outlasts every connection that uses it.

### 4.6 Rejection and error codes

The Space rejects a connection by deliberately closing the established
session. On raw QUIC the close is a CONNECTION_CLOSE with an
application error. On WebTransport it is a session close. The client
therefore always receives a code and a reason string, on both
transports. [C-4.6-1]

Every code fits in 32 bits, which is the limit of WebTransport. The
codes are in a LASA range that is separate from MoQ's own
session-termination codes. [C-4.6-2]

Correct behaviour MUST depend on the code alone. A reason phrase is
advisory. It may be truncated or dropped, and it MUST NOT need to be
parsed. [C-4.6-3] The Space sends each code for the cause given in the
table, and for no other cause. [C-4.6-4]

| Code | Meaning |
|---|---|
| `0x1A5A00` | invalid Connection Config: a schema violation, a §4.2 rule violation, or the setup parameter missing entirely. Also the fallback when admission fails with no more specific code |
| `0x1A5A01` | invalid ticket (signature, expired, not yet valid, wrong audience, duplicate entity definitions, unknown role name where the profile refuses them), or no ticket presented to a ticketed space |
| `0x1A5A02` | `client_id` does not match the ticket claim |
| `0x1A5A03` | *retired 2026-08-13*, MUST NOT be reused (formerly the unticketed id collision, which now resolves by supersession, §4.4) [C-4.6-5] |
| `0x1A5A04` | entity id collides with a present entity that the connection does not own (ticketed, §4.4) |
| `0x1A5A05` | ad-hoc entities not permitted for this ticket |
| `0x1A5A06` | blocked |
| `0x1A5A07` | space at capacity |
| `0x1A5A08` | ticket presented to an unticketed space (§4.4) |
| `0x1A5A09` | space shutting down. The Space is stopping deliberately, and the client MAY reconnect later [C-4.6-9] |
| `0x1A5A0A` | superseded by a newer connection that uses the same client id (§4.4) |

The reason string of a blocked rejection SHOULD carry the time at
which the block expires. [C-4.6-6]

The Space uses the same codes when it deliberately ends a session that
is already **established**. The cases are a block that takes effect
during the session (`0x1A5A06`), a supersession (`0x1A5A0A`) and a
shutdown (`0x1A5A09`). [C-4.6-7] A session that ends for any other
reason, such as a transport failure or a protocol error, carries no
LASA code. [C-4.6-8]

## 5. Audio formats

### 5.1 Common structure

An audio frame is 5 ms long, and each audio packet is for one frame
(§5.3).

#### Packet numbering

An audio packet is numbered by its MoQ ids. No payload contains a
sequence field. Each packet is one MoQ group that holds one object.
The group id increases by exactly one for each packet, and the
object id is always 0. The group id is therefore the number of the
frame. There are no gaps. A packet on a source track that carries pose
and no audio also increases the group id. [C-5.1-1]

A sink track is continuous. It carries 200 packets per second,
whatever the audio contains. [C-5.1-2]

Other rules depend on this numbering. The redundancy offset, described
below, is counted in group ids, so an offset of 3 MUST mean exactly
15 ms. [C-5.1-3]

#### Byte order

Every fixed-width field in this specification is little-endian. This
covers length prefixes, presence indexes, timestamps and the
components of a pose. QUIC varints keep the encoding of RFC 9000.
[C-5.1-4]

#### The flags byte

Every audio packet begins with one flags byte. The bit positions are
the same in every format, but not every bit has a meaning in every
format. [C-5.1-5]

| Bit | Meaning | Applies to |
|---|---|---|
| 0 | pose present | `mono-object` |
| 1 | audio present | `mono-object` |
| 2 | redundancy present | all |
| 3–5 | redundancy offset (1–7) | all |
| 6 | timestamp present | sink formats |
| 7 | reserved, must be zero | none |

Reserved bits MUST be zero when a packet is sent. [C-5.1-6] A receiver
MUST discard a packet that has an unknown bit set, because such a
packet is not in this format. [C-5.1-7]

Bits 3 to 5, the redundancy offset, have a meaning only when bit 2 is
set. When bit 2 is clear they must be zero. A packet with bit 2
clear and a non-zero offset falls under the same discard rule.
[C-5.1-8]

The opposite case is a packet with bit 2 set and an offset of zero.
Such a packet is malformed, and not unknown. It is in this format but
contradicts itself, because offsets run from 1 to 7 and the redundant
copy could not be located. A receiver discards the packet. [C-5.1-9]

#### Pose encoding

A pose is a position and an orientation. It is 18 bytes, and its
encoding is identical byte for byte wherever it appears on the wire.

- `x`, `y` and `z` are IEEE-754 32-bit floats, in metres. x is
  forward, y is left and z is up.
- `yaw`, `pitch` and `roll` follow, as signed 16-bit integers. One
  step is π/32767 radians. Positive yaw is anticlockwise about z.
  Positive pitch is upward. Positive roll is anticlockwise about the
  line of sight. [C-5.1-10]

The pose in a `mono-object` packet is the most recent pose available
when the packet is assembled. It is sampled after the audio is
encoded, and it is deliberately not synchronised with the audio
samples in the same packet. [C-5.1-11] This is an intended property.
It keeps the pose as recent as possible for the handling of rotation.
The cost is that the Space renders the source at a position that is
newer than its audio by about one packet interval. At the speeds at
which people move, this cannot be perceived.

#### Redundancy framing

One rule covers all formats. When the redundancy bit is set, the
packet carries two audio payloads. The first is the current frame. The
second is a full copy of the frame that was sent `offset` packets
earlier. The offset comes from the flag bits and runs from 1 to 7, so
redundancy can cover a burst of loss of up to 35 ms.

Neither an elementary Opus packet nor an Opus multistream packet marks
its own end. An unsigned 16-bit length prefix on the first payload
therefore
separates the two. When the redundancy bit is clear there is no length
prefix. [C-5.1-12] The packet that the copy refers to MUST be one that
carried audio. [C-5.1-13]

The format only makes redundancy possible. The sender chooses for each
packet whether to send it, within the maximum offset that the entity
declared (§4.2). Any policy for adapting redundancy within that
maximum belongs to a profile and is expressed in state. It is not part
of the format. On a sink track the Space is the sender. There the
entity's declaration is both the request for redundancy and the limit
on it (§4.2).

> *Note: redundancy repairs loss at the cost of latency, which is
> `offset × 5 ms`. It works only if the receiver's jitter buffer spans
> the offset. This is why the maximum is declared in advance (§4.2).
> The receiver sets its buffer depth from the declaration, and does
> not have to discover the need from the first loss that it cannot
> repair. A sender that uses an offset greater than the declared
> maximum violates the rule. The first payload of such a packet
> remains valid, but the receiver cannot assume that it can use the
> redundant copy.*

#### Timestamps

A source track carries no timestamps, by design. [C-5.1-14] The Space
re-times all audio when it mixes. A timestamp from the source would
wrongly suggest that the source takes part in the timing of
presentation.

A sink format carries an occasional timestamp, and not one in every
packet. Frames are spaced exactly 5 ms apart on the Space's clock. One
pair of group id and timestamp, called an **anchor**, therefore gives
the time of every frame.

```
ts(group) = anchor_ts + (group − anchor_group) × 5 ms
```

When the timestamp bit is set, the packet carries an unsigned 64-bit
timestamp, in microseconds since the Unix epoch. It gives the time of
the first sample of the frame in that packet. The Space sends a
timestamp when the stream starts, and after that about once per
second. [C-5.1-15] An anchor belongs to one track instance, and it is
established again after a reconnect. [C-5.1-16]

These timestamps are for information only. They exist for measurement
and diagnosis, such as one-way delay, analysis of the path and arrival
records. They take no part in playout. A receiver MUST NOT use them to
schedule, align or drop audio. Playout is governed only by how full
the jitter buffer is. This design has no shared clock and no
presentation timestamp. [C-5.1-17]

### 5.2 Continuity of group ids: per session, restarting at zero

The entity ids and the client id come from the Connection Config, so a
client that reconnects publishes on the same track tuples as before.
The group ids do not continue. A reconnect creates a new track
instance, and its group ids start again at 0. [C-5.2-1]

The reason is that arithmetic on group ids is arithmetic on time only
within one unbroken run. Joining two runs across a gap in wall-clock
time would silently break the redundancy offset and the rules that
prefer the most recent packet.

The numbering that restarts is the publisher's.

- On a source track that is the client's connection. A reconnect is
  therefore a new instance, with group ids from 0.
- On a sink track it is the render itself (§3.2). Its group ids start
  at 0 when rendering starts, and they continue
  without a break as subscribers come and go. A subscription that
  joins a render already in progress therefore starts at the current
  group id, and not at 0. [C-5.2-2]

All receiver state for a track belongs to one track instance, which is
one track within one MoQ session. In both cases it is reset with that
instance. This state includes the group ids last applied, jitter
buffers, redundancy history and timestamp anchors. [C-5.2-3] Nothing
in the packet format signals a reconnect. The new MoQ session is the
signal.

On a lockstep connection (§4.2) the members share one counter. Every
member sends a packet for every frame. A member that has neither audio
nor pose to send for a frame sends a packet whose flags byte is `0x00`
(§5.3). In this way the rule against gaps holds on every track, and
the counters never diverge. All members start again at 0 together,
with the session. [C-5.2-4] Nothing on the wire marks the relation
between the members. Equal group ids on different tracks are ordinary
in MoQ, and only the declaration gives them this meaning.

### 5.3 Layouts

```
mono-object:  [flags][pose(18)?][len(2)?][opus][opus-dup?]
binaural:     [flags][ts(8)?]   [len(2)?][opus][opus-dup?]
ambi2/ambi3:  [flags][ts(8)?]   [len(2)?][opus-ms][opus-ms-dup?]
```

In these layouts `?` marks a part that may be absent, and a number in
parentheses is a size in bytes. `ts` is the timestamp, `len` is the
length prefix, `opus-ms` is an Opus multistream packet, and a part
ending in `-dup` is the redundant copy.

Each part after the flags byte is present if and only if its flag bit
says so. For `len`, that bit is the redundancy bit. [C-5.3-1] The MoQ
group id identifies the frame, and there is no other header.

- A `mono-object` packet carries one 5 ms frame of mono Opus at
  48 kHz when audio is present, and an optional pose. A packet with a
  pose and no audio means silence. A packet with audio and no pose
  means that the sender is sending pose less often than audio. Both
  are choices of the sender, and neither needs anything extra in the
  format. A packet with neither (flags `0x00`) is also legal. It
  advances the group id and conveys nothing else, so that the rule
  against gaps in §5.1 has no exceptions. [C-5.3-2]
- A `binaural` packet carries one 5 ms frame of stereo Opus. It is the
  binaural rendering of the Space as the entity hears it. [C-5.3-3]
- In `ambi2` and `ambi3` the audio part is exactly one Opus
  multistream packet. Its framing is that of RFC 7845: the packets of
  the individual streams are concatenated, and all but the last are
  self-delimited as in RFC 6716 Appendix B. The standard multistream
  API produces and consumes the packet whole. The track name
  determines the channel configuration. `ambi2` is 9 channels, coded
  as 9 uncoupled mono streams. `ambi3` is 16 channels, coded as 16
  uncoupled mono streams. In both, `coupled = 0` and the mapping is
  the identity. The channel order is ACN and the normalisation is
  SN3D. [C-5.3-4]

## 6. State

### 6.1 The store

The state store is a distributed key/value store with two operations.
`set` assigns a value to a key, and `clear` removes a key. An **op**
is one such operation. Keys follow the grammar of §2. A value is
opaque binary data of at most 64 KiB. [C-6.1-1] The store is for
coordination, and is not for storing large objects. The core gives no
meaning to any key. Keys that begin with `lasa.` belong to the base
profile.

The store assigns every op a sequence number, called its **seq**. Seqs
are integers that increase monotonically. [C-6.1-2]

Ops MAY be grouped. A **group** is a hint that its ops should be
applied together. It guarantees nothing about consistency, and it is
not a transaction.

- The Space judges each op of a group alone. An op that it refuses
  (§6.2) is dropped, and the other ops of the group are applied.
  [C-6.1-6]
- A group is never refused for its size. The Space MAY deliver a
  written group as several consecutive groups. [C-6.1-7]

The Space splits a large group so that every group it delivers is
below a constant of the Space. That constant is well below the number
of ops that the Space keeps available for live delivery. Without the
bound, one very large group could exceed that number for every
subscriber and force each of them to resynchronise.

*C-6.1-3 is retired (2026-12-08) and MUST NOT be reused. It limited
the number of ops in a written group, and dropped a larger group
whole.* [C-6.1-3]

Dots in a key suggest nesting, but the store is flat. Removing a key
removes no other key. One key can be a complete key in its own right
and also the leading part of another key. [C-6.1-4]

A client records the seq it holds for each key. It MUST ignore any op
whose seq is older than or equal to the seq it holds for that key.
[C-6.1-5]

### 6.2 Writes and the echo

A client writes by publishing ops on its state `source` track. An op
sent by a client carries no seq. The Space assigns the seq when it
accepts the op. [C-6.2-1] The only acknowledgement is the **echo**: an
accepted op returns to the client, with its seq, on the client's own
state sink subscription. [C-6.2-2]

#### Silent rejection

Every rejection is silent. If no echo arrives, the write did not
happen. A rejection applies to one op. An op inside a group is dropped
alone, and the rest of the group is applied (§6.1). The Space silently
drops an op in these cases.

- The op cannot be parsed. [C-6.2-3]
- The key violates the grammar of §2, or is longer than 512 bytes.
  [C-6.2-4]
- The value is larger than 64 KiB. [C-6.2-5]
- *Retired 2026-12-08, MUST NOT be reused. Formerly a group over the
  op limit, which the Space now splits (§6.1).* [C-6.2-6]
- Role or permission rules deny the write. [C-6.2-7]
- The key matches none of the connection's write grants. [C-6.2-12]
- The op arrives after the connection's disconnect sweep has begun.
  Writes still in transit from a superseded connection
  are dropped. They are never applied on behalf of the connection that
  replaced it. [C-6.2-8]

The client is told nothing, but the Space keeps a record. A Space
SHOULD record a warning for each op that it drops, for the operator of
the Space. [C-6.2-13]

#### Accepted writes that are not echoed

In two cases the Space accepts a write but sends no echo. These cases
are filtering of delivery, and not rejection.

- A write made under a `set` or `clear` grant, without the matching
  `read` grant, is applied. The read filter removes its echo. A grant
  of this shape gives no acknowledgement. [C-6.2-9]
- A write to a key outside the prefixes that the connection subscribed
  to produces no echo on that connection. [C-6.2-10]

A client SHOULD subscribe to the keys that it writes. [C-6.2-11]

An acknowledgement confirms the state of a key. It does not confirm an
individual op. A write made before the client subscribes is confirmed
by the catch-up payload (§6.5). If a later write to the same key has
replaced it, it is never confirmed.

### 6.3 Subscription

A client holds exactly one state subscription. It is a subscription to
the client's own state sink track, filtered by a set of key prefixes
that is fixed when the client subscribes. [C-6.3-1]

The scope of the subscription is the union of the prefixes. Prefixes
may overlap, and a key that matches several prefixes is delivered
once. [C-6.3-2] A set that contains the empty prefix (`[""]`)
subscribes to every key. An empty set is a protocol error. [C-6.3-3]
To change the set, a client unsubscribes and subscribes again.

The filter is a plain string prefix. The prefix `foo` matches `foobar`
as well as `foo.bar`, because keys are strings and the dotted
structure is only a convention. [C-6.3-4]

### 6.4 Access rules

The Space filters both directions, reads and writes, for each
connection through one merged set of rules. The set is the union of
the rules derived from the connection's roles and the grants in its
ticket's `permissions`. [C-6.4-1] A role is a short name for a set of
such rules, and profiles define the roles.

#### How a scope matches a key

An access rule does not match in the way that a subscription filter
does. It matches an exact key, or a prefix extended by a dot. A scope
`p` matches a key `k` if and only if `k = p′`, or `k` begins with
`p′ + "."`, where `p′` is `p` without any trailing dot. [C-6.4-2]

Plain prefix matching would be wrong here in one of two ways. It would
either fail to match a bare key against a scope written with a
trailing dot, or match the keys of other ids that begin with the same
characters.

The empty scope grants everything. [C-6.4-3] It matches every key, as
the empty prefix does for subscriptions (§6.3).

#### Wildcards

A scope may contain `*` segments. Each `*` matches exactly one
identifier segment. [C-6.4-4] For example, `lasa.entity.*.dof` matches
`lasa.entity.a1.dof` and its dot-extensions, but it does not match
`lasa.entity.a1.render.dof`. Identifiers never contain dots (§2), so
matching by segment is unambiguous.

Wildcards exist so that roles can be expanded. A profile's role table
grants key suffixes across all entities, including entities that join
later (base profile §2). Wildcards are legal only in rules that the
Space expands itself. The prefixes in a ticket's `permissions` remain
literal, and `ticket.schema.json` is unchanged. [C-6.4-5]

### 6.5 Delivery: delta, snapshot, frontier

#### The two delivery paths

A state subscription delivers on two paths. The **live path** carries
new ops as the Space accepts them. The **catch-up path** carries one
payload, sent at the start of the subscription, that brings the
client's copy of the store up to date. §6.7 maps the two paths onto
MoQ.

#### The catch-up payload

On subscribe the Space answers with exactly one of two kinds of
catch-up payload. [C-6.5-1]

- A **delta** covers every key in scope whose latest op has a seq
  greater than the seq of the cursor that the client presented (§6.6).
  For each such key the delta carries the latest op only. That op is
  a `set` if the key exists, and a `clear` if the latest op removed
  the key. A delta never carries earlier ops on a key, and it does not
  preserve groups. [C-6.5-2]
- A **snapshot** replaces everything. It carries per-key seqs, and it
  never contains tombstones (§6.6). [C-6.5-3] On a snapshot the client
  discards its local store across its subscribed prefixes and adopts
  the snapshot, per-key seqs included. [C-6.5-4]

The Space MUST send a snapshot when it cannot prove that a delta is
complete. It MAY send a snapshot in any other case, for example when
the delta would be larger than the snapshot. [C-6.5-5]

#### The frontier

Every catch-up payload ends with a **frontier** message. A frontier
carries a **cut**, which is the pair `(epoch, seq)`. The cut is stated
explicitly and is never derived from the content of the payload. The
frontier makes one promise to the client: nothing further will arrive
on this path with a seq at or below the seq of the cut. The promise is
inclusive, so a client whose cursor equals the cut is fully up to
date. [C-6.5-6]

The Space also sends frontiers periodically on the live path. These
frontiers are how a client learns the epoch. [C-6.5-7]

A frontier requires an ordered and reliable transport. State can
therefore never move to datagrams unless this design is revisited.

#### Order of application on the client

When a subscription starts, the Space sends live ops immediately. It
sends the catch-up payload alongside them at its own pace, and it
never coordinates the two paths. [C-6.5-8]

A client applies what it receives by three rules.

1. Apply an op from the live path under the per-key rule of §6.1.
   That is, ignore the op when its seq is older than or equal to the
   seq the client holds for the key. [C-6.5-9]
2. Apply an entry from the catch-up payload only if its seq is
   greater than the seq the client holds for the key. [C-6.5-10]
3. When a snapshot is complete, delete every local key that is in
   scope, is absent from the snapshot, and has a local seq at or below
   the seq of the snapshot's cut. This rule applies to snapshots only.
   A key that is absent from a delta is unchanged. [C-6.5-11]

> *Note: while the catch-up payload is still arriving, a client can
> receive a `clear` for a key on the live path, and afterwards receive
> an entry for the same key, with an older seq, in the catch-up
> payload. A client that applied both in order of arrival would
> restore the cleared key. Two strategies conform.*
>
> - *Buffer and replay. The client holds live ops without applying
>   them until the catch-up frontier arrives. It then applies them
>   under rule 1. The problem cannot occur. The client's view of the
>   store does not change while it waits.*
> - *Apply live ops, with temporary records of clears. The client
>   applies live ops as they arrive. Until the catch-up frontier
>   arrives it records every `clear` it receives on the live path,
>   including a `clear` for a key it does not hold. It discards the
>   records at the frontier. The client's view stays current
>   throughout. This strategy is harder to implement correctly.*
>
> *The exchange on the wire is the same for both, and the choice
> between them is outside the scope of the protocol.*

### 6.6 Cursor, epoch, and the reconnect gate

#### The cursor

A **cursor** is the triple `(epoch, seq, set-hash)`. A client presents
its cursor when it subscribes, and the Space uses it to decide what
the client is missing.

- The client persists one cursor. It persists the cursor atomically,
  and it never persists a cursor that is ahead of its
  persisted store. [C-6.6-1]
- A client that does not persist its store MUST NOT persist a cursor.
  [C-6.6-2]
- A client may not persist a cursor until it has applied the first
  catch-up frontier of the subscription. [C-6.6-3] Before that
  frontier the local store does not correspond to any cut that can be
  proved, whichever strategy of §6.5 the client uses.
- When frontiers arrive on both paths, the client persists the
  greatest seq for each epoch. [C-6.6-6]

#### The epoch

The **epoch** is 8 opaque bytes. Two epochs are compared for equality
only. The Space creates a new epoch whenever it cannot prove that its
seqs continue from the earlier ones. A crash, a restore and a
migration are examples. [C-6.6-4]

#### The set-hash

The **set-hash** is the SHA-256 hash of the canonical encoding of the
subscription's prefix set. In that encoding the prefixes are
deduplicated and sorted bytewise, and each is preceded by its length
as a minimal varint (§6.7). The set-hash is recorded at the time the
cursor is earned. [C-6.6-5] Its purpose is to detect bugs. It is not a
security check.

#### Tombstones and the watermark

A **tombstone** is the record that the Space keeps of a cleared key.
The Space retains each tombstone for a period of wall-clock time that
is set in its configuration, 6 hours by default, and then discards it.
The **watermark** is the highest seq of any tombstone that the Space
has discarded.

The Space advertises neither the retention period nor the watermark.
A client cannot plan around either value, and it must handle either
kind of catch-up payload whenever it subscribes. [C-6.6-7]

#### The gate

The Space decides between a delta and a snapshot by applying six tests
in this order. The first test that matches decides.

1. The epoch of the cursor differs from the epoch of the Space:
   snapshot. [C-6.6-8]
2. The set-hash of the cursor differs from the set-hash of the prefix
   set in the subscribe: snapshot. [C-6.6-9]
3. The seq of the cursor is below the watermark: snapshot. [C-6.6-10]
4. The Space cannot prove that the connection's visibility is
   unchanged since the cursor was earned: snapshot. [C-6.6-11]
5. The seq of the cursor is greater than the latest seq of the Space
   in the same epoch: snapshot. This case means that the client's
   state is corrupt. [C-6.6-12]
6. In every other case: delta, or a snapshot if the Space chooses.
   [C-6.6-13]

A client that has no cursor presents none, and it receives a snapshot.
No separate rule is needed for it. [C-6.6-14]

#### Changes to visibility

Test 4 states an obligation and not a mechanism. The obligation must
cover these cases.

- Changes made while the client id was disconnected.
- Changes to role definitions that affect client ids that are
  disconnected.
- A reconnect that presents a different ticket.

Two implementations are possible, among others. The Space can track,
for each client id, the seq at which its visibility last changed. The
Space can instead compare a hash of the connection's visibility rules.

When a connection's visibility changes during a session, the Space
applies the change by ending the connection's state subscription. It
uses MoQ's own termination of a subscription to do so (§3.4). The MoQ
session and all audio tracks stay open. [C-6.6-15] The client subscribes
again, and the gate decides the response. [C-6.6-16]

When the rule set of the whole Space changes, the Space MAY create a
new epoch and end every state subscription. [C-6.6-17]

Under this specification only one thing can change a connection's
visibility during a session: a change of rules or configuration on the
Space's side. A connection's own roles and permissions come from its
ticket, and the connection presents its ticket once.

### 6.7 Wire encoding

#### The subscribe parameter

The state subscribe message is carried as a parameter of the MoQ
SUBSCRIBE to the state sink track. It is one key-value parameter with
key `0x1A5A3`. The key is odd, so the value is a length-prefixed byte
string. [C-6.7-1]

```
[flags u8]                bit 0: cursor present; others MBZ
[prefix-count varint]
per prefix, in canonical order (deduplicated, sorted bytewise):
    [len varint][prefix bytes]
if cursor present:
    [epoch 8][seq varint][set-hash 32]
```

In this layout `MBZ` means must be zero.

The input to the set-hash is exactly the concatenation of the
`[len varint][prefix bytes]` entries. Every varint in this parameter
MUST be minimal. In the prefix entries the reason is that a length
encoded in a non-minimal way would give a different hash on each side.
In the cursor block the reason is uniformity, so that one rule covers
the whole parameter. [C-6.7-2]

The Space MUST reject a subscribe whose prefix set is not canonical,
or whose cursor seq varint is not minimal. A prefix set is not
canonical when it contains a duplicate, is unsorted, or has a
non-minimal length. [C-6.7-3] A client that has no cursor sends flags
= 0 and omits the cursor block. [C-6.7-4]

#### State messages

Each state message is one MoQ object of the form `[type u8][body]`.
QUIC varints are used throughout. [C-6.7-5]

```
set       [1][key-len][key][value-len][value]([seq])
clear     [2][key-len][key]([seq])
group     [3][count][ops...]        each op a full [type][body]; groups do not nest
frontier  [4][epoch 8][seq]
begin     [5][kind u8]              1 = delta, 2 = snapshot
```

`seq` is present only in messages from the Space to a client. Ops sent
by a client carry none. The same type byte therefore has a different
layout in each direction. An implementation MUST choose the layout
from the direction of the track, and not use one parser that ignores
direction. [C-6.7-6]

`begin` opens a catch-up payload. The payload consists of ordinary
`set` and `clear` messages. In a snapshot the entries are `set`
messages that carry per-key seqs. A `frontier` that carries the cut
closes the payload. [C-6.7-7]

The Space SHOULD keep the boundaries of a written group when it
delivers the group on the live path. It never keeps them in a catch-up
payload. [C-6.7-8] A client MUST NOT depend on group boundaries.
[C-6.7-9]

#### MoQ mapping

On the sink track each subscription instance is a new MoQ group.
Within that group, subgroup 0 is the live path. It carries live ops
and the periodic frontiers. Subgroup 1 is the catch-up path. It
carries the catch-up payload, from `begin` to `frontier`. Each
subgroup is its own QUIC stream. Order is guaranteed within each path,
and the promise of a frontier, which is made for one path, needs
nothing more. A large snapshot that is slow to deliver cannot hold up
live ops. Object ids increase monotonically within each subgroup.
[C-6.7-10]

The source track is one MoQ group with one subgroup, carrying ops in
order. [C-6.7-11]

This mapping is normative. The subgroup id identifies the path, and a
client MAY depend on that, as the reference clients do. [C-6.7-12]
Subgroups are part of core MoQ, and LASA defines no alternative
mapping.

#### Example: what arrives on a state subscription

This example is not normative. A client subscribes to its state sink
with the prefix `app.` and a cursor from an earlier connection. The
Space decides to answer with a delta (§6.6). It is the client's first
state subscription on this connection.

The Space replies with SUBSCRIBE_OK and then opens two streams. Both
belong to the one MoQ group of this subscription. Each object on a
stream holds exactly one state message. The object numbers shown are
an illustration. Only the subgroup ids are fixed.

```
stream for subgroup 1, the catch-up path
  object 0   begin, kind 1 (delta)
  object 1   set    app.score                    with seq
  object 2   clear  app.round                    with seq
  object 3   frontier                            closes the payload

stream for subgroup 0, the live path
  object 0   set    app.score                    with seq
  object 1   frontier
  object 2   group of two ops
  ...
```

The two streams are independent. Objects on one can arrive before,
between or after objects on the other, and the client applies each
stream in its own order (§6.5).

If the client unsubscribes and subscribes again on the same
connection, the Space uses a new MoQ group for the new subscription,
with two new streams.

## 7. Presence

`(space, "presence")` is the one broadcast that all connections share.
Every subscriber receives the same packets, so a relay can serve the
track from a cache. The Space publishes it as datagrams, and any
connected client may subscribe to it. It is a feed for visualisation,
and it may lose packets. It is complete in itself. The authoritative
record of which entities exist is in state, and presence never depends
on state. Each datagram is one MoQ group that holds object 0, and the
group id increases by one for each datagram. [C-7-1]

There are two kinds of packet, the delta and the keyframe. [C-7-3] A
keyframe lists entities with their ids. A delta carries new poses
and loudness for entities that the last keyframe listed. This delta is
not related to the delta of the state store (§6.5). Bit 0 of the flags
byte marks a keyframe. The other bits are reserved and
must be zero, and the discard rule of §5.1 applies to them. [C-7-2]

```
delta:     [flags u8][gen u8] [record]*
           record  = [index u16][pose 18][loudness u8]

keyframe:  [flags u8][gen u8] [first u16] [krecord]*
           krecord = [kflags u8][id-len u8][id utf8][pose 18][loudness u8]
```

#### Fields

`gen` is the generation byte. It changes when the membership of the
track changes, and it ties each delta to the keyframe that it depends on
(see Rules). Records continue to the end of the datagram. A pose has
the encoding of §5.1.

Bit 0 of `kflags` is the **head-frame** flag. It marks a record whose
pose is relative to each listener's head, and not to the shared space.
This applies to the pose in the keyframe record and to later delta
poses for the same index (see the `frame` key of the base profile).
Bits 1 to 7 are reserved and must be zero, and the discard rule of
§5.1 applies to them. The flag appears in keyframes only. [C-7-4]
Whether an entity is head-frame is fixed when its connection is made,
and every
change of membership changes the generation. A keyframe therefore
always carries the flag, and delta records do not need it.

**Loudness** is an unsigned byte. 0 is digital full scale. Each step
is −0.5 dB, down to 254 at −127 dBFS. 255 means silence, which is
below −127 dBFS. [C-7-5] It is the loudness of the entity's source
after gain and before attenuation. Attenuation differs for each
listener, so it cannot appear in a shared feed.

#### Rules

- **Indexes.** Keyframes define the indexes. A keyframe lists entities
  in index order, so an entity's position in the list is its index,
  and the index is not sent with each record. A keyframe is one or
  more **chunks**, and each chunk is complete in itself. `first` is
  the index of the first record in the chunk, and each following
  record has the next index. If a chunk is lost, only its indexes are
  unknown, and only until the next round of keyframes. [C-7-6]
- **Generation.** The generation byte increases only when membership
  changes. [C-7-7] Every delta carries it. A delta whose generation
  does not match that of the client's last keyframe MUST be discarded.
  [C-7-8] The Space SHOULD send a keyframe immediately when membership
  changes. [C-7-9] When the generation changes, all state that is
  tracked per index is reset. The pair (generation, index) is the key
  for looking up an entity. [C-7-10]
- **Most recent record.** For each entity the most recent record is
  the one that counts, judged by group id. A client applies a record
  only if the group id of its packet is greater than the group id of
  the last record it applied for that index. [C-7-11] A client ignores
  a delta record whose index the last keyframe did not define.
  [C-7-13]
- **Departure.** An entity has left when a keyframe no longer lists
  it. A delta never signals that an entity has left. [C-7-12]
- **The index is local to this track.** The index is an alias that the
  Space assigns, and it has meaning on this track only. It appears in
  no key, no namespace and no other track. It may change from one
  generation to the next, and it is never authoritative. Everywhere,
  an entity is identified by its id string. [C-7-14]

The following rates are not normative. The Space sends deltas at
roughly 10 to 30 Hz, for changed entities only. It sends keyframes
about once per second, and also when membership changes.

Which entities appear on presence is the policy of the Space.
Head-frame entities are included, and the `kflags` bit above
distinguishes them. [C-7-15]

## 8. Security considerations

- §4.3 gives the requirements for verifying a ticket. The `aud` check
  prevents a ticket for one Space from being used in another.
- Unticketed mode is weak by design. A connection's identity is the
  set of ids it presents, and a collision is resolved in favour of the
  new connection (§4.4). One connection can therefore take over the id
  of another. Nothing prevents a client from impersonating another
  from one connection to the next, and the Space admits ad-hoc
  entities from anyone. It is a development mode. Do not run it on an
  open network.
- In ticketed mode a party that steals a ticket can supersede the
  connection of the legitimate holder. A stolen ticket already allows
  full impersonation, so supersession gives the thief nothing more.
- Client ids and the ownership of entities are visible by design. The
  value of an entity's marker names the client that owns it (base
  profile §6). Every participant can read it, and can therefore see
  that several entities share one owner. [C-8-1] A client id is a
  name. It is never a secret, and it never grants a right. The ticket
  grants the right.
- A client that has seen a key cannot be made to forget it. Narrowing
  a connection's visibility is good practice, but it is not a security
  measure.
- §3.1 states the privacy property of sink subscriptions.
- A rejected state write is silent (§6.2). A client should not
  offer a control for an action that its grants forbid. Silent failure
  is then limited to races.

## 9. Wire constants

The values below are normative. [C-9-1]

| Constant | Value |
|---|---|
| MoQ Transport version | `draft-ietf-moq-transport-16`, ALPN and WebTransport subprotocol `moqt-16` |
| Connection Config SETUP parameter key | `0x1A5A1` |
| State subscribe SUBSCRIBE parameter key | `0x1A5A3` |
| Session error codes | `0x1A5A00`–`0x1A5A0A` (§4.6, with `0x1A5A03` retired and never reused) |
| Max state key length | 512 bytes |
| Max state value length | 65 536 bytes |
| Max ops per delivered group | constant of the Space (§6.1), reference implementation default 64. A larger written group is split, never refused |
| Fixed-width byte order | little-endian (§5.1), varints per RFC 9000 |
| State epoch width | 8 bytes, opaque |
| Audio frame | Opus, 48 kHz, 5 ms, one frame per packet |
