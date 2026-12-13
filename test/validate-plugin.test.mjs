import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INSTALLER = path.join(ROOT, 'bin', 'install-jikeyan-plugin.mjs');
const MCP_ARGS = ['-y', 'github:871922384/jikeyan-research-mcp'];

const SKILLS = [
  'academic-multi-search',
  'oa-fulltext-slicer',
  'zero-hallucination-autocite',
  'clinical-trials-explorer',
  'r-verified-biostatistics',
  'systematic-review-prisma-rob2',
  'jikeyan-workbench-sync',
  'multi-agent-research-orchestrator',
];

const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const readJson = (rel) => JSON.parse(readText(rel));
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return null;
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$/);
    if (!kv) continue;
    data[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '');
  }
  return data;
}

function runInstaller(args, home) {
  const result = spawnSync(process.execPath, [INSTALLER, ...args, '--home', home], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return result;
}

function tempHome() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'jikeyan-plugin-test-'));
}

test('codex manifest is complete and wires the zero-auth MCP server', () => {
  const manifest = readJson('.codex-plugin/plugin.json');
  assert.equal(manifest.name, 'jikeyan-plugin-codex');
  assert.equal(manifest.version, '1.0.0');
  assert.equal(manifest.displayName, 'Jikeyan Scholar & Clinical Research Plugin');
  assert.equal(manifest.publisher, '871922384');
  assert.equal(manifest.license, 'MIT');
  assert.ok(manifest.shortDescription.length > 20);
  assert.ok(manifest.shortDescription.length <= 256);
  assert.ok(Array.isArray(manifest.skills));
  assert.equal(manifest.skills.length, SKILLS.length);

  const server = manifest.mcpServers['jikeyan-research'];
  assert.ok(server, 'jikeyan-research server must be present');
  assert.equal(server.command, 'npx');
  assert.deepEqual(server.args, MCP_ARGS);
  assert.deepEqual(server.env, {}, 'zero env vars required');
  assert.equal(JSON.stringify(manifest).includes('api_key'), false);
  assert.equal(JSON.stringify(manifest).includes('API_KEY'), false);

  for (const skill of manifest.skills) {
    assert.ok(SKILLS.includes(skill.name), `unexpected skill ${skill.name}`);
    assert.ok(exists(skill.path), `missing skill path ${skill.path}`);
    assert.ok(skill.description.length > 30);
  }
});

test('claude code plugin and marketplace manifests are valid', () => {
  const plugin = readJson('.claude-plugin/plugin.json');
  assert.equal(plugin.name, 'jikeyan-plugin-codex');
  assert.equal(plugin.version, '1.0.0');
  assert.equal(plugin.publisher, '871922384');
  assert.equal(plugin.skills.length, SKILLS.length);
  for (const rel of plugin.skills) {
    assert.match(rel, /^\.\/skills\/[a-z0-9-]+$/);
    assert.ok(fs.existsSync(path.join(ROOT, rel, 'SKILL.md')), `missing ${rel}/SKILL.md`);
  }
  assert.deepEqual(plugin.mcpServers['jikeyan-research'].args, MCP_ARGS);

  const market = readJson('.claude-plugin/marketplace.json');
  assert.equal(market.name, 'jikeyan-marketplace');
  assert.equal(market.owner.name, '871922384');
  assert.equal(market.plugins.length, 1);
  assert.equal(market.plugins[0].name, 'jikeyan-plugin-codex');
  assert.equal(market.plugins[0].source, './');
});

test('.mcp.json matches the IDE configs and needs no credentials', () => {
  const rootConfig = readJson('.mcp.json');
  const rootServer = rootConfig.mcpServers['jikeyan-research'];
  assert.equal(rootServer.command, 'npx');
  assert.deepEqual(rootServer.args, MCP_ARGS);
  assert.deepEqual(rootServer.env, {});

  for (const rel of ['configs/cursor-mcp.json', 'configs/windsurf-mcp.json', 'configs/openclaw-plugin.json']) {
    const cfg = readJson(rel);
    const server = cfg.mcpServers['jikeyan-research'];
    assert.ok(server, `${rel} missing server`);
    assert.equal(server.command, rootServer.command, `${rel} command mismatch`);
    assert.deepEqual(server.args, rootServer.args, `${rel} args mismatch`);
  }

  const vscode = readJson('configs/vscode-mcp.json');
  const vsServer = vscode.servers['jikeyan-research'];
  assert.equal(vsServer.type, 'stdio');
  assert.deepEqual(vsServer.args, MCP_ARGS);
});

