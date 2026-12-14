# Jikeyan Scholar & Clinical Research Plugin

Multi-harness AI agent plugin for the **100× Jikeyan Scholar ecosystem**:
36 zero-auth MCP tools, 42 R 4.6.1 verified clinical CLIs, 24.7M SEO research
pages and `/workbench/` retention links — installable in OpenAI Codex, Claude
Code, OpenClaw, Cursor, Windsurf, VS Code / Cline and any A2A-compatible
multi-agent runtime.

- Zero API keys, zero environment variables, zero runtime dependencies.
- Eight reusable workflow skills with explicit evidence and safety guardrails.
- One installer for every harness, dry-run by default.

[![CI](https://github.com/871922384/jikeyan-plugin-codex/actions/workflows/ci.yml/badge.svg)](https://github.com/871922384/jikeyan-plugin-codex/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-20%20%7C%2022%20%7C%2024-brightgreen.svg)](https://nodejs.org)

## What You Get

| Capability | Detail |
| --- | --- |
| Literature discovery | Europe PMC, OpenAlex, Crossref, bioRxiv/medRxiv, ClinicalTrials.gov v2 |
| Full-text reading | Legal open-access JATS XML slicing by section and paragraph |
| Citation integrity | DOI/PMID cross-verification, Vancouver, APA 7, GB/T 7714, BibTeX |
| Clinical trials | Protocol, endpoint, arm, enrollment and results audit |
| Biostatistics | Table 1/2, meta, NMA, survival/AFT/CIF, PSM, LMM, 4PL, ITS/DiD, Bayesian Simon/BOIN, mediation, subgroup, nonparametric |
| Systematic reviews | PRISMA 2020 conservation, RoB 2, GRADE summary of findings |
| Persistence | Portable `.jikeyan.json` workspaces and `?save_doi=` workbench links |
| Orchestration | Four-role multi-agent research workflow over A2A |

The MCP server runs straight from GitHub:

```bash
npx -y github:871922384/jikeyan-research-mcp
```

No account, token or environment variable is involved. The first launch may take
a few seconds while the package is fetched and cached.

## Install

Requirements: Node.js 20, 22 or 24. Clone the repository, then run the installer.

```bash
git clone https://github.com/871922384/jikeyan-plugin-codex.git
cd jikeyan-plugin-codex
```

The installer is a dry run unless `--apply` is present. It prints the exact path
it would touch and the fragment it would merge, and it only ever writes inside
your home directory (or a `--home` override).

```bash
node bin/install-jikeyan-plugin.mjs --target codex          # preview
node bin/install-jikeyan-plugin.mjs --target codex --apply  # write
node bin/install-jikeyan-plugin.mjs --target print          # show all targets
```

Targets: `codex`, `claude`, `cursor`, `windsurf`, `vscode`, `openclaw`, `print`.

### OpenAI Codex

Install through the Codex plugin marketplace. This loads the plugin and its
skills and registers the MCP server automatically:

```bash
codex plugin marketplace add 871922384/jikeyan-plugin-codex
codex plugin add jikeyan-plugin-codex@jikeyan-marketplace
```

Verify with `codex mcp list`; `jikeyan-research` should be listed as enabled.

Offline alternative: stage the manifest and skills locally, then register the
server by hand.

```bash
node bin/install-jikeyan-plugin.mjs --target codex --apply
```

This copies `plugin.json` and `skills/` into
`~/.codex/plugins/jikeyan-plugin-codex/`. Codex discovers plugins through its
marketplace, so use the marketplace commands above for the full plugin; the
installer path plus the fragment below is enough for the MCP tooling alone.
Register the server in `~/.codex/config.toml`:

```toml
[mcp_servers.jikeyan-research]
command = "npx"
args = ["-y", "github:871922384/jikeyan-research-mcp"]
```

Restart Codex, then ask: *"Use jikeyan to search Europe PMC for 2025
meta-analyses on SGLT2 inhibitors in heart failure."*

### Claude Code

```bash
node bin/install-jikeyan-plugin.mjs --target claude --apply
```

This merges the server into `~/.claude.json`. To install the plugin and its
skills through the marketplace:

```text
/plugin marketplace add 871922384/jikeyan-plugin-codex
/plugin install jikeyan-plugin-codex@jikeyan-marketplace
```

Verify with `claude mcp list`; `jikeyan-research` should appear as connected.

### OpenClaw

```bash
node bin/install-jikeyan-plugin.mjs --target openclaw --apply
```

Registers the MCP server and the plugin entry in `~/.openclaw/config.json`.
`configs/openclaw-plugin.json` is the standalone plugin descriptor if you prefer
to install it by hand.

### Cursor

```bash
node bin/install-jikeyan-plugin.mjs --target cursor --apply
```

Or copy `configs/cursor-mcp.json` to `~/.cursor/mcp.json`. Reload the window
afterwards.

### Windsurf

```bash
node bin/install-jikeyan-plugin.mjs --target windsurf --apply
```

Or merge `configs/windsurf-mcp.json` into
`~/.codeium/windsurf/mcp_config.json`.

### VS Code / Cline

```bash
node bin/install-jikeyan-plugin.mjs --target vscode --apply
```

Writes the user-level `mcp.json` (`servers` shape with `type: "stdio"`). For a
workspace-scoped setup, copy `configs/vscode-mcp.json` to `.vscode/mcp.json` in
the project you want to use it in.

### Multi-Agent (A2A / Manus-compatible)

`configs/a2a-agent-card.json` is a discovery card for the Jikeyan research
endpoint. It advertises eight A2A skills and points at:

- `https://global.jikeyan.cn/.well-known/agent.json`
- `https://global.jikeyan.cn/api/v1/openapi.json`
- `https://global.jikeyan.cn/en/workbench/`

Publish the card at your own `/.well-known/agent.json`, or register the remote
card directly if your orchestrator supports remote discovery.

### Coze

See `configs/coze-openapi-guide.md` for importing the OpenAPI document into a
Coze plugin and attaching it to a bot.

## Skills

Each skill follows the standard `SKILL.md` frontmatter (`name`, `description`,
`license`, `version`) and is registered in all harness manifests.

| Skill | Use it for |
| --- | --- |
| `academic-multi-search` | One query across five sources, deduplicated evidence table, save to workbench |
| `oa-fulltext-slicer` | Section-level open-access JATS XML without context overflow |
| `zero-hallucination-autocite` | Verify identifiers first, then render Vancouver / APA 7 / GB/T 7714 / BibTeX |
| `clinical-trials-explorer` | Trial landscape, endpoint and results audit from API v2 |
| `r-verified-biostatistics` | Route to the correct module among 42 verified clinical CLIs |
| `systematic-review-prisma-rob2` | PRISMA 2020 flow conservation, RoB 2 traffic lights, GRADE SoF |
| `jikeyan-workbench-sync` | Export, import and merge `.jikeyan.json` workspaces |
| `multi-agent-research-orchestrator` | Hunter / reader / statistician / auditor division of labor |

Skills are discovered from `skills/<name>/SKILL.md`. In harnesses without
subagent support, the orchestrator skill degrades to a sequential four-role
workflow.

## Installer CLI

```text
Usage: node bin/install-jikeyan-plugin.mjs [--target <name>] [--apply] [options]

Targets: codex, claude, cursor, windsurf, vscode, openclaw, print
Options:
  --target <name>   Install target (default: codex)
  --apply           Write the config (default: dry run, prints only)
  --dry-run         Explicitly print without writing (default)
  --home <dir>      Override home directory (useful for testing)
  --json            Machine-readable output
  --list-targets    Print available targets
```

Every write is scoped to the resolved home directory; the installer refuses to
write outside it. Existing JSON is merged, never replaced.

## Repository Layout

```text
.codex-plugin/plugin.json          OpenAI Codex manifest
.claude-plugin/plugin.json         Claude Code plugin manifest
.claude-plugin/marketplace.json    Claude Code marketplace
.mcp.json                          Root MCP server config
configs/                           Cursor, Windsurf, VS Code, OpenClaw, A2A, Coze
skills/<name>/SKILL.md             Eight reusable workflow skills
bin/install-jikeyan-plugin.mjs     Zero-dependency installer
test/validate-plugin.test.mjs      Schema, installer and compliance tests
.github/workflows/ci.yml           Node 20 / 22 / 24 test matrix
```

## Testing

```bash
npm test
```

The suite validates every JSON manifest, every `SKILL.md` frontmatter and
required section, cross-manifest skill registration, `.mcp.json` consistency,
installer dry-run and `--apply` behaviour in temporary home directories, and a
compliance redline scan over the whole repository.

## Scope and Compliance

- Research support only. Outputs are not diagnosis, treatment guidance or a
  substitute for a clinician's judgment.
- No protected health information: do not submit record identifiers, names or
  contact details.
- Open-access content only. Restricted publisher content is linked, never
  retrieved through workarounds.
- No journal prestige or quartile metrics are produced or claimed.
- Statistics are computed by versioned R modules; the language model does not
  compute estimates by hand.
- Distributed from GitHub. No package registry publication is implied.

## 中文说明

**Jikeyan 学者与临床科研插件**，一次接入七类智能体运行环境：OpenAI Codex、
Claude Code、OpenClaw、Cursor、Windsurf、VS Code / Cline，以及兼容 A2A 的
多智能体平台。

- 36 个免鉴权 MCP 工具、42 个 R 4.6.1 验证临床统计命令行工具、2470 万 SEO
  页面与 `/workbench/` 留存链接。
- 零 API Key、零环境变量、零运行时依赖。

### 安装

```bash
git clone https://github.com/871922384/jikeyan-plugin-codex.git
cd jikeyan-plugin-codex

# 预览（默认只打印，不写文件）
node bin/install-jikeyan-plugin.mjs --target codex

# 写入配置
node bin/install-jikeyan-plugin.mjs --target codex --apply
```

`--target` 可选 `codex`、`claude`、`cursor`、`windsurf`、`vscode`、
`openclaw`、`print`。安装器只写入用户主目录，已有 JSON 配置会被合并而不是
覆盖。

### 技能

| 技能 | 用途 |
| --- | --- |
| `academic-multi-search` | 五个数据源一次检索，去重并保存到工作台 |
| `oa-fulltext-slicer` | 按章节切分开源全文，避免上下文溢出 |
| `zero-hallucination-autocite` | 先核验 DOI/PMID，再输出四种引用格式 |
| `clinical-trials-explorer` | 试验方案、终点与结果审计 |
| `r-verified-biostatistics` | 路由到 42 个经 R 验证的统计模块 |
| `systematic-review-prisma-rob2` | PRISMA 2020 计数守恒、RoB 2、GRADE |
| `jikeyan-workbench-sync` | 导入导出 `.jikeyan.json` 工作区 |
| `multi-agent-research-orchestrator` | 检索、阅读、统计、引用四角色协同 |

### 合规边界

仅用于科研辅助，不构成诊断或治疗建议；不得提交任何可识别个人身份的健康
信息；仅处理开放获取全文；不提供期刊分区或影响因子类指标。

## License

MIT. See [LICENSE](LICENSE).

## Citation

If this plugin supports your work, cite it using [CITATION.cff](CITATION.cff).
