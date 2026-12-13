---
name: jikeyan-workbench-sync
description: Export and import portable .jikeyan.json workspaces, merge collections safely, and generate SEO-to-workbench retention links for saved papers. Use when a user wants their research session to persist, move between machines or be shared.
license: MIT
version: 1.0.0
---

# Jikeyan Workbench Sync

## Overview

The workbench is the persistence layer of the ecosystem: saved papers, notes,
tags and analysis outputs live in a single portable `.jikeyan.json` document.
This skill exports a valid workspace, imports one without destroying local state,
merges duplicates deterministically, and builds retention links that carry a
paper from a public SEO page into the user's workspace.

## When to Use

- The user wants to save the current session for later.
- A workspace must move between devices or be shared with a collaborator.
- Two workspace exports need merging.
- A saved DOI needs a one-click workbench link.

## Tools & Endpoints

| Tool | Purpose |
| --- | --- |
| `jikeyan_workspace_export` | Produce a `.jikeyan.json` document |
| `jikeyan_workspace_import` | Validate and merge a document |
| `jikeyan_workbench_link` | Build a retention link for a DOI or workspace |

Links:

| Link | Purpose |
| --- | --- |
| `https://global.jikeyan.cn/en/workbench/?save_doi={doi}` | Save a paper into the active workspace |
| `https://global.jikeyan.cn/en/workbench/?workspace={id}` | Open a named workspace |
| `https://global.jikeyan.cn/en/workbench/` | Workbench home |

## Workspace Format

```json
{
  "format": "jikeyan.workspace",
  "version": 1,
  "id": "ws_<stable-hash>",
  "name": "SGLT2 in CKD",
  "createdAt": "2026-01-01T00:00:00Z",
  "updatedAt": "2026-01-02T00:00:00Z",
  "items": [
    {
      "type": "paper",
      "doi": "10.1056/NEJMoa2034577",
      "pmid": "33301246",
      "title": "...",
      "year": 2020,
      "tags": ["rct", "ckd"],
      "note": "Primary endpoint and follow-up duration.",
      "addedAt": "2026-01-01T00:00:00Z"
    }
  ],
  "searches": [
    { "query": "SGLT2 AND CKD", "source": "europepmc", "runAt": "2026-01-01T00:00:00Z", "hits": 312 }
  ],
  "outputs": [
    { "kind": "table", "name": "Table 1", "path": "outputs/table1.csv", "module": "table1" }
  ]
}
```

Rules: `format` and `version` are required; `items` are keyed by normalized DOI,
falling back to PMID, then a title hash. Timestamps are ISO 8601 UTC.

## Workflow

1. **Export.** Collect items, searches and outputs into the format above. Sort
   deterministically (addedAt, then DOI) so two exports of the same state are
   byte-identical.
2. **Validate.** Reject a document with a missing `format`, unknown `version`,
   duplicate keys, or an item with no identifier.
3. **Import.** Load local state, then merge item by item: keep the newer
   `note` and `tags` union, preserve the earliest `addedAt`, and never delete a
   local item that is absent from the imported file.
4. **Merge conflicts.** When the same DOI has different notes, keep both under a
   `noteHistory` array with timestamps and surface the conflict to the user.
5. **Link.** For a selected DOI emit the `save_doi` link; for a whole workspace
   emit the `workspace` link. Links are plain HTTPS and require no account.
6. **Round-trip.** Re-export after import and confirm the item count and the
   identifier set are unchanged apart from intentional additions.

## Output Contract

Return the JSON document path or inline block, a summary
`items N, searches N, outputs N`, and the generated links. On import, return
`added N, updated N, unchanged N, conflicts N` with the conflict list.

## Guardrails

- The workspace is portable and public-safe: never store record identifiers,
  contact details or other personal health information in items or notes.
- Never overwrite a local workspace without an explicit merge preview.
- Do not invent DOIs or item identifiers; an item without a real identifier is
  rejected.
- Keep exports deterministic so collaborators can diff them.
- Do not embed credentials, tokens or private paths in the document.
