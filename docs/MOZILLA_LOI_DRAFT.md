# Mozilla Fellowship 2027-2028 - LOI Form Content

**Status:** Submission-ready field map. The Builder Profile prose is to be typed
into the TFAForms textarea by the founder, in their own voice (RFP AI-use
policy).
**Deadline:** 2026-12-17 11:59 PM PT = 2026-12-18 ~8:59 AM Lagos (UTC+1).
**Submit target:** 2026-12-17 evening Lagos, after extraction and before local
midnight.
**Supersedes:** The previous grant-proposal draft in this file. This is a form
field map for the Mozilla Fellowship 2027-2028 LOI, not a grant proposal.

## Form entry point

- Landing page: https://www.mozillafoundation.org/en/what-we-do/grantmaking/fellowship/2027-call-for-applications/
- LOI form: TFAForms URL (save progress / resume; token valid until ~14 Jan
  2027)
- Reached via the landing page. Do not rely solely on the token URL; refresh
  from the landing page on submission day.

## Section 1 - Applicant Information & Eligibility

| Field | Value |
|---|---|
| Full Name | Victor Omenai |
| Preferred Name | Victor |
| Email Address | omenaivictor@gmail.com |
| Current Location (City, Country) | `[CITY]`, Nigeria - founder must fill in |
| Current Role & Organization/Affiliation | Lead Product & Systems Architect, Valoris (Eri project) |
| LinkedIn Profile URL | https://www.linkedin.com/in/victor-olumese-omenai/ |
| GitHub URL | https://github.com/OmenaiVIC |
| Builder Profile | See Builder Profile below - 200 words max, founder's own voice |
| Professional Website/Portfolio URL | https://odrm-copilot.vercel.app/?demo=true |
| Years of Relevant Professional Experience | 11-15 |
| Fellowship Availability | Yes |
| Legal Eligibility | Yes |

## Builder Profile (200 words max) - facts and structure

The RFP prompt: "Do you have a public link that we can open: a repo, demo,
dataset, deployment, paper, or recording of a performance that we can view?"
The RFP also says: "Show us the thing... Tell us who uses it and how you know."

### Facts to work in (do not invent, do not pad)

- **Eri** - https://github.com/OmenaiVIC/eri - OEE v0.1 spec, `eri` Python
  package (canonical JSON, Merkle root, `EvidenceEnvelope`,
  `AgentTraceEnvelope`, file anchor, CLI), 56 tests, three golden vectors.
  Extraction target: 17 Dec 2026; verify the link resolves before submission.
- **Valoris** - https://odrm-copilot.vercel.app/?demo=true - climate flare-gas
  screening flagship, 724 backend + 87 frontend tests.
- **Soroban Testnet contract** -
  `CAHKR2NWLYLUQZOQDAIKK5EPLCIAIOHGV5T5UDNILRHGMWNPF5C272PE` - SEP-0055 build
  attestation.
- **CineX** - creative-sector financing platform on Bitcoin/Stacks - 322
  contract + 235 backend tests, 34 creative-community stakeholders.
- **Career shape** - 10+ years in programme development, grants, and operations
  (2014-present); technical shipping since 2025.
- **Status** - pre-seed, live demo, no pilot users yet.

### Structural scaffold (use as outline, write prose yourself)

1. What I build: tamper-evident AI agent traces - open protocol + open-source
   verifier, anchored on Stellar by default, chain-agnostic.
2. What exists now: Eri repo + Valoris live demo + Soroban contract + test
   counts.
3. The gap: the IETF agent audit trail draft (Oct 2026) defines the format, but
   no productized verifiable layer exists; African AI deployers (health,
   climate, agriculture) must prove compliance to donors and regulators without
   trusting a vendor.
4. Status: pre-seed; live demo; no pilots yet.
5. Career: 10+ years programme/grants leadership now applied to shipping
   open-source technical systems.

### Links to embed inline

- https://github.com/OmenaiVIC/eri
- https://odrm-copilot.vercel.app/?demo=true
- https://github.com/OmenaiVIC/odrm-copilot

### DO NOT

- Copy-paste prose from this file. The RFP flags AI-generated text.
- Claim pilot users, partnerships, or grants not yet secured.
- Overclaim seniority - say "10+ years in grants/programme leadership, now
  shipping open-source technical systems."
- Use "revolutionary," "passionate about," or "my mission."
- Exceed 200 words.
- Submit before the extraction link resolves.

## Section 2 - Fellowship Track and Focus

| Field | Value |
|---|---|
| Track | Track II: Independent Fellow |
| Primary Issue Area | Shared security and audit infrastructure for small organizations |
| If Wildcard, explain (50 words) | N/A - not Wildcard |

## Submission timing

1. **2026-12-17 morning Lagos** - extract `eri/` to `OmenaiVIC/eri`; verify the
   repo and the Eri link resolve; add README, LICENSE (MIT), CONTRIBUTING, and
   CODE_OF_CONDUCT to the new repository.
2. **2026-12-17 evening Lagos** - submit the TFAForms LOI. Deadline is 11:59 PM
   PT on 17 Dec = 8:59 AM Lagos on 18 Dec. Do not wait for Friday morning.
3. **Record** - screenshot the submission confirmation, save it locally, then
   add a row to `docs/GRANT_CALENDAR.md`:
   `2026-12-17 | Mozilla Fellowship 2027-2028 LOI | submitted`.

## Fallback

If extraction fails on 17 Dec, submit with
`https://github.com/OmenaiVIC/odrm-copilot/tree/main/eri` and record the
submission-time state in the calendar. The repo link must resolve at submission
time.
