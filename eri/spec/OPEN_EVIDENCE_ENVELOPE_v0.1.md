# Open Evidence Envelope (OEE) v0.1

Status: public draft for Sprint 1 reference implementation.

## 1. Purpose

The Open Evidence Envelope (OEE) is a small, deterministic data format for
sealing a JSON payload or an agent trace so that later changes are detectable.
It is designed to be implemented without a blockchain, a server, or a specific
vendor.

OEE v0.1 has two envelope kinds:

1. An **evidence envelope** records one JSON payload and a digest of that
   payload.
2. An **agent trace envelope** records an ordered sequence of agent events with
   per-event digests, a chain digest, a Merkle root, and a digest of the whole
   trace.

Both kinds can be anchored with a local JSONL file anchor. The anchor format is
deliberately replaceable.

## 2. Scope

In scope for v0.1:

- Deterministic JSON encoding.
- SHA-256 digests with domain-separated prefixes.
- Evidence envelope schema and verification.
- Agent trace schema, event chaining, and Merkle root.
- Anchor record schema and a local file anchor.
- A command-line verifier with exit code 0 for valid and 1 for invalid.
- Three published golden vectors.

Out of scope for v0.1:

- Confidentiality or encryption.
- Trusted timestamps.
- External witnessing or public blockchain anchoring.
- Identity, signatures, and key management.
- Proving that the payload is true in the outside world.
- A network service or hosted verifier.

## 3. Terminology

- **Canonical bytes**: the UTF-8 bytes of the canonical JSON encoding.
- **Digest**: a lowercase, 64-character hexadecimal SHA-256 value.
- **Domain prefix**: an ASCII label prepended to bytes before hashing.
- **Envelope**: a JSON object whose fields are defined in this document.
- **Golden vector**: a published input and output pair that every
  implementation must reproduce byte for byte.

## 4. Canonical JSON profile

OEE uses a restricted JSON profile:

1. The value MUST be valid JSON with a top-level object or array where a schema
   requires an object.
2. Object keys are sorted lexicographically by Unicode code point.
3. There is no insignificant whitespace: separators are `,` and `:`.
4. Non-ASCII characters are escaped with `\uXXXX` (`ensure_ascii=true`).
5. The encoded text is UTF-8, without a byte-order mark.
6. Numbers MUST be finite JSON numbers. Producers SHOULD avoid floating-point
   values whose shortest representation is not stable across languages.

In Python terms, `canonical_bytes(value)` is equivalent to:

```python
json.dumps(
    value,
    sort_keys=True,
    separators=(",", ":"),
    ensure_ascii=True,
).encode("utf-8")
```

### 4.1 Compatibility canonical form

For compatibility with existing report code, the helper `canonical_json(value)`
first removes the following keys recursively from objects, then applies
`canonical_bytes`:

- `report_id`
- `generated_at`
- `timestamp`

`canonical_json` is a compatibility helper only. Envelope, event, trace, and
anchor digests use `canonical_bytes` on the complete hashed object. A field is
never removed from an envelope document before hashing.

## 5. Hash construction

All hashes are SHA-256. All domain prefixes are ASCII and are included as
UTF-8 bytes. Digests are lowercase hexadecimal without a `0x` prefix.

| Purpose | Prefix |
| --- | --- |
| Evidence envelope | `OEE:envelope:v0.1:` |
| Trace event | `OEE:event:v0.1:` |
| Event chain | `OEE:chain:v0.1:` |
| Agent trace | `OEE:trace:v0.1:` |
| Anchor record | `OEE:anchor:v0.1:` |

The payload digest is the only digest without a domain prefix:

```text
payload_sha256 = hex(SHA-256(canonical_bytes(payload)))
```

## 6. Evidence envelope

An evidence envelope is a JSON object with exactly these fields. Unknown fields
MUST be rejected. The object is immutable once built.

| Field | Type | Required | Constraint |
| --- | --- | --- | --- |
| `oee_version` | string | yes | MUST be `"0.1"` |
| `envelope_id` | string | yes | non-empty |
| `payload_type` | string | yes | non-empty; identifies the payload schema |
| `created_at` | timestamp | yes | RFC 3339 with explicit UTC offset |
| `producer` | string | yes | non-empty |
| `payload` | object | yes | arbitrary JSON object |
| `payload_sha256` | digest | yes | SHA-256 of `canonical_bytes(payload)` |
| `previous_envelope_sha256` | digest or null | yes | links to a previous envelope |
| `envelope_sha256` | digest | yes | envelope digest, defined below |

Timestamps MUST include an explicit offset. The serialized timestamp text is
part of the hashed document, so producers SHOULD use UTC (`Z`) for
interoperability.

### 6.1 Evidence envelope digest

Let `E` be the envelope as a JSON object and let `E \ {envelope_sha256}` mean
the object with only the `envelope_sha256` member removed. Then:

```text
envelope_sha256 =
  hex(SHA-256(UTF8("OEE:envelope:v0.1:") ||
              canonical_bytes(E \ {envelope_sha256})))
```

