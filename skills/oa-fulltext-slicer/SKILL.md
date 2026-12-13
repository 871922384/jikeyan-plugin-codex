---
name: oa-fulltext-slicer
description: Fetch legal open-access JATS XML from Europe PMC and slice it into section-level evidence that fits a model context window. Use when the user needs Methods, Results, Discussion or table content from an open-access paper without truncation or context overflow.
license: MIT
version: 1.0.0
---

# Open-Access Full-Text Slicer

## Overview

Full papers are large. A single JATS XML file can exceed 200 KB, and naive
injection truncates the part that matters. This skill fetches the XML, parses it
into named sections, estimates size, and serves only the requested slices with
stable locators so later quotes can be traced back to a section and paragraph.

Only open-access records are eligible. Restricted records return an abstract at
most.

## When to Use

- The user asks for the Methods, Results, Discussion, limitations or a specific
  table from an open-access paper.
- A claim needs a verbatim quote with section context.
- A review needs consistent extraction of sample size, randomization, blinding
  and analysis population across many papers.
- A long PDF or XML would otherwise overflow the context window.

Do not use this skill to discover papers (use `academic-multi-search`).

## Tools & Endpoints

| Tool | Purpose |
| --- | --- |
| `jikeyan_get_fulltext` | Resolve a PMID/PMCID/DOI to open-access JATS XML |
| `jikeyan_slice_fulltext` | Return selected sections or paragraph ranges |

Direct endpoints:

| Endpoint | Purpose |
| --- | --- |
| `https://www.ebi.ac.uk/europepmc/webservices/rest/{source}/{id}/fullTextXML` | JATS XML for an open-access record, e.g. `PMC/PMC7027981` |
| `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:{pmid}&format=json&resultType=core` | Resolve PMID to PMCID and license |
| `https://www.ebi.ac.uk/europepmc/webservices/rest/{source}/{id}/supplementaryFiles` | Supplementary package when present |

## Workflow

1. **Resolve identity.** From a PMID, DOI or title, obtain the PMCID and the
   license string. If `isOpenAccess` is not `Y`, stop and return the abstract
   with a clear note.
2. **Fetch once, cache once.** Download the XML to a session cache keyed by
   PMCID. Never re-download the same record within a session.
3. **Parse structure.** Walk `body/sec` elements recursively. Each section gets
   `id`, `title`, `level`, `path` (e.g. `Methods > Statistical analysis`), and
   ordered paragraphs. Capture `table-wrap` and `fig` captions separately.
4. **Measure.** Estimate characters and approximate tokens (characters / 4) per
   section. Report the outline with sizes before sending any body text.
5. **Select.** Honor an explicit request (`Methods and Results`) or choose the
   smallest set of sections that answers the question. Default budget: 6000
   tokens of body text per turn.
6. **Slice.** If a section exceeds budget, split on paragraph boundaries, not
   mid-sentence. Return a window with `section_path`, `paragraph_range` and a
   `next_cursor` so the user can continue.
7. **Preserve locators.** Every returned paragraph carries `[PMCID §path ¶n]`.
   Quotes lifted into an answer must keep this locator.
8. **Extract on demand.** For structured extraction, return a JSON object with
   `design, sample_size, population, intervention, comparator, outcomes,
   statistical_methods, limitations` and a locator per field.

## Output Contract

First a compact outline:

```
PMC7027981 — Open access (CC BY) — 6 sections, ~14,200 tokens
1. Introduction (~1,900)
2. Methods (~4,100)
   2.1 Study design (~700)
   2.2 Statistical analysis (~1,200)
3. Results (~5,300)
...
```

Then the requested slices as markdown with locators, followed by a one-line
coverage note stating which sections were read and which were skipped.

## Guardrails

- Only open-access records. Never circumvent a paywall, proxy or license gate.
- Honor the license: CC BY allows reuse with attribution; CC BY-NC forbids
  commercial reuse; all-rights-reserved records are out of scope even if a PDF
  is technically reachable.
- Do not reproduce long verbatim passages beyond what the answer needs. Prefer
  paraphrase plus locator, and quote at most a few sentences.
- Tables and figures are cited by caption and locator, not re-rendered as data
  unless the values are present in the XML.
- Never claim a section was read if it was skipped or truncated.
