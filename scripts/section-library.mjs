#!/usr/bin/env node
/**
 * Sections that scored 4 or more, kept so the next site starts from them (rules 3at.2, Tzvi, 30 Nov 2026: "All four",
 * after asking "are we learning from our builds so that next time we wont need to do 16 builds"). Every built site sat
 * at 3.25 to 3.6 while single sections reached 4 (Boxed Israel's Chanukah doorway); a new site begins each section from
 * the nearest one here, adapted to its own business, instead of from a grey box.
 *
 *   node scripts/section-library.mjs                     list every entry (for the page-plan writer and CONCEPT.md's - ready: line)
 *   node scripts/section-library.mjs --add <build-folder> <section> <picture> "<what makes it work>" [--code <path#marker>]
 *        adds one section, only when every judge of the build's newest judging that has Sections: lines gave it 4 or more
 *
 * docs/section-library/library.json: [{id, site, section, scores, what, picture, code, added}]; the picture is copied
 * beside it as <site>-<section>.jpg. CONCEPT.md names an entry as "- ready: #<id> library:<entry id>" (check-concept Ready).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const DIR = path.join(ROOT, 'docs', 'section-library'), FILE = path.join(DIR, 'library.json');
export const library = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; } };

// each judge's score for each section in the newest judging that has Sections: lines
export function sectionScores(text) {
  const parts = text.replace(/\r\n/g, '\n').split(/^## /m).slice(1).filter((p) => /^Sections\s*\d*\s*:/im.test(p));
  const last = parts[parts.length - 1] || '';
  return [...last.matchAll(/^Sections\s*\d*\s*:(.*)$/gim)].map((m) => Object.fromEntries([...m[1].matchAll(/([\w-]+)\s+(\d(?:\.\d+)?)/g)].map((x) => [x[1], Number(x[2])])));
}

const self = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (self) {
  const a = process.argv.slice(2);
  if (a[0] === '--add') {
    const [, dir, section, pic, what] = a, code = a[a.indexOf('--code') + 1];
    if (!dir || !section || !pic || !what || !fs.existsSync(dir) || !fs.existsSync(pic)) { console.error('usage: --add <build-folder> <section> <picture> "<what makes it work>" [--code <path#marker>]'); process.exit(2); }
    const site = path.basename(path.resolve(dir)), jf = path.join(dir, 'gen', 'board', 'judged.md');
    const judges = sectionScores(fs.existsSync(jf) ? fs.readFileSync(jf, 'utf8') : '');
    const scores = judges.map((j) => j[section]);
    if (judges.length < 2 || scores.some((v) => !(v >= 4))) { console.error(`${site} ${section}: the newest judging with Sections: lines gives ${scores.join(', ') || 'no scores'}; only a section every judge (two or more) scored 4 or more goes in`); process.exit(1); }
    const id = `${site}-${section}`, file = `${id}.jpg`;
    fs.mkdirSync(DIR, { recursive: true });
    fs.copyFileSync(pic, path.join(DIR, file));
    const rows = library().filter((r) => r.id !== id);
    rows.push({ id, site, section, scores, what, picture: `docs/section-library/${file}`, code: a.includes('--code') ? code : '', added: new Date().toISOString().slice(0, 10) });
    fs.writeFileSync(FILE, JSON.stringify(rows, null, 1) + '\n');
    console.log(`added ${id} (${scores.join(', ')})`);
  } else {
    const rows = library();
    if (!rows.length) console.log('no sections yet');
    for (const r of rows) console.log(`- library:${r.id} (${r.scores.join(', ')}): ${r.what}\n  picture ${r.picture}${r.code ? `, code ${r.code}` : ''}`);
  }
}
