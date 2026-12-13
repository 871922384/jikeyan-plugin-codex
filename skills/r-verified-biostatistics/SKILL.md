---
name: r-verified-biostatistics
description: Route a clinical or observational analysis request to the correct R 4.6.1 verified CLI among 42 modules, including Table 1/2, meta-analysis, network meta-analysis, survival, AFT, competing risks, propensity matching, mixed models, 4PL, interrupted time series, Bayesian designs, mediation, subgroup and nonparametric tests.
license: MIT
version: 1.0.0
---

# R-Verified Biostatistics

## Overview

The Jikeyan clinical toolchain ships 42 analysis modules executed on R 4.6.1,
each validated against golden outputs. This skill selects the right module,
checks the input contract, runs it with explicit parameters, and reports
estimates with uncertainty and diagnostics. The model never computes statistics
by hand; it dispatches to a verified CLI and interprets the returned objects.

## When to Use

- The user provides a dataset and asks for a baseline table, comparison table or
  adjusted analysis.
- An effect estimate, confidence interval, hazard ratio or odds ratio is needed.
- A review needs pooled estimates, heterogeneity, or a network comparison.
- A dose-response, time-series or Bayesian design question needs a validated
  implementation.
- A methods section needs an analysis that can be reproduced exactly.

Do not use this skill to choose a study design from scratch; confirm the design
first, then select the module.

## Tools & Endpoints

| Tool | Purpose |
| --- | --- |
| `jikeyan_list_biostat_modules` | Enumerate the 42 modules and their parameters |
| `jikeyan_run_biostat` | Execute one module with a JSON parameter object |
| `jikeyan_get_run_artifact` | Retrieve tables, figures and the R script |

Direct CLI form (same modules, local install):

```bash
jikeyan-r list
jikeyan-r run <module> --input data.csv --params params.json --out ./results
```

## Module Routing Table

| User need | Module | Notes |
| --- | --- | --- |
| Baseline characteristics by group | `table1` | Continuous: mean (SD) or median (IQR); categorical: n (%); optional SMD |
| Outcome or adverse-event comparison | `table2` | Stratified tests with effect estimates |
| Pairwise meta-analysis | `meta` | DL, REML and HK estimators; I-squared, tau-squared, prediction interval |
| Network meta-analysis | `nma` | Frequentist contrast model, consistency check, ranking probabilities |
| Kaplan-Meier and Cox models | `survival` | Log-rank, unadjusted and adjusted HR, PH diagnostics |
| Accelerated failure time | `aft` | Weibull, lognormal, log-logistic; time-ratio reporting |
| Competing risks | `cif` | Cumulative incidence, Fine-Gray subdistribution model |
| Propensity score matching | `psm` | Logistic or CBPS, caliper, balance diagnostics, matched effect |
| Linear mixed models | `lmm` | Random intercepts and slopes, REML, ICC |
| Four-parameter logistic | `4pl` | Dose-response curve, EC50 with CI, goodness of fit |
| Interrupted time series | `its` | Segmented regression, autocorrelation adjustment |
| Difference-in-differences | `did` | Two-group two-period and staggered adoption variants |
| Bayesian Simon two-stage | `bayesian_simon` | Stopping boundaries, posterior predictive |
| BOIN dose finding | `boin` | Escalation and de-escalation with overdose control |
| Mediation analysis | `mediation` | Natural direct and indirect effects, bootstrap CI |
| Subgroup and interaction | `subgroup` | Interaction tests, forest plot, multiplicity note |
| Nonparametric comparison | `nonparametric` | Mann-Whitney, Kruskal-Wallis, permutation, bootstrap |

The remaining modules cover sensitivity analyses, missing-data multiple
imputation, diagnostic accuracy, agreement and calibration; enumerate them with
`jikeyan_list_biostat_modules` before claiming a module exists.

## Workflow

1. **Fix the question.** State the estimand, the comparison, the outcome type
   (continuous, binary, time-to-event, count, ordinal) and the unit of analysis.
2. **Inspect the data.** Confirm columns, types, group labels, missingness and
   whether rows are independent. Report any column that violates the module's
   contract instead of coercing silently.
3. **Declare assumptions.** Normality, proportional hazards, positivity,
   consistency, no unmeasured confounding, missing-at-random. Note which are
   testable and which are not.
4. **Select one primary module.** Use the routing table. If two modules could
   apply, pick the one matching the estimand and offer the other as a sensitivity
   analysis.
5. **Run with explicit parameters.** Pass reference levels, confidence level,
   estimator, correction method and seed. Never rely on hidden defaults for
   anything that changes the estimate.
6. **Read diagnostics.** Check convergence, separation, balance (standardized
   differences under 0.1), heterogeneity, proportional hazards and effective
   sample size. A failed diagnostic is reported, not smoothed over.
7. **Report.** Effect estimate with 95% CI and exact p value, the test or model
   name, sample size per group, and the R version and module version.
8. **Ship reproducibility.** Return the generated R script and a parameter file
   alongside the tables.

## Output Contract

```
Analysis: <module> on R 4.6.1 (module vX.Y.Z)
Estimand: <...>   N = <n> (group A <nA>, group B <nB>)
Primary estimate: <value> (95% CI <lo> to <hi>), p = <...>
Diagnostics: <converged / balance / PH / heterogeneity results>
Caveats: <assumption violations, missingness, multiplicity>
```

Tables follow the journal-ready format: one header row, units in the stub,
estimates aligned, no color, footnotes for tests and abbreviations.

## Guardrails

- Statistics describe data, not patients. Never turn an estimate into a
  treatment recommendation or a diagnostic conclusion.
- Never fabricate a number, p value, CI or sample size. If a module cannot run,
  report why.
- Do not run an unplanned subgroup or model search to find significance; declare
  analyses before looking at results.
- Always report uncertainty. A point estimate without a CI is incomplete.
- Do not silently drop missing data; state the handling and the resulting N.
- Keep patient-level inputs de-identified; refuse record identifiers.
