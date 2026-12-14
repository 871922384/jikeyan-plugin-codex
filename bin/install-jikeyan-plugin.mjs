#!/usr/bin/env node
/**
 * Zero-dependency installer for the Jikeyan Scholar & Clinical Research plugin.
 *
 * Dry-run by default: nothing outside the printed paths is touched unless
 * --apply is passed. Every target only writes inside the resolved home
 * directory (or --home override). No network access, no runtime dependencies.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const PKG = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));

const TARGETS = ['codex', 'claude', 'cursor', 'windsurf', 'vscode', 'openclaw', 'print'];

const MCP_SERVER = {
  command: 'npx',
  args: ['-y', 'github:871922384/jikeyan-research-mcp'],
  env: {},
};

function vscodeUserDir(home) {
  if (process.platform === 'darwin') {
    return path.join(home, 'Library', 'Application Support', 'Code', 'User');
  }
  if (process.platform === 'win32') {
    return path.join(process.env.APPDATA || path.join(home, 'AppData', 'Roaming'), 'Code', 'User');
  }
  return path.join(home, '.config', 'Code', 'User');
}

/**
 * Each target describes where the config lives and which JSON fragment is
 * merged into it. "plugin-dir" targets receive a full plugin directory.
 */
function targetSpec(target, home) {
  switch (target) {
    case 'codex':
      return {
        kind: 'plugin-dir',
        dir: path.join(home, '.codex', 'plugins', 'jikeyan-plugin-codex'),
        manifest: path.join(REPO_ROOT, '.codex-plugin', 'plugin.json'),
        skills: path.join(REPO_ROOT, 'skills'),
        note: 'Stages plugin.json and skills/ in the Codex plugin directory. For the full plugin and automatic MCP registration use: codex plugin marketplace add 871922384/jikeyan-plugin-codex && codex plugin add jikeyan-plugin-codex@jikeyan-marketplace.',
        hint: 'Offline only: add [mcp_servers.jikeyan-research] command = "npx" args = ["-y", "github:871922384/jikeyan-research-mcp"] to ~/.codex/config.toml, then run codex mcp list',
      };
    case 'claude':
      return {
        kind: 'json-merge',
        path: path.join(home, '.claude.json'),
        key: 'mcpServers',
        value: { 'jikeyan-research': MCP_SERVER },
        note: 'Merges the MCP server into the Claude Code user config. Install the plugin itself with: /plugin marketplace add 871922384/jikeyan-plugin-codex',
        hint: 'Verify with: claude mcp list',
      };
    case 'cursor':
      return {
        kind: 'json-merge',
        path: path.join(home, '.cursor', 'mcp.json'),
        key: 'mcpServers',
        value: { 'jikeyan-research': MCP_SERVER },
        note: 'Global Cursor MCP config. Restart Cursor or reload the window after applying.',
        hint: 'Verify in Cursor Settings > MCP: jikeyan-research should be listed.',
      };
    case 'windsurf':
      return {
        kind: 'json-merge',
        path: path.join(home, '.codeium', 'windsurf', 'mcp_config.json'),
        key: 'mcpServers',
        value: { 'jikeyan-research': MCP_SERVER },
        note: 'Global Windsurf Cascade MCP config.',
        hint: 'Verify in Windsurf > Cascade > MCP servers.',
      };
    case 'vscode':
      return {
        kind: 'json-merge',
        path: path.join(vscodeUserDir(home), 'mcp.json'),
        key: 'servers',
        value: { 'jikeyan-research': { type: 'stdio', ...MCP_SERVER } },
        note: 'VS Code / Copilot / Cline user-level MCP config. Cline can also import configs/vscode-mcp.json directly.',
        hint: 'Run "MCP: List Servers" from the Command Palette.',
      };
    case 'openclaw':
      return {
        kind: 'json-merge',
        path: path.join(home, '.openclaw', 'config.json'),
        key: 'mcpServers',
        value: { 'jikeyan-research': { ...MCP_SERVER, transport: 'stdio' } },
        extraPlugins: [{ name: 'jikeyan-research', version: PKG.version, source: REPO_ROOT }],
        note: 'Registers the MCP server and the plugin entry in OpenClaw.',
        hint: 'Restart the OpenClaw daemon to pick up the plugin.',
      };
    case 'print':
      return { kind: 'print-all' };
    default:
      return null;
  }
}

