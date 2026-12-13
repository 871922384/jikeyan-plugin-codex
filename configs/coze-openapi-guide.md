# Connecting Jikeyan Research to Coze (OpenAPI Plugin)

Coze plugins speak OpenAPI 3.x over HTTPS. The Jikeyan deployment publishes a
machine-readable OpenAPI document that Coze can import directly.

- OpenAPI document: `https://global.jikeyan.cn/api/v1/openapi.json`
- Base URL: `https://global.jikeyan.cn`
- Authentication: none (public, zero-auth endpoints)

## 1. Create the plugin

1. Open the Coze workspace, choose **Plugins → Create plugin**.
2. Select **Import from URL** and paste
   `https://global.jikeyan.cn/api/v1/openapi.json`.
3. Set the plugin name to `jikeyan_research` and confirm the import. Coze reads
   the path, query and request-body definitions from the document.

If URL import is unavailable, select **Import from file** and upload the same
OpenAPI JSON downloaded with:

```bash
curl -fsSL https://global.jikeyan.cn/api/v1/openapi.json -o jikeyan-openapi.json
```

## 2. Configure authentication

Every operation in the document is public. Choose **No authentication** and
leave the header fields empty. The service issues no keys and requires no
environment variables.

## 3. Map the operations

| Operation | Path | Purpose |
| --- | --- | --- |
| `search_literature` | `GET /api/v1/search` | Europe PMC, OpenAlex, Crossref, bioRxiv/medRxiv, ClinicalTrials.gov v2 |
| `get_fulltext` | `GET /api/v1/fulltext` | Open-access JATS XML sections by PMID or DOI |
| `verify_citation` | `POST /api/v1/citations/verify` | DOI/PMID cross-verification and formatted output |
| `search_trials` | `GET /api/v1/trials` | ClinicalTrials.gov v2 protocol search |
| `run_biostat` | `POST /api/v1/biostat` | R 4.6.1 verified clinical analysis modules |
| `save_workspace` | `POST /api/v1/workspace` | Persist `.jikeyan.json` workspace snapshots |

The exact operation IDs are authoritative in `openapi.json`; treat this table as
a navigation aid and confirm names after import.

## 4. Attach to a bot

1. Open the bot, go to **Plugins** and add `jikeyan_research`.
2. Add a prompt hint so the model prefers the plugin, for example:
   `When the user asks for literature, trial or statistical evidence, call the jikeyan_research plugin before answering.`
3. Set the request timeout to at least 30 seconds. Multi-source search and R
   modules can take several seconds on first cold start.

## 5. Verify

Ask the bot: *"Search Europe PMC for 2025 meta-analyses on SGLT2 inhibitors in
heart failure and list the top 5 with DOIs."* A successful call returns a JSON
array with `title`, `doi`, `pmid`, `source` and `year`. Empty results usually
mean the query was too narrow, not a plugin failure.

## Guardrails

- The plugin returns research metadata and computed statistics, not medical
  advice. Do not present outputs as diagnosis or treatment recommendations.
- Never send protected health information (names, record numbers, contact
  details) in prompts; only aggregate or de-identified inputs are supported.
- Respect publisher terms: full text is available only for open-access records.
