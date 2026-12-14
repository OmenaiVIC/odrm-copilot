# Eri Grant Calendar

**Status:** Working draft for CTO review.
**Date:** 2026-12-15.
**Scope:** Non-dilutive funding and public-interest grants for Eri, the Open
Evidence Envelope project.

## 1. Operating rules

- No external deadline is treated as confirmed until the funder's current call
  is checked and recorded in this file.
- Rows marked `verify` are research tasks, not commitments to submit.
- The Mozilla Fellowship 2027-2028 row is active. NLnet, Sloan, and foundation
  rows are candidate programs; program names, eligibility, and dates can change.
- The Stellar Community Fund row is separate from Eri's Sprint 2 work. The
  existing Valoris SCF plan is owned by the Valoris application, not by Eri.
- Every submission needs CTO approval, a budget, and a named owner.
- Do not submit the Mozilla LOI until the extraction link resolves and the
  founder has reviewed the Builder Profile for voice and accuracy.

## 2. Calendar

| Date | Item | Type | Status | Next action | Owner |
|---|---|---|---|---|---|
| 2026-12-14 | Sprint 1 gates and evidence package | Internal | Audited; committed as `9477499`; docs follow-up `43d086e`; LOI form map committed | Rerun Eri tests; review field map | CTO |
| 2026-12-15 | Mozilla LOI form content map | Mozilla Fellowship 2027-2028 | Submission-ready field map | Fill `[CITY]`; founder writes Builder Profile | CTO |
| 2026-12-17 morning | Extract `eri/` to `OmenaiVIC/eri` | Internal | Planned | `git subtree split -P eri -b eri-main`; push; add README, LICENSE, CONTRIBUTING, CODE_OF_CONDUCT; verify link | Engineering |
| 2026-12-17 evening | Mozilla Fellowship 2027-2028 LOI submission | Mozilla Fellowship 2027-2028 | Target; external deadline 2026-12-17 11:59 PM PT = 2026-12-18 08:59 Lagos | Submit TFAForms; screenshot confirmation; add submitted row | CTO |
| Rolling | SCF Build Award follow-up | Stellar | `verify` | Confirm Valoris award status; define any Eri follow-on | CTO |
| Rolling | Macro Grants | Macro Grants | Outreach (~USD 25K) | Follow up; compute + audit | CTO |
| Applied | 16VC Founder Grants | 16VC | Applied (USD 10K) | Track decision | CTO |
| 2027-01-15 | Cambridge Africa Climate Collaborative | Research fund | Research; dates `verify` | Check eligibility and African climate fit | Grants |
| 2027-01-15 | Sprint 2 plan: external anchor and threat model | Internal | Planned | CTO approval before implementation | Engineering |
| 2027-01-31 | AI4D RICH Hub | African-led responsible AI | Research; dates `verify` | Up to USD 200K; check eligibility | Grants |
| 2027-02-15 | NLnet NGI Zero call | NLnet | Research; dates `verify` | Check eligibility and next deadline | Grants |
| 2027-03-01 | Mozilla Foundation / public-interest AI program | Mozilla | `verify` | Confirm whether distinct from Fellowship 2027-2028 | Grants |
| 2027-04-15 | Sloan Foundation exploratory inquiry | Sloan | Research; dates `verify` | Check LOI requirements and fit | Grants |
| 2027-05-15 | Pilot partner commitments | Internal | Planned | Secure two letters of interest | Product |
| 2027-06-15 | Sprint 3 tracer and public demo | Internal | Planned | Publish integration guide | Engineering |
| 2027-06-30 | Q2 funding checkpoint | Internal | Planned | Review pipeline and runway | CTO |
| 2027-09-15 | Independent security review | Internal | Planned | Scope review and select reviewer | Engineering |
| 2027-09-30 | OEE v1.0 candidate release | Internal | Planned | Publish review and remediation record | Engineering |
| 2027-12-15 | Annual review and 2028 pipeline | Internal | Planned | Renew or expand funding plan | CTO |

## 2.1 Submission log

Record a row only after the submission confirmation is saved locally.

| Submitted on | Opportunity | Confirmation |
|---|---|---|
| _not submitted_ | Mozilla Fellowship 2027-2028 LOI | _pending_ |

## 3. Submission checklist

For each external opportunity:

1. Confirm the program is open and the deadline in the funder's own materials.
2. Record the exact URL, deadline, award range, and eligibility notes here.
3. Confirm that the work is not already funded by another award.
4. Prepare a one-page summary, budget, timeline, and open-source commitment.
5. Get CTO approval.
6. Record the submission date and decision in this calendar.

## 4. Funding dependencies

- Sprint 2 external anchoring is the strongest technical milestone for funders
  because it turns a local tamper-evident record into an independently witnessed
  one.
- The independent security review is a prerequisite for any claim that OEE v1.0
  is ready for high-stakes use.
- Pilot partners are a prerequisite for a credible public-interest narrative;
  no partner is committed at this writing.
- Mozilla support is not assumed. The LOI is submission-ready but not submitted;
  the project must keep operating without it.

## 5. Review cadence

Review this calendar on the first business day of each month. Update statuses
only after checking the funder's current materials. Keep the table in date order
and move completed rows to a short archive section rather than deleting them.
