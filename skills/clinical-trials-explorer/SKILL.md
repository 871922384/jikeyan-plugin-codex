---
name: clinical-trials-explorer
description: Search, compare and audit ClinicalTrials.gov API v2 records, including protocol design, eligibility, endpoints, arms, enrollment and posted results. Use when the user asks about registered trials, endpoint consistency or trial landscape.
license: MIT
version: 1.0.0
---

# Clinical Trials Explorer

## Overview

ClinicalTrials.gov is the primary public registry for interventional and
observational studies. This skill queries API v2, extracts the protocol and
results modules, and audits endpoint definitions, design features and enrollment
against each other so inconsistencies are visible instead of buried in a long
record.

## When to Use

- The user asks "which trials are studying X" or "what is the trial landscape for X".
- A protocol needs comparison of primary endpoints, phases, arms or sample sizes.
- A review needs to know whether results are posted for a set of trials.
- An endpoint definition must be checked for consistency with the stated design.

## Tools & Endpoints

| Tool | Purpose |
| --- | --- |
| `jikeyan_search_trials` | Query API v2 with filters and paging |
| `jikeyan_get_trial` | Fetch and normalize a single NCT record |

Direct endpoints:

| Endpoint | Use |
| --- | --- |
| `https://clinicaltrials.gov/api/v2/studies?query.term={q}&pageSize=50&pageToken={t}` | Free-text search |
| `https://clinicaltrials.gov/api/v2/studies?query.cond={c}&filter.overallStatus=RECRUITING` | Condition and status filters |
| `https://clinicaltrials.gov/api/v2/studies/{NCT}` | Full record for one trial |
| `https://clinicaltrials.gov/api/v2/studies?query.term={q}&fields=NCTId,BriefTitle,OverallStatus,Phase,EnrollmentCount,PrimaryOutcomeMeasure` | Field projection |

Useful query parameters: `query.intr`, `query.cond`, `query.spons`, `query.term`,
`filter.overallStatus`, `filter.phase`, `filter.studyType`,
`filter.advanced`, `sort`, `pageSize` (max 1000), `pageToken`.

## Workflow

1. **Frame the search.** Decide condition, intervention, phase, status and date
   window. Prefer structured parameters over free text where possible.
2. **Page responsibly.** Request `pageSize=100` or less, follow `nextPageToken`
   until the needed set is complete or a stated cap is reached. Record the total
   count returned by the API.
3. **Extract protocol fields.** For each study capture: NCT ID, brief and
   official title, overall status, phase, study type, allocation, intervention
   model, masking, primary purpose, enrollment (anticipated and actual), arms,
   interventions, primary and secondary outcome measures with time frames,
   eligibility key criteria, sponsor, start and completion dates, locations.
4. **Audit endpoints.** For each primary outcome record the measure, time frame
   and success criteria. Flag: multiple primaries without multiplicity language,
   endpoints that change between registration and results, time frames that do
   not match follow-up, and surrogate endpoints presented without a clinical
   outcome.
5. **Check results.** Note `hasResults`. Distinguish three states: results posted,
   results not posted, and trial withdrawn or terminated. Never infer a negative
   result from missing results.
6. **Compare across trials.** Build a landscape table. Group by mechanism, phase
   and population. Highlight differences in endpoint definition, comparator and
   enrollment size.
7. **Link out.** Provide `https://clinicaltrials.gov/study/{NCT}` for every row.

## Output Contract

Landscape table:

```
| NCT | Title (short) | Phase | Status | N (actual/planned) | Design | Primary endpoint | Results posted |
```

Then a per-trial audit block for any trial the user asks to inspect, followed by
a short synthesis. State the exact API query and retrieval date.

## Guardrails

- Registry entries can lag reality; always show the retrieval date and note that
  status may have changed.
- Never interpret an investigational intervention as safe or effective, and never
  recommend participation in a specific trial.
- Never state a result that is not posted in the record. "No results posted" is
  the correct finding.
- Do not merge two NCT IDs into one trial, and do not treat a sponsor's press
  release as registry data.
- Respect API etiquette: no aggressive paging loops, cache records within a
  session.
