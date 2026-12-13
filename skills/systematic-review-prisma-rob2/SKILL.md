---
name: systematic-review-prisma-rob2
description: Build and audit PRISMA 2020 flow diagrams with four-rule count conservation, assess randomized trials with RoB 2 traffic lights, and produce GRADE summary-of-findings tables. Use when conducting or checking a systematic review.
license: MIT
version: 1.0.0
---

# Systematic Review: PRISMA 2020, RoB 2 and GRADE

## Overview

A systematic review is an accounting exercise as much as a synthesis. This skill
enforces arithmetic conservation across the PRISMA 2020 flow, applies RoB 2 to
each outcome of each trial, and builds a GRADE summary-of-findings table whose
certainty ratings are traceable to stated reasons.

## When to Use

- Drafting or auditing a PRISMA 2020 flow diagram.
- Assessing risk of bias for randomized trials.
- Building a GRADE evidence profile or summary-of-findings table.
- Checking whether review counts, exclusions and included studies reconcile.
- Responding to a reviewer comment about flow numbers or certainty ratings.

## Tools & Endpoints

| Tool | Purpose |
| --- | --- |
| `jikeyan_prisma_check` | Validate flow arithmetic and emit a diagram spec |
| `jikeyan_rob2_assess` | Apply RoB 2 signalling questions per outcome |
| `jikeyan_grade_sof` | Generate a summary-of-findings table |

Local CLI:

```bash
jikeyan-r run prisma_check --input flow.json --out ./review
jikeyan-r run rob2 --input assessments.json --out ./review
jikeyan-r run grade_sof --input sof.json --out ./review
```

## PRISMA 2020 Conservation Rules

Let `I` be records identified, `D` duplicates removed, `S` records screened,
`E` records excluded at title/abstract, `R` reports sought for retrieval,
`N` reports not retrieved, `A` reports assessed for eligibility, `X` reports
excluded with reasons, `K` studies included.

The four rules that must hold exactly:

1. `S = I - D`
2. `R = S - E`
3. `A = R - N`
4. `K = A - X`

Additionally, every included study must appear in at least one synthesis, and
the number of reports must be at least the number of studies (one study can have
several reports).

When a number does not reconcile, report the residual and the most likely cause
(double counting across databases, screening done twice, a report linked to two
studies). Never adjust a count to force a match without the user's decision.

## Workflow

1. **Collect counts** from each database and register separately, plus the
   duplicate count from the reference manager.
2. **Run the four rules.** Produce a table of rule, expected, actual, residual.
3. **List exclusions** at full text with one reason per report, using a stable
   reason taxonomy (wrong population, wrong design, wrong outcome, duplicate,
   full text unavailable, other).
4. **Emit the diagram spec** with boxes and arrows in PRISMA 2020 order, ready
   for rendering.
5. **RoB 2 per outcome.** For each trial and each outcome, answer the signalling
   questions in five domains: randomization process, deviations from intended
   interventions, missing outcome data, measurement of the outcome, selection of
   the reported result. Derive domain judgments (`low`, `some concerns`, `high`)
   and the overall judgment using the standard algorithm: any high domain means
   high overall; otherwise any some-concerns domain means some concerns.
6. **Render traffic lights.** One row per study, one column per outcome, cells
   colored green, yellow, red with the judgment text, plus a distribution bar.
7. **GRADE.** For each outcome and comparison, start from the design (randomized
   trials start high), then rate five domains: risk of bias, inconsistency,
   indirectness, imprecision, publication bias. Downgrade only with a written
   reason and the evidence for it.
8. **Absolute effects.** Convert relative effects to absolute risk differences
   using the assumed comparator risk, and state the baseline risk source.

## Output Contract

Flow check:

```
| Rule | Expected | Actual | Residual | Likely cause |
| S = I - D | 1240 | 1240 | 0 | — |
```

RoB 2 matrix:

```
| Study | Outcome 1 | Outcome 2 | Overall |
| Smith 2023 | + | ! | ! |
```

with `+` low, `!` some concerns, `-` high, and a footnote per non-low judgment.

GRADE table columns: outcome, studies, participants, effect (relative and
absolute), certainty, and reasons for downgrade or upgrade.

## Guardrails

- Never alter a count, exclusion reason or judgment to make a diagram look tidy.
- RoB 2 is outcome-specific; do not emit a single per-study judgment without
  saying which outcome it refers to.
- A GRADE downgrade requires an explicit domain and reason; "low quality" alone
  is not a reason.
- Do not treat a preprint as peer-reviewed evidence without flagging it.
- Never fabricate an effect size, participant count or confidence interval; pull
  them from the verified extraction table.
