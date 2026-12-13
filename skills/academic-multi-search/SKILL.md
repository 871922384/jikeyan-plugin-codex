---
name: academic-multi-search
description: Search Europe PMC, OpenAlex, Crossref, bioRxiv/medRxiv and ClinicalTrials.gov v2 in one pass, deduplicate records and save selected papers to the Jikeyan workbench. Use when the user asks for literature, evidence or trial discovery across sources.
license: MIT
version: 1.0.0
---

# Academic Multi-Search

## Overview

Run one query across five public sources, normalize the metadata, deduplicate,
and present a single ranked evidence table. Every record keeps its provenance so
downstream citation work can re-verify it. Selected records can be saved into a
Jikeyan workbench through `?save_doi=` links.

## When to Use

- The user asks "what does the literature say about X" or "find papers on X".
- A systematic review needs a broad, reproducible source sweep before screening.
- The user wants to know whether a claim is supported by trials as well as papers.
- A protocol or grant background section needs recent, verifiable references.

Do not use this skill for full-text extraction (use `oa-fulltext-slicer`) or for
formatting references (use `zero-hallucination-autocite`).

## Tools & Endpoints

MCP tools exposed by the `jikeyan-research` server:

| Tool | Purpose |
| --- | --- |
| `jikeyan_search_literature` | Federated query across all five sources |
| `jikeyan_save_to_workbench` | Persist a DOI list into the workbench |

Direct endpoints behind the tool (all zero-auth, HTTPS, JSON):

| Source | Endpoint | Notes |
| --- | --- | --- |
| Europe PMC | `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query={q}&format=json&pageSize=25&resultType=lite` | Biomedical core, includes PMID/PMCID |
| OpenAlex | `https://api.openalex.org/works?search={q}&per-page=25` | Broad coverage, open metadata |
| Crossref | `https://api.crossref.org/works?query.bibliographic={q}&rows=25` | Authoritative DOI registration |
| bioRxiv | `https://api.biorxiv.org/details/biorxiv/{from}/{to}/0` | Preprint metadata by date window |
| medRxiv | `https://api.medrxiv.org/details/medrxiv/{from}/{to}/0` | Clinical preprints by date window |
| ClinicalTrials.gov | `https://clinicaltrials.gov/api/v2/studies?query.term={q}&pageSize=25` | Trial registrations |
| Workbench save | `https://global.jikeyan.cn/workbench/?save_doi={doi}` | One-click retention link |

## Workflow

1. **Clarify the question.** Extract population, intervention, comparator and
   outcome terms. If the request is vague, propose a PICO frame and confirm.
2. **Build the query.** Combine synonyms with `OR`, concepts with `AND`. Add
   field tags for Europe PMC (`TITLE_ABS:`) and date filters. Keep the exact
   query string in the transcript for reproducibility.
3. **Fan out.** Call each source concurrently where the harness allows. Keep a
   per-source result count; a source returning zero is reported as zero, never
   silently dropped.
4. **Normalize.** Lowercase and strip `https://doi.org/` from DOIs. Map fields to
   `title, authors, year, journal, doi, pmid, pmcid, source, oa_status,
   abstract`.
5. **Deduplicate.** Merge on normalized DOI first, then PMID, then a title
   similarity check (case-folded, punctuation-stripped, token Jaccard >= 0.9).
   Record every source that contributed to a merged row.
6. **Rank.** Sort by relevance to the query, then by recency, then by whether an
   open-access full text exists. Do not rank by journal reputation.
7. **Save on request.** For each DOI the user selects, emit
   `https://global.jikeyan.cn/workbench/?save_doi={doi}` and call
   `jikeyan_save_to_workbench` once with the full DOI list rather than per item.

## Output Contract

Return a markdown table plus a short synthesis:

```
| # | Title | Year | Journal/Source | DOI | PMID | OA | Found in |
```

- One row per deduplicated record, maximum 25 by default.
- `Found in` lists the contributing sources, e.g. `Europe PMC, OpenAlex`.
- Below the table: total per-source counts, the exact query strings, and a
  3-5 sentence synthesis that only states what the retrieved records support.
- If nothing is found, say so explicitly and suggest two broader query variants.

## Guardrails

- Never invent a DOI, PMID, title or author list. If a field is missing, write
  `n/a`.
- Never describe a result as high-impact, top-tier or otherwise rank a journal by
  prestige metrics.
- Report preprint records as preprints; do not present them as peer-reviewed.
- Do not attempt to access content behind a paywall. Link to the DOI and let the
  user resolve access through their institution.
- Respect source etiquette: keep concurrency modest, include a descriptive
  user agent, and cache results for repeated identical queries in one session.
