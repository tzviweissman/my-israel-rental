#!/usr/bin/env node
/**
 * Which of these videos have we already studied? (7 Dec 2026: a pattern-matching ID scan missed 2 of 17 that were
 * written up two days earlier, and they were watched again.) Plain fixed-string search of every .md under docs/inspo
 * and docs/ for each YouTube ID, so an ID next to a comma, bracket or URL is still found.
 *
 *   node scripts/studied-videos.mjs <id or url>...     prints STUDIED <id> <file>: <heading> or NEW <id>
 *   exit 0 always; the last line counts both.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const ids = process.argv.slice(2).map((a) => (a.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/) || [, a])[1]);
if (!ids.length) { console.error('usage: node scripts/studied-videos.mjs <id or url>...'); process.exit(2); }

const files = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
  const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (e.name.endsWith('.md')) files.push(p);
} };
walk(path.join(root, 'docs'));
const texts = files.map((f) => [path.relative(root, f).split(path.sep).join('/'), fs.readFileSync(f, 'utf8')]);

let seen = 0;
for (const id of ids) {
  const hit = texts.find(([, t]) => t.includes(id));
  if (!hit) { console.log(`NEW     ${id}`); continue; }
  seen++;
  const [file, t] = hit;
  const before = t.slice(0, t.indexOf(id)).split('\n');
  const heading = [...before].reverse().find((l) => /^#{1,4} /.test(l)) || '';
  console.log(`STUDIED ${id}  ${file}: ${heading.replace(/^#+ /, '').slice(0, 90)}`);
}
console.log(`${seen} studied, ${ids.length - seen} new`);
