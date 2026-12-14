# Letter of Intent - Eri: Open Evidence Envelope for AI Agents

**Draft status:** Internal draft for CTO review. Not submitted. Contact,
budget amounts, and external dates must be confirmed before sending.

| | |
|---|---|
| Date | 2026-12-14 |
| To | Mozilla Fellowship 2027-2028 (Letter of Intent) |
| From | Valoris (Eri project) |
| Contact | `[name, role, email]` |
| Subject | Support for an open, verifiable evidence format for AI agent outputs |

## 1. What we are proposing

Eri is building the Open Evidence Envelope (OEE), a small open standard and
reference implementation for sealing a JSON payload or an AI agent trace so that
later changes are detectable. The goal is simple: an agent should be able to
produce a portable record that a third party can verify without trusting the
agent vendor, a proprietary dashboard, or a private database.

Sprint 1 (December 2026) delivers:

- OEE v0.1, a public specification for evidence envelopes and agent traces.
- A Python reference implementation with deterministic canonical JSON, SHA-256
  domain separation, event chaining, and a Merkle root.
- Three published golden vectors, including a four-event agent trace and a
  tool-call plus policy-check trace.
- A local JSONL file anchor and a command-line verifier.
- A test suite that reproduces the golden hashes and rejects one-field tampering.

The package is deliberately standalone. It does not depend on Valoris, our
methane-screening application, and it is designed to be extracted into its own
repository on 18 December 2026.

## 2. The gap

AI agents increasingly make or inform high-stakes decisions, but their records
are usually logs controlled by the operator. A log can be edited, truncated, or
reconstructed after the fact. Existing observability tools are useful for
debugging, but they rarely produce a compact artifact that an external auditor,
regulator, or community can verify on its own.

This gap matters most where evidence is contested and resources are scarce:
methane abatement, environmental permits, public procurement, benefit
eligibility, and community monitoring. The people affected by an automated
decision often cannot inspect how it was produced or whether the record was
changed.

## 3. What Mozilla funding would support

We are seeking support for the next three milestones:

1. **External anchoring and threat model (Sprint 2, Q1 2027).** Add an
   independent anchor so the envelope hash can be witnessed outside the
   producer's control, publish the Eri threat model, and document retention and
   redaction rules.
2. **Agent tracing and adoption (Sprint 3, Q2 2027).** Build a minimal tracer
   for a widely used agent framework, publish integration guidance, and run two
   public-interest pilots with partners who handle sensitive decisions.
3. **Independent review and release (Q3 2027).** Commission a focused security
   review of the hashing and verification code, publish the review, and ship a
   stable OEE v1.0 candidate with a public verifier.

We are not requesting funds to build a proprietary product or a hosted service.
The specification, reference implementation, golden vectors, and integration
guidance will remain open source under the MIT License. Mozilla support would
pay for engineering time, independent review, documentation, and pilot
coordination.

## 4. Why Mozilla

Eri advances several Mozilla priorities at once: trustworthy AI, transparency
and accountability, open standards, and technology that serves the public rather
than only well-resourced institutions. The work is protocol-level and
vendor-neutral, so it can be adopted by many agents and platforms instead of
becoming another silo.

We are also committed to honest scope. OEE v0.1 detects tampering; it does not
prove that a payload is true, and a local file anchor is not an independent
witness. The proposal funds the external anchor and review needed to make the
stronger claim responsibly.

## 5. Budget and timeline

| Item | Amount | Timing |
|---|---|---|
| Engineering, specification, and documentation | `[amount]` | Q1-Q3 2027 |
| Independent security review | `[amount]` | Q3 2027 |
| Pilot coordination and travel | `[amount]` | Q2-Q3 2027 |
| Contingency | `[amount]` | Q3 2027 |
| **Total** | **`[amount]`** | |

The Fellowship 2027-2028 ceiling referenced in the current call is USD 125,000
across 10 fellows and 12 months; the total above must sit at or under that
figure. We can start within 30 days of an award. The first milestone is a public
threat model and an external-anchor design review; both are useful even if
later milestones change.

## 6. What we will report

- Quarterly public progress notes in the Eri repository.
- A reproducible test command and golden-vector check for every release.
- A public security-review report and remediation record.
- A short pilot report describing what worked, what failed, and what we changed.

## 7. Closing

This letter is an expression of intent, not a grant application. It contains no
confidential information. We would welcome the chance to discuss whether the
program's current priorities fit this work, and to tailor the budget and
milestones to the funder's requirements.

Sincerely,

`[name]`
`[role]`, Eri project
`[email]`
