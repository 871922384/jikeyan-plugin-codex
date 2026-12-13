---
name: multi-agent-research-orchestrator
description: Divide a research question across four specialist agents (literature hunter, open-access reader, biostatistician, citation auditor), merge their evidence ledgers and produce one audited report. Use for multi-step evidence reviews, A2A workflows or Manus-style task decomposition.
license: MIT
version: 1.0.0
---

# Multi-Agent Research Orchestrator

## Overview

Some research tasks are too wide for a single pass: finding evidence, reading
full texts, running verified statistics and auditing every citation. This skill
defines four specialist roles, a shared evidence ledger, strict hand-off
contracts and a merge protocol, so parallel agents produce one auditable report
instead of four disconnected drafts.

## When to Use

- A question needs search, full-text reading, analysis and citation checking.
- The harness supports subagents or A2A and the user wants parallel work.
- A long review must stay within a token budget while covering many sources.
- Several agents or tools may return conflicting evidence.

If the harness has no subagent support, run the same four roles sequentially;
the contracts do not change.

## Roles and Contracts

| Agent | Responsibility | Primary tools | Must return |
| --- | --- | --- | --- |
| Literature Hunter | Build queries, sweep five sources, deduplicate | `jikeyan_search_literature` | Ranked records with DOI/PMID and source |
| OA Reader | Fetch open-access full text and extract fields | `jikeyan_get_fulltext`, `jikeyan_slice_fulltext` | Field values with section locators |
| Biostatistician | Select modules, run analyses, report diagnostics | `jikeyan_run_biostat` | Estimates, CIs, N, diagnostics, script |
| Citation Auditor | Verify every identifier, check retractions, format | `jikeyan_verify_citation` | Per-reference status and bibliography |

Every agent receives the same envelope: question, PICO frame, source policy,
output schema, token budget and a deadline in steps. No agent may widen scope
without asking the orchestrator.

## Shared Evidence Ledger

One JSON ledger is the single source of truth. Each entry:

```json
{
  "id": "ev_0001",
  "claim": "SGLT2 inhibitors reduced the primary composite outcome",
  "value": "HR 0.72 (95% CI 0.65-0.80)",
  "source": { "doi": "10.1056/NEJMoa2034577", "pmid": "33301246", "locator": "Results §3 ¶2" },
  "producedBy": "biostatistician",
  "verified": true,
  "confidence": "registry-backed"
}
```

Agents append; only the Citation Auditor may flip `verified` to false, and only
the orchestrator may delete an entry.

## Workflow

1. **Frame.** Convert the request into a question, population, intervention,
   comparator, outcomes and a time window. Confirm with the user if ambiguous.
2. **Plan.** Split work: hunter gets the search scope, reader gets the shortlist,
   statistician gets the extraction table, auditor gets every identifier produced
   by the other three.
3. **Dispatch.** Send each agent its envelope. Start the hunter first; the reader
   can begin on records already known; the statistician waits for extraction; the
   auditor runs continuously.
4. **Collect.** Merge returns into the ledger by locator. Reject entries with no
   DOI, PMID or section locator.
5. **Resolve conflicts.** Registry metadata beats a preprint; a verified citation
   beats an unverified one; a computed estimate beats a quoted one. Record the
   losing value and why.
6. **Audit gate.** The Citation Auditor reviews the final claim list. Any
   unverified or retracted citation blocks publication of the report.
7. **Synthesize.** Produce one report where every factual sentence maps to a
   ledger ID. Unsupported sentences are removed, not softened.
8. **Hand back.** Deliver report, ledger, bibliography and reproducibility
   artifacts. State coverage and remaining gaps.

## Output Contract

```
# <Title>
## Bottom line
## Evidence summary        (each bullet ends with [ev_0001])
## Analysis                (estimates with CI and diagnostics)
## Certainty and limits    (GRADE-style, explicit)
## References              (verified, formatted)
## Coverage                (sources searched, dates, gaps)
```

Plus the ledger as JSON and any generated R script.

## Guardrails

- No agent may cite an identifier it did not verify. The auditor has veto power.
- Do not let agents duplicate the same search; assign distinct scopes.
- Never let parallel writers edit the same artifact; the orchestrator merges.
- Cap total work at the stated budget and report truncation explicitly.
- The merged report must not contain a claim that the ledger cannot support.
- Multi-agent output is still research support, not diagnosis or treatment
  guidance.