function parseArgs(argv) {
  const opts = { target: 'codex', apply: false, home: null, json: false, help: false, list: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--apply') opts.apply = true;
    else if (arg === '--dry-run') opts.apply = false;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--list-targets') opts.list = true;
    else if (arg === '--version' || arg === '-v') opts.version = true;
    else if (arg === '--target') {
      opts.target = argv[++i];
    } else if (arg.startsWith('--target=')) {
      opts.target = arg.slice('--target='.length);
    } else if (arg === '--home') {
      opts.home = argv[++i];
    } else if (arg.startsWith('--home=')) {
      opts.home = arg.slice('--home='.length);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw new Error(`Cannot parse existing JSON at ${file}: ${error.message}`);
  }
}

function isInside(child, parent) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function mergeJsonFile(spec, home, apply) {
  const existing = readJson(spec.path) || {};
  const merged = { ...existing };
  merged[spec.key] = { ...(existing[spec.key] || {}), ...spec.value };
  if (spec.extraPlugins) {
    const current = Array.isArray(existing.plugins) ? existing.plugins : [];
    const names = new Set(current.map((p) => (typeof p === 'string' ? p : p && p.name)));
    for (const plugin of spec.extraPlugins) {
      if (!names.has(plugin.name)) current.push(plugin);
    }
    merged.plugins = current;
  }
  if (apply) {
    fs.mkdirSync(path.dirname(spec.path), { recursive: true });
    fs.writeFileSync(spec.path, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
  }
  return merged;
}

function applyPluginDir(spec, home) {
  if (!isInside(spec.dir, home)) {
    throw new Error(`Refusing to write outside home: ${spec.dir}`);
  }
  fs.mkdirSync(spec.dir, { recursive: true });
  fs.copyFileSync(spec.manifest, path.join(spec.dir, 'plugin.json'));
  fs.cpSync(spec.skills, path.join(spec.dir, 'skills'), { recursive: true });
}

function run(opts) {
  const home = path.resolve(opts.home || process.env.JIKEYAN_HOME || os.homedir());
  const spec = targetSpec(opts.target, home);
  if (!spec) {
    throw new Error(`Unknown target "${opts.target}". Choose one of: ${TARGETS.join(', ')}`);
  }

  if (spec.kind === 'print-all') {
    for (const target of TARGETS.filter((t) => t !== 'print')) {
      const s = targetSpec(target, home);
      if (opts.json) continue;
      console.log(`\n=== ${target} ===`);
      console.log(`path: ${s.path || s.dir}`);
      console.log(`note: ${s.note}`);
    }
    if (opts.json) {
      const all = Object.fromEntries(
        TARGETS.filter((t) => t !== 'print').map((t) => {
          const s = targetSpec(t, home);
          return [t, { path: s.path || s.dir, payload: s.value || null, note: s.note }];
        }),
      );
      console.log(JSON.stringify({ mode: opts.apply ? 'apply' : 'dry-run', home, targets: all }, null, 2));
    }
    return;
  }

  let result;
  if (spec.kind === 'plugin-dir') {
    if (opts.apply) applyPluginDir(spec, home);
    result = {
      target: opts.target,
      mode: opts.apply ? 'apply' : 'dry-run',
      path: spec.dir,
      files: ['plugin.json', 'skills/'],
      mcp: { 'jikeyan-research': MCP_SERVER },
      note: spec.note,
      hint: spec.hint,
    };
  } else {
    const merged = mergeJsonFile(spec, home, opts.apply);
    result = {
      target: opts.target,
      mode: opts.apply ? 'apply' : 'dry-run',
      path: spec.path,
      key: spec.key,
      payload: spec.value,
      result: merged[spec.key],
      note: spec.note,
      hint: spec.hint,
    };
  }

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log(`Target:  ${result.target}`);
  console.log(`Mode:    ${result.mode}`);
  console.log(`Path:    ${result.path}`);
  if (result.key) console.log(`Merge:   ${result.key}.${Object.keys(result.payload)[0]}`);
  console.log(`Server:  npx -y github:871922384/jikeyan-research-mcp`);
  console.log(`Note:    ${result.note}`);
  if (result.hint) console.log(`Verify:  ${result.hint}`);
  if (!opts.apply) {
    console.log(`\nDry run only. Nothing was written.`);
    console.log(`Apply:   node bin/install-jikeyan-plugin.mjs --target ${opts.target} --apply`);
  } else {
    console.log(`\nWrote ${result.path}`);
  }
}

function printHelp() {
  console.log(`jikeyan-plugin installer v${PKG.version}

Usage:
  node bin/install-jikeyan-plugin.mjs [--target <name>] [--apply] [options]

Targets:
  ${TARGETS.join(', ')}

Options:
  --target <name>   Install target (default: codex)
  --apply           Write the config (default: dry run, prints only)
  --dry-run         Explicitly print without writing (default)
  --home <dir>      Override home directory (useful for testing)
  --json            Machine-readable output
  --list-targets    Print available targets
  --version, -v     Print version
  --help, -h        Print this help

Examples:
  node bin/install-jikeyan-plugin.mjs --target codex
  node bin/install-jikeyan-plugin.mjs --target claude --apply
  node bin/install-jikeyan-plugin.mjs --target cursor --apply --home /tmp/demo
`);
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    console.error('Run with --help for usage.');
    process.exit(1);
  }
  if (opts.help) return printHelp();
  if (opts.version) return console.log(PKG.version);
  if (opts.list) return console.log(TARGETS.join('\n'));
  try {
    run(opts);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
}

main();
