#!/usr/bin/env node
// PostToolUse hook: runs eslint on each TypeScript file Claude edits.
// Exit 2 feeds the lint output back to Claude so it fixes the problem now,
// instead of finding it during `npm run validate`.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { relative, resolve, sep } from 'node:path';

const payload = JSON.parse(readFileSync(0, 'utf8'));
const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const filePath = payload.tool_input?.file_path ?? '';
const rel = relative(root, resolve(root, filePath)).split(sep).join('/');

const isLintable = /\.(ts|tsx)$/.test(rel) && /^(src|static\/frontend\/src)\//.test(rel);

if (!isLintable) process.exit(0);

// shell: true is needed on Windows, where npx is a .cmd shim.
const result = spawnSync('npx', ['eslint', '--no-warn-ignored', rel], {
  cwd: root,
  encoding: 'utf8',
  shell: true,
});

if (result.status !== 0) {
  process.stderr.write(`eslint failed for ${rel}. Fix these issues before continuing:\n`);
  process.stderr.write(`${result.stdout}${result.stderr}`);
  process.exit(2);
}

process.exit(0);
