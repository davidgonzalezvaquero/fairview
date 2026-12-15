#!/usr/bin/env node
// PreToolUse guardrails for Fairview (AGENTS.md section 1, section 2, section 4).
// Reads the hook payload from stdin and answers allow / ask / deny.
// Keep rules few and precise: each one maps to a rule in AGENTS.md.

import { readFileSync } from 'node:fs';
import process from 'node:process';
import { relative, resolve, sep } from 'node:path';

const payload = JSON.parse(readFileSync(0, 'utf8'));
const tool = payload.tool_name ?? '';
const input = payload.tool_input ?? {};
const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());

function decide(permissionDecision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision,
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
}

// Text the tool is about to write, whatever the tool is called.
function incomingText() {
  if (tool === 'MultiEdit') return (input.edits ?? []).map((e) => e.new_string ?? '').join('\n');
  return input.content ?? input.new_string ?? '';
}

function relativePath(filePath) {
  return relative(root, resolve(root, filePath)).split(sep).join('/');
}

// ---- Bash -----------------------------------------------------------------
// Anchored to a command start (start of line, ;, &&, ||, |) so that quoted text
// such as `echo "git push --force"` is not mistaken for a real command.
const CMD = '(^|[;&|]\\s*)';
const BASH_RULES = [
  {
    pattern: new RegExp(`${CMD}git\\s+push\\b.*\\s(--force|-f)\\b`),
    decision: 'deny',
    reason: 'Force push is not allowed in this repo.',
  },
  {
    pattern: new RegExp(`${CMD}git\\s+reset\\s+--hard\\b`),
    decision: 'ask',
    reason: 'git reset --hard discards work. Confirm with the user first.',
  },
  {
    pattern: /--no-verify\b/,
    decision: 'deny',
    reason: 'Do not skip git hooks (--no-verify).',
  },
  {
    pattern: new RegExp(`${CMD}forge\\s+(deploy|install|register|unregister)\\b`),
    decision: 'ask',
    reason:
      'Forge deploy/install/register changes the shared DEV site (david-dev). Confirm the environment and command first (AGENTS.md section 1).',
  },
];

if (tool === 'Bash') {
  const command = String(input.command ?? '');
  const hit = BASH_RULES.find((rule) => rule.pattern.test(command));
  if (hit) decide(hit.decision, hit.reason);
  decide('allow', 'Bash command passed guardrails.');
}

// ---- Edit / Write / MultiEdit ----------------------------------------------
if (!['Edit', 'Write', 'MultiEdit'].includes(tool)) decide('allow', 'Not a guarded tool.');

const filePath = input.file_path ?? '';
const rel = relativePath(filePath);
const text = incomingText();

// Generated or vendored output. Never edit by hand.
if (/^(static\/frontend\/build\/|node_modules\/|\.forge\/)/.test(rel)) {
  decide('deny', `${rel} is generated output. Change the source and rebuild instead.`);
}

// AGENTS.md section 1: app.id is written only by `forge register`.
if (rel === 'manifest.yml' && /ari:cloud:ecosystem::app\//.test(text)) {
  decide('deny', 'Do not edit app.id by hand. It is written by `forge register` (AGENTS.md section 1).');
}

// AGENTS.md section 1: tsconfig must keep noEmit false for the Forge ts-loader.
if (rel === 'tsconfig.json' && /"noEmit"\s*:\s*true/.test(text)) {
  decide('deny', 'tsconfig.json must keep "noEmit": false for the Forge ts-loader (AGENTS.md section 1).');
}

// AGENTS.md section 4.1: domain never imports Forge, SQL, React or adapters.
if (
  /^src\/[^/]+\/domain\//.test(rel) &&
  /from\s+['"](@forge\/|react|.*\/infrastructure\/)/.test(text)
) {
  decide('deny', 'domain/ must not import Forge, React or infrastructure (AGENTS.md section 4.1).');
}

// AGENTS.md section 4.2 / section 6: components and pages never call the bridge directly.
if (
  /^static\/frontend\/src\/(components|pages|features)\//.test(rel) &&
  /@forge\/bridge|\binvoke\(/.test(text)
) {
  decide(
    'deny',
    'Components and pages must not call @forge/bridge or invoke() directly. Use ports/adapters (AGENTS.md section 4.2).',
  );
}

// AGENTS.md section 2.7 (D-03): no peer author identifiers in the presentation or API layers.
const presentationLayer =
  /^src\/[^/]+\/resolvers\//.test(rel) ||
  /^src\/shared\/types\//.test(rel) ||
  /^static\/frontend\/src\//.test(rel);
if (presentationLayer && /\b(accountId|reviewerId|authorAccountId)\b/.test(text)) {
  decide(
    'ask',
    'This layer is exposed to the API or UI. Confirm that no peer author identifier leaks (D-03, AGENTS.md section 2.7). Use Peer A/B/C.',
  );
}

decide('allow', 'Edit passed guardrails.');