The following fields are therefore covered by `envelope_sha256`:
`oee_version`, `envelope_id`, `payload_type`, `created_at`, `producer`,
`payload`, `payload_sha256`, and `previous_envelope_sha256`.

`previous_envelope_sha256` is `null` for the first envelope in a sequence. A
producer MAY set it to the `envelope_sha256` of a previous envelope.

## 7. Agent trace envelope

An agent trace envelope is a JSON object with exactly these fields. Unknown
fields MUST be rejected. The object is immutable once built.

| Field | Type | Required | Constraint |
| --- | --- | --- | --- |
| `oee_version` | string | yes | MUST be `"0.1"` |
| `payload_type` | string | yes | MUST be `"agent.trace"` |
| `trace_id` | string | yes | non-empty |
| `created_at` | timestamp | yes | RFC 3339 with explicit UTC offset |
| `producer` | string | yes | non-empty |
| `events` | array | yes | at least one event |
| `event_chain_hash` | digest | yes | chain digest, defined below |
| `events_merkle_root` | digest | yes | Merkle root, defined below |
| `trace_sha256` | digest | yes | trace digest, defined below |
| `previous_trace_sha256` | digest or null | yes | links to a previous trace |

### 7.1 Trace event

Each element of `events` is a JSON object with exactly these fields. Unknown
fields MUST be rejected.

| Field | Type | Required | Constraint |
| --- | --- | --- | --- |
| `sequence` | integer | yes | `>= 0`; MUST be contiguous from `0` in the array |
| `event_type` | string | yes | one of `prompt`, `tool_call`, `decision`, `output`, `policy_check` |
| `occurred_at` | timestamp | yes | RFC 3339 with explicit UTC offset |
| `actor` | string | yes | non-empty |
| `content` | object | yes | arbitrary JSON object |
| `event_sha256` | digest | yes | event digest, defined below |

Event digest:

```text
event_sha256 =
  hex(SHA-256(UTF8("OEE:event:v0.1:") ||
              canonical_bytes(event \ {event_sha256})))
```

The event digest covers `sequence`, `event_type`, `occurred_at`, `actor`, and
`content`.

### 7.2 Event chain

For events `e[0] ... e[n-1]` in array order, with `event_sha256` values already
computed:

```text
chain_0 = SHA-256(UTF8("OEE:chain:v0.1:") ||
                  bytes.fromhex(e[0].event_sha256))
chain_i = SHA-256(UTF8("OEE:chain:v0.1:") ||
                  chain_{i-1} ||
                  bytes.fromhex(e[i].event_sha256))
event_chain_hash = hex(chain_{n-1})
```

The chain is ordered. Reordering events changes the chain digest.

### 7.3 Events Merkle root

The Merkle tree is built over the ordered list of event digests. It uses
domain-separated leaf and node hashing:

```text
leaf(h) = SHA-256(0x00 || bytes.fromhex(h))
node(l, r) = SHA-256(0x01 || l || r)
```

The levels are built as follows:

1. Start with one leaf node per event digest, in order.
2. While a level has more than one node, pair consecutive nodes from left to
   right and hash each pair with `node(left, right)`.
3. If a level has an odd number of nodes, the last node is promoted unchanged
   to the next level.
4. A single event produces the root `leaf(event_sha256)`.
5. An empty event list is invalid.

The root is the lowercase hex digest of the final node. This construction is a
domain-separated binary Merkle tree with odd-node promotion.

### 7.4 Trace digest

Let `T` be the trace envelope object. Then:

```text
trace_sha256 =
  hex(SHA-256(UTF8("OEE:trace:v0.1:") ||
              canonical_bytes(T \ {trace_sha256})))
```

The following fields are covered by `trace_sha256`: `oee_version`,
`payload_type`, `trace_id`, `created_at`, `producer`, `events`,
`event_chain_hash`, `events_merkle_root`, and `previous_trace_sha256`.

## 8. Anchors

### 8.1 Anchor record

An anchor record is a JSON object with exactly these fields. Unknown fields
MUST be rejected.

| Field | Type | Required | Constraint |
| --- | --- | --- | --- |
| `anchor_type` | string | yes | `"file"` for the v0.1 local anchor |
| `anchor_id` | string | yes | non-empty; unique within the anchor |
| `subject_id` | string | yes | non-empty; envelope or trace identifier |
| `subject_type` | string | yes | non-empty; for example `evidence` or `trace` |
| `envelope_sha256` | digest | yes | digest of the anchored envelope |
| `anchored_at` | timestamp | yes | RFC 3339 with explicit UTC offset |
| `location` | string | yes | backend-specific locator |
| `record_sha256` | digest | yes | anchor record digest |

Anchor record digest:

```text
record_sha256 =
  hex(SHA-256(UTF8("OEE:anchor:v0.1:") ||
              canonical_bytes(record \ {record_sha256})))
```

### 8.2 Anchor protocol

An anchor backend implements two operations:

- `anchor(subject_id, subject_type, envelope_sha256) -> AnchorRecord`
- `verify(record) -> bool`

`verify(record)` returns `true` only when the record's own digest is valid and
the record is present in the backend.

### 8.3 File anchor

