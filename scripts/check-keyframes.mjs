#!/usr/bin/env node
/**
 * One animation name, one movement (Bawk Bawk, 1 Dec 2026: a new "turn" for the waffle plate silently replaced the
 * opening platter's own "turn", the platter never arrived, and only check-site's picture share caught it, 35% to 2%).
 * In CSS the last @keyframes of a name wins for every element that uses it, so a second definition re-animates
 * things elsewhere on the page.
 *
 * Fails when a name is defined at least twice with different bodies AND two or more different selectors animate with
 * it. A name redefined to tune the one element that uses it (Bawk Bawk's bb-zoom, a later pan replacing a zoom) is
 * allowed; so are definitions inside @media blocks, a phone's version of the same movement.
 *
 *   node scripts/check-keyframes.mjs <build-folder>     reads its site.css, scrollcraft.css and the pages' <style>
 */
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir || !fs.existsSync(dir)) { console.error('usage: node scripts/check-keyframes.mjs <build-folder>'); process.exit(2); }
const files = ['scrollcraft.css', 'site.css', ...fs.readdirSync(dir).filter((f) => f.endsWith('.html'))].map((f) => path.join(dir, f)).filter((f) => fs.existsSync(f));
let css = '';
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  css += f.endsWith('.html') ? [...t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n') : t;
}
css = css.replace(/\/\*[\s\S]*?\*\//g, '');

// walk the braces: top-level @keyframes bodies by name, and every selector's animation names
const defs = new Map(), users = new Map();
let depth = 0, i = 0, start = 0;
const stack = [];
while (i < css.length) {
  const ch = css[i];
  if (ch === '{') {
    const head = css.slice(start, i).trim();
    stack.push(head);
    if (/^@keyframes\s/.test(head) && stack.length === 1) {
      let d = 1, j = i + 1;
      while (d && j < css.length) { d += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0; j++; }
      const name = head.split(/\s+/)[1];
      if (!defs.has(name)) defs.set(name, new Set());
      defs.get(name).add(css.slice(i + 1, j - 1).replace(/\s+/g, ''));
      stack.pop(); i = j; start = j; continue;
    }
    depth++; start = i + 1;
  } else if (ch === '}') {
    const head = stack.pop() || '';
    const body = css.slice(start, i);
    if (head && !head.startsWith('@')) {
      for (const m of body.matchAll(/animation(?:-name)?\s*:\s*([^;}]+)/g)) {
        for (const part of m[1].split(',')) {
          for (const w of part.trim().split(/\s+/)) {
            if (!users.has(w)) users.set(w, new Set());
            users.get(w).add(head.replace(/\s+/g, ' '));
          }
        }
      }
    }
    depth--; start = i + 1;
  }
  i++;
}

const bad = [...defs].filter(([n, b]) => b.size > 1 && (users.get(n)?.size || 0) > 1);
if (bad.length) {
  for (const [n] of bad) console.error(`CLASH @keyframes ${n} is defined ${defs.get(n).size} different ways and animates ${[...users.get(n)].slice(0, 4).join(' | ')}: the last one wins for all of them; give the new movement its own name`);
  process.exit(1);
}
console.log(`keyframes: no animation name is shared by different movements (${path.basename(path.resolve(dir))})`);
