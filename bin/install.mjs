#!/usr/bin/env node
// Installer for @salievvm/claude-skills.
// Copies the bundled .claude/ payload into the user's ~/.claude so Claude Code
// picks up the skills, agents and shared kits on this machine.
//
// Usage:
//   claude-skills            # install (skip files that already exist)
//   claude-skills install    # same
//   claude-skills --force    # overwrite existing files
//   claude-skills --dry-run  # show what would happen, change nothing
//   claude-skills list       # list what this package ships
//   claude-skills uninstall  # remove the files this package owns
//
// No external dependencies — Node >= 18 only.

import { readdirSync, statSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, '..');
const srcRoot = join(pkgRoot, '.claude');
const destRoot = join(homedir(), '.claude');

// Top-level entries (relative to .claude/) that this package owns.
const OWNED = [
  'skills/sa-intake',
  'skills/sa-execute',
  'skills/sa-feature',
  'skills/sa-status',
  'skills/design-presentation-drawer',
  'skills/create-ic-task',
  'agents/design-presentation-renderer.md',
  'sa-kit',
  'presentation-kit',
];

const args = process.argv.slice(2);
const cmd = args.find((a) => !a.startsWith('-')) ?? 'install';
const force = args.includes('--force');
const dry = args.includes('--dry-run');

const stats = { copied: 0, overwritten: 0, skipped: 0, removed: 0 };

/** Recursively collect file paths under `abs`, relative to `abs`. */
function filesUnder(abs, base = abs, acc = []) {
  if (!existsSync(abs)) return acc;
  const st = statSync(abs);
  if (st.isFile()) { acc.push(abs.slice(base.length + 1)); return acc; }
  for (const name of readdirSync(abs)) filesUnder(join(abs, name), base, acc);
  return acc;
}

function installEntry(rel) {
  const src = join(srcRoot, rel);
  if (!existsSync(src)) { console.warn(`! missing in package: ${rel}`); return; }
  for (const f of filesUnder(src, srcRoot)) {
    const from = join(srcRoot, f);
    const to = join(destRoot, f);
    const exists = existsSync(to);
    if (exists && !force) { stats.skipped++; console.log(`  skip   ${f} (exists)`); continue; }
    if (!dry) { mkdirSync(dirname(to), { recursive: true }); copyFileSync(from, to); }
    if (exists) { stats.overwritten++; console.log(`  over   ${f}`); }
    else { stats.copied++; console.log(`  copy   ${f}`); }
  }
}

function uninstallEntry(rel) {
  const target = join(destRoot, rel);
  if (!existsSync(target)) { console.log(`  absent ${rel}`); return; }
  if (!dry) rmSync(target, { recursive: true, force: true });
  stats.removed++;
  console.log(`  remove ${rel}`);
}

function list() {
  console.log('@salievvm/claude-skills ships:');
  for (const rel of OWNED) console.log(`  .claude/${rel}`);
  console.log(`\nWould install into: ${destRoot}`);
}

console.log(`source: ${srcRoot}`);
console.log(`target: ${destRoot}${dry ? '  (dry-run)' : ''}\n`);

switch (cmd) {
  case 'list':
    list();
    break;
  case 'uninstall':
    for (const rel of OWNED) uninstallEntry(rel);
    console.log(`\nremoved: ${stats.removed}${dry ? ' (dry-run)' : ''}`);
    break;
  case 'install':
    for (const rel of OWNED) installEntry(rel);
    console.log(
      `\ndone: ${stats.copied} copied, ${stats.overwritten} overwritten, ${stats.skipped} skipped` +
        `${dry ? ' (dry-run)' : ''}.`,
    );
    if (stats.skipped && !force) console.log('Re-run with --force to overwrite existing files.');
    break;
  default:
    console.error(`Unknown command: ${cmd}\nUse: install | list | uninstall  [--force] [--dry-run]`);
    process.exit(1);
}