The v0.1 file anchor stores one canonical JSON anchor record per line in a
UTF-8 JSONL file:

```text
<canonical_bytes(record)>\n
```

Records are appended in order. Blank lines are ignored by the reference
reader. A malformed line makes the file invalid.

The file anchor provides local durability and tamper evidence only. It does
not provide a trusted timestamp, an external witness, or protection against an
attacker who can rewrite the whole file and recompute its digests.

## 9. Verification

A verifier MUST perform these steps in order:

1. Parse the input as a JSON object. Reject invalid JSON and non-object
   documents.
2. Branch on `payload_type`.
3. For `agent.trace`:
   - Validate the trace envelope and event schemas, rejecting unknown fields.
   - Check `oee_version == "0.1"`.
   - Check that `events` is non-empty.
   - Check that event sequences are exactly `0, 1, ..., len(events) - 1`.
   - Recompute each event digest and compare.
   - Recompute the event chain digest and compare.
   - Recompute the events Merkle root and compare.
   - Recompute `trace_sha256` and compare.
4. Otherwise, treat the document as an evidence envelope:
   - Validate the evidence envelope schema, rejecting unknown fields.
   - Check `oee_version == "0.1"`.
   - Recompute `payload_sha256` from `payload` and compare.
   - Recompute `envelope_sha256` and compare.
5. Return valid only if every required comparison matched.

Verification never mutates the input. A verification failure does not identify
which field was changed; it only says the document is not valid.

## 10. Command line

```text
python -m eri verify <path>
```

- Exit code `0`: the file contains a valid evidence envelope or agent trace.
- Exit code `1`: the file is missing, unreadable, invalid JSON, fails schema
  validation, or fails a digest comparison.

The command writes a single status line beginning with `VALID` or `INVALID`
to standard output.

## 11. Golden vectors

The authoritative machine-readable file is `eri/spec/GOLDEN_VECTORS.json`.
That file has top-level `oee_version`, `generated_at`, and `vectors` fields;
each element of `vectors` contains an `id`, an `expected` object with the hashes
the implementation must reproduce, and an `envelope` object.
Every implementation MUST reproduce the following values.

### 11.1 `report-climate-flare-screening-v1`

- Kind: evidence envelope.
- `envelope_id`: `env-climate-flare-screening-001`
- `payload_type`: `climate.flare_screening`
- `created_at`: `2026-01-15T09:00:00Z`
- `payload_sha256`:
  `7d09ddb1fa9d932935b68cf84b2a6d0b482449737fd9c595d2bb4407a47df6bc`
- `envelope_sha256`:
  `dc45a941f647a23ba73c72d5110fad66f6216160e85e59aa20c772b079501901`

### 11.2 `agent-trace-four-events-v1`

- Kind: agent trace.
- `trace_id`: `trace-climate-flare-screening-001`
- Events: `prompt`, `decision`, `tool_call`, `output`.
- `event_chain_hash`:
  `67cbcda8b4728ae7cb5603ed44c7bd7b211254a177b15523f186786d95c0bd93`
- `events_merkle_root`:
  `6af3a2d4065c3f50e161ce4a4b8da1cbcb33e31a72027f1c78f645e14940892a`
- `trace_sha256`:
  `6b67d081472ec56890d1ad70a2e12b2ac24906be79fba7c6acaa49935a344f63`

### 11.3 `agent-trace-tool-policy-v1`

- Kind: agent trace.
- `trace_id`: `trace-tool-policy-001`
- Events: `prompt`, `tool_call`, `policy_check`, `output`.
- `event_chain_hash`:
  `252d62ab6552db5c40cebb30b5fa411ffa7e1e73e84aed40214983513df8724a`
- `events_merkle_root`:
  `1ed562419928b15b00095b4cab6328bb83a3d049ab4e2facc0d5cccc8a1511a2`
- `trace_sha256`:
  `50a375286cbae5e698c300b21f5d7f212c07cd9fdbbfe206255f0b7c08142e4e`

## 12. Security properties and limitations

OEE v0.1 provides integrity detection for the bytes that are sealed:

- Changing a payload without updating `payload_sha256` and
  `envelope_sha256` is detected.
- Changing envelope metadata without updating `envelope_sha256` is detected.
- Changing an event, its order, the chain, the Merkle root, or trace metadata
  without recomputing all dependent digests is detected.
- Changing an anchor record without updating `record_sha256` is detected.

OEE v0.1 does not provide:

- Confidentiality: all payloads and traces are readable JSON.
- Trusted time: `created_at`, `occurred_at`, and `anchored_at` are claims by
  the producer or local clock.
- External immutability: an attacker who can rewrite the whole document and
  recompute every digest can produce a new self-consistent document. An
  external anchor or witness is required to detect that.
- Signer identity: no signature scheme is defined in v0.1.
- Truthfulness of the payload: valid hashes do not prove that the underlying
  report or agent action is correct.

## 13. Versioning

`oee_version` is `"0.1"` for this draft. Every domain prefix includes the
version. A future incompatible change MUST use a new version and new prefixes
rather than silently changing the v0.1 byte representation.