test('a2a agent card advertises discovery, openapi and workbench endpoints', () => {
  const card = readJson('configs/a2a-agent-card.json');
  assert.equal(card.protocolVersion, '0.3.0');
  assert.equal(card.version, '1.0.0');
  assert.ok(card.name.length > 5);
  assert.equal(card.discovery.agentCard, 'https://global.jikeyan.cn/.well-known/agent.json');
  assert.equal(card.discovery.openapi, 'https://global.jikeyan.cn/api/v1/openapi.json');
  assert.equal(card.discovery.workbench, 'https://global.jikeyan.cn/en/workbench/');
  assert.equal(card.skills.length, SKILLS.length);
  assert.deepEqual(card.defaultInputModes.includes('text/plain'), true);
  assert.equal(card.securitySchemes && Object.keys(card.securitySchemes).length, 0);
  const ids = card.skills.map((s) => s.id);
  for (const skill of SKILLS) assert.ok(ids.includes(skill), `agent card missing ${skill}`);
});

test('every SKILL.md has conforming frontmatter and required sections', () => {
  for (const name of SKILLS) {
    const rel = `skills/${name}/SKILL.md`;
    const md = readText(rel);
    const fm = parseFrontmatter(md);
    assert.ok(fm, `${rel} has no frontmatter`);
    assert.equal(fm.name, name, `${rel} name mismatch`);
    assert.equal(fm.license, 'MIT', `${rel} license`);
    assert.ok(fm.description.length >= 60, `${rel} description too short`);
    assert.ok(fm.description.length <= 600, `${rel} description too long`);
    assert.match(md, /^# .+/m, `${rel} missing H1`);
    for (const section of ['## Overview', '## When to Use', '## Workflow', '## Output Contract', '## Guardrails']) {
      assert.ok(md.includes(`\n${section}`), `${rel} missing "${section}"`);
    }
    assert.ok(md.length > 1500, `${rel} is too thin`);
  }
});

test('skills are registered consistently everywhere', () => {
  const codex = readJson('.codex-plugin/plugin.json');
  const claude = readJson('.claude-plugin/plugin.json');
  const openclaw = readJson('configs/openclaw-plugin.json');
  const card = readJson('configs/a2a-agent-card.json');

  const codexNames = codex.skills.map((s) => s.name);
  const claudeNames = claude.skills.map((s) => path.basename(s));
  const openclawNames = openclaw.skills.map((s) => path.basename(s));
  const cardIds = card.skills.map((s) => s.id);

  for (const list of [codexNames, claudeNames, openclawNames, cardIds]) {
    assert.deepEqual([...list].sort(), [...SKILLS].sort());
  }
});

test('installer defaults to a safe dry run and writes nothing', () => {
  const home = tempHome();
  try {
    const result = runInstaller(['--target', 'cursor', '--json'], home);
    assert.equal(result.status, 0, result.stderr);
    const out = JSON.parse(result.stdout);
    assert.equal(out.mode, 'dry-run');
    assert.equal(out.target, 'cursor');
    assert.ok(out.path.startsWith(home), 'dry-run path must respect --home');
    assert.ok(out.path.endsWith(path.join('.cursor', 'mcp.json')));
    assert.equal(fs.existsSync(out.path), false, 'dry run must not create files');

    const root = runInstaller(['--target', 'codex', '--json'], home);
    assert.equal(JSON.parse(root.stdout).mode, 'dry-run');
    assert.equal(fs.existsSync(path.join(home, '.codex')), false);
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('installer --apply merges JSON without clobbering existing servers', () => {
  const home = tempHome();
  try {
    const target = path.join(home, '.cursor', 'mcp.json');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify({ mcpServers: { existing: { command: 'keepme' } } }));

    const first = runInstaller(['--target', 'cursor', '--apply', '--json'], home);
    assert.equal(first.status, 0, first.stderr);
    const cfg = JSON.parse(fs.readFileSync(target, 'utf8'));
    assert.deepEqual(cfg.mcpServers.existing, { command: 'keepme' });
    assert.deepEqual(cfg.mcpServers['jikeyan-research'].args, MCP_ARGS);

    const second = runInstaller(['--target', 'cursor', '--apply', '--json'], home);
    assert.equal(second.status, 0, second.stderr);
    const again = JSON.parse(fs.readFileSync(target, 'utf8'));
    assert.deepEqual(Object.keys(again.mcpServers).sort(), ['existing', 'jikeyan-research']);
    assert.equal(again.mcpServers['jikeyan-research'].command, 'npx');
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('installer --apply handles codex plugin dir and vscode servers shape', () => {
  const home = tempHome();
  try {
    const codex = runInstaller(['--target', 'codex', '--apply', '--json'], home);
    assert.equal(codex.status, 0, codex.stderr);
    const pluginDir = path.join(home, '.codex', 'plugins', 'jikeyan-plugin-codex');
    const manifest = JSON.parse(fs.readFileSync(path.join(pluginDir, 'plugin.json'), 'utf8'));
    assert.equal(manifest.name, 'jikeyan-plugin-codex');
    assert.ok(fs.existsSync(path.join(pluginDir, 'skills', 'academic-multi-search', 'SKILL.md')));
    assert.ok(fs.existsSync(path.join(pluginDir, 'skills', 'r-verified-biostatistics', 'SKILL.md')));

    const vscode = runInstaller(['--target', 'vscode', '--apply', '--json'], home);
    assert.equal(vscode.status, 0, vscode.stderr);
    const out = JSON.parse(vscode.stdout);
    const cfg = JSON.parse(fs.readFileSync(out.path, 'utf8'));
    assert.equal(cfg.servers['jikeyan-research'].type, 'stdio');
    assert.deepEqual(cfg.servers['jikeyan-research'].args, MCP_ARGS);

    const claude = runInstaller(['--target', 'claude', '--apply', '--json'], home);
    assert.equal(claude.status, 0, claude.stderr);
    const claudeCfg = JSON.parse(fs.readFileSync(path.join(home, '.claude.json'), 'utf8'));
    assert.ok(claudeCfg.mcpServers['jikeyan-research']);

    const openclaw = runInstaller(['--target', 'openclaw', '--apply', '--json'], home);
    assert.equal(openclaw.status, 0, openclaw.stderr);
    const clawCfg = JSON.parse(fs.readFileSync(path.join(home, '.openclaw', 'config.json'), 'utf8'));
    assert.equal(clawCfg.plugins.length, 1);
    assert.equal(clawCfg.plugins[0].name, 'jikeyan-research');
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('installer rejects unknown targets and bad arguments', () => {
  const home = tempHome();
  try {
    const badTarget = runInstaller(['--target', 'nope', '--json'], home);
    assert.equal(badTarget.status, 1);
    assert.match(badTarget.stderr, /Unknown target/);

    const badArg = runInstaller(['--frobnicate'], home);
    assert.equal(badArg.status, 1);
    assert.match(badArg.stderr, /Unknown argument/);
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('installer --target print lists every supported harness', () => {
  const home = tempHome();
  try {
    const result = runInstaller(['--target', 'print', '--json'], home);
    assert.equal(result.status, 0, result.stderr);
    const out = JSON.parse(result.stdout);
    for (const target of ['codex', 'claude', 'cursor', 'windsurf', 'vscode', 'openclaw']) {
      assert.ok(out.targets[target], `print output missing ${target}`);
      assert.ok(out.targets[target].path);
    }
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
});

test('compliance redline scan finds no prohibited claims', () => {
  const redlines = [
    {
      name: 'journal prestige metric claim',
      re: /\b(impact factor|JCR|CAS quartile|中科院分区|JCR分区|SCI分区)\b/i,
    },
    { name: 'quartile shorthand claim', re: /\bQ[1-4]\b/ },
    {
      name: 'paywall circumvention',
      re: /\b(sci-?hub|libgen|bypass(ing)?\s+(a\s+)?paywall|paywall bypass)\b/i,
    },
    {
      name: 'medical advice',
      re: /\b(you should take|take \d+\s?mg|dosage recommendation|prescrib(e|ing)|开处方|用药建议)\b/i,
    },
    {
      name: 'protected health information',
      re: /\b(patient name|medical record number|MRN|身份证号|病历号)\s*[:=]/i,
    },
    {
      name: 'unpublished registry claim',
      re: /\b(published (on|to) npm|npm package|available via npm|npm install (jikeyan|@jikeyan))/i,
    },
  ];

  const files = walk(ROOT).filter((f) => /\.(md|json|cff|ya?ml)$/i.test(f));
  assert.ok(files.length >= 15, 'expected a populated repository');

  const violations = [];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    for (const rule of redlines) {
      const match = text.match(rule.re);
      if (match) violations.push(`${path.relative(ROOT, file)}: ${rule.name} -> "${match[0]}"`);
    }
  }
  assert.deepEqual(violations, []);
});

test('license, citation, README and CI are present and coherent', () => {
  const license = readText('LICENSE');
  assert.match(license, /MIT License/);
  assert.match(license, /Permission is hereby granted/);

  const citation = readText('CITATION.cff');
  assert.match(citation, /^cff-version: 1\.2\.0/m);
  assert.match(citation, /^title: /m);
  assert.match(citation, /^license: MIT/m);
  assert.match(citation, /^version: "1\.0\.0"/m);

  const readme = readText('README.md');
  for (const needle of [
    'OpenAI Codex',
    'Claude Code',
    'OpenClaw',
    'Cursor',
    'Windsurf',
    'VS Code',
    'Multi-Agent',
    'npx -y github:871922384/jikeyan-research-mcp',
    '--apply',
    'MIT',
  ]) {
    assert.ok(readme.includes(needle), `README missing "${needle}"`);
  }
  assert.ok(readme.length > 4000, 'README should be substantive');

  const ci = readText('.github/workflows/ci.yml');
  assert.match(ci, /node:\s*\[20,\s*22,\s*24\]/);
  assert.match(ci, /node-version:/);
  assert.match(ci, /node --test/);
  assert.match(ci, /uses: actions\/setup-node@v4/);
});
