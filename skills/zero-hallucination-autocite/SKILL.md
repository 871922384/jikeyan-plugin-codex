---
name: zero-hallucination-autocite
description: Cross-verify every DOI and PMID against Crossref and Europe PMC before citing, then render Vancouver, APA 7, GB/T 7714-2015 or BibTeX. Use when producing a reference list, bibliography, grant citations or checking an existing manuscript reference section.
license: MIT
version: 1.0.0
---

# Zero-Hallucination AutoCite

## Overview

A citation is a factual claim about a real record. This skill verifies identity
first, formats second. Every reference is resolved against at least one
authoritative registry; unresolved or mismatched entries are reported as
unresolved instead of being silently repaired. Rendering supports Vancouver,
APA 7th edition, GB/T 7714-2015 and BibTeX from the same verified metadata.

## When to Use

- The user supplies a draft reference list and wants it checked.
- The user asks for citations in a specific style.
- A manuscript, thesis, grant or review needs a bibliography with working links.
- A claim needs a supporting reference and the exact source must be confirmed.

## Tools & Endpoints

| Tool | Purpose |
| --- | --- |
| `jikeyan_verify_citation` | Resolve and compare DOI/PMID metadata |
| `jikeyan_format_citations` | Render a verified set in a chosen style |

Direct endpoints:

| Endpoint | Use |
| --- | --- |
| `https://api.crossref.org/works/{doi}` | Authoritative DOI metadata, updates and retractions |
| `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:"{doi}"&format=json&resultType=core` | PMID/PMCID mapping and biomedical metadata |
| `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id={pmid}&retmode=json` | PubMed record check |
| `https://api.openalex.org/works/https://doi.org/{doi}` | Secondary corroboration |

## Workflow

1. **Inventory.** Extract every candidate reference with its claimed DOI, PMID,
   title, year, journal, volume, pages and authors.
2. **Resolve.** For each entry, query Crossref by DOI. If no DOI is present,
   search by exact title plus first author. Resolve PMID to DOI through Europe
   PMC when possible.
3. **Compare field by field.** Check title (fuzzy), first author surname, year,
   journal, volume, issue, pages and article number. Classify each entry:
   `verified`, `minor-mismatch` (formatting only), `major-mismatch` (wrong
   record) or `unresolved`.
4. **Check status.** Inspect Crossref `update-to`, `relation` and `update-policy`
   fields for retractions, expressions of concern and corrections. Flag any
   retracted record prominently.
5. **Report before formatting.** Present the verification table. Do not produce
   a clean bibliography while unresolved or major-mismatch entries remain, unless
   the user explicitly accepts them.
6. **Format.** Render the requested style from verified metadata only. Preserve
   the original DOI as a link. Keep author lists complete up to the style limit,
   then apply the ellipsis rule for that style.
7. **Round-trip check.** Re-parse the rendered list and confirm every DOI resolves
   and every count of authors, year and pages matches the registry.

## Style Rules

- **Vancouver**: `Authors. Title. Journal Abbrev. Year;Volume(Issue):Pages. doi:...`
  List up to six authors then `et al.`
- **APA 7**: `Author, A. A., & Author, B. B. (Year). Title. Journal, Volume(Issue), Pages. https://doi.org/...`
  Up to 20 authors, then ellipsis and final author.
- **GB/T 7714-2015**: `Authors. Title[J]. Journal, Year, Volume(Issue): Pages.`
  Up to three authors then `等`/`et al.`; Chinese records use full-width
  punctuation consistently.
- **BibTeX**: one `@article`/`@inproceedings` entry per record with `doi`, and a
  `note` field for preprint or dataset types.

## Output Contract

```
| # | Claimed | Status | Registry record | Action |
```

Followed by the rendered bibliography in a fenced block, then a summary line:
`verified N, minor-mismatch N, major-mismatch N, unresolved N, retracted N`.

## Guardrails

- Never generate a plausible-looking DOI, PMID or page range. Missing means
  missing.
- Never "fix" a reference by guessing a similar paper. A major mismatch is
  reported, not silently replaced.
- Never omit a retraction flag to make a list look clean.
- Do not fabricate journal abbreviations; use the registry value or the full
  title.
- Keep the user's own reference numbering stable when they asked for in-text
  renumbering to be preserved.
