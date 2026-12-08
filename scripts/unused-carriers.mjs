#!/usr/bin/env node
/**
 * What the carrier (the product that goes down the page) can do, and which of those actions our sites have used least
 * (Tzvi, 8 Dec 2026: "Do all 3", after docs/what-makes-a-5.md). unused-moves.mjs does this for openings; this does it
 * for the carrier's "does:" lines (rules 3ae.3), so two sites do not both spill and stack. Build phase 3, beside the
 * ideas: the ideas writer gets this list and picks from the top.
 *
 *   node scripts/unused-carriers.mjs        the actions, least used first, each with the site we scored 4+ that does it
 *
 * Our use: every "does:" line in scrollcraft/builds/<site>/CONCEPT.md, matched by the action's words.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
// each action: its words in a does: line, and where we saw it on a site our judges scored 4 or more
export const ACTIONS = [
  ['sits inside a giant word', /\b(in|inside|into) (the |a )?(giant |big )?(word|title|wordmark|letter)|\bword\b/i, 'CRAV Burgers (burger in the title), Sweet Tape (rolls in the letters)'],
  ['slides through the wordmark', /\bthrough (the )?(wordmark|name|letters?)/i, 'Still (the can through a window in the name)'],
  ['cracks or splits open', /\b(crack|split|break)s?\b/i, 'Palmo (the coconut cracks open)'],
  ['opens to show what is inside', /\bopens?\b|\blid\b/i, 'Odyssée (the pearl), Palmo'],
  ['grows to fill the screen', /\bgrows?\b|\bfills? the screen\b/i, 'Palmo (the coconut grows between the words)'],
  ['rolls or travels across', /\brolls?\b|\bacross\b/i, 'Sweet Tape (rolls cross each word)'],
  ['tilts or turns to show its side', /\b(tilt|turn|spin|rotate)s?\b/i, 'Agrumea Farm (the jars tilt)'],
  ['spills or pours its contents', /\b(spill|pour|tip)s?\b/i, 'Delta Cafes (beans), our Boxed Israel treats'],
  ['stacks or piles up', /\b(stack|pile)s?\b/i, 'Sweet Tape (rolls piled under the name at the end)'],
  ['glows or lights up', /\b(glow|light)s?( up)?\b/i, "Buck's Sauce (the bottle glows on the dark ground)"],
  ['lands with the name at the end', /\blands?\b/i, 'Odyssée (the name on the pearl), Sweet Tape'],
  ['multiplies into the range', /\b(multipl|becomes? (the|a) (range|row|grid)|copies)/i, 'Sweet Tape (one roll becomes the family)'],
];

export function used() {
  const dir = path.join(ROOT, 'scrollcraft', 'builds'), count = Object.fromEntries(ACTIONS.map(([a]) => [a, []]));
  for (const site of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const f = path.join(dir, site, 'CONCEPT.md');
    if (!fs.existsSync(f)) continue;
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bdoes:\s*([^|;\n]+)/gi))
      for (const [a, re] of ACTIONS) if (re.test(m[1]) && !count[a].includes(site)) count[a].push(site);
  }
  return count;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const c = used();
  const rows = ACTIONS.map(([a, , from]) => [a, c[a], from]).sort((x, y) => x[1].length - y[1].length);
  console.log('Carrier actions, least used by our sites first (rules 3ae.3). Plan each section\'s "does:" from the top:');
  for (const [a, sites, from] of rows) console.log(`- ${a}: ${sites.length ? `used by ${sites.join(', ')}` : 'not used yet'} | seen on ${from}`);
}
