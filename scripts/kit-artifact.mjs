#!/usr/bin/env node
/**
 * Build a batch's look-at-it-on-your-phone page from the kit's test page in one step (8 Dec 2026; batch 2's page was
 * put together by hand). It takes the demo sections named, the kit pieces they use, and the pictures they point at,
 * and writes one self-contained folder: index.html (CSS and scripts inline) and img/. Publish that folder as an artifact.
 *
 *   node scripts/kit-artifact.mjs <out folder> "<page title>" <section id> [more ids] [--caps caps.json]
 *
 * caps.json (optional): { "<section id>": ["Caption heading", "One or two plain sentences"] }. Without it each section
 * is captioned with its id. A piece is included when its first rule's class or attribute (.light-switch, [data-depth]) is in a chosen section.
 * Check the result before publishing: node scripts/check-kit.mjs --page <out folder>/index.html <ids>
 */
import fs from 'fs';
import path from 'path';

const KIT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../scrollcraft/starter/kit');
const args = process.argv.slice(2), capsAt = args.indexOf('--caps');
const caps = capsAt >= 0 ? JSON.parse(fs.readFileSync(args.splice(capsAt, 2)[1], 'utf8')) : {};
const [out, title, ...ids] = args;
if (!out || !title || !ids.length) { console.error('usage: node scripts/kit-artifact.mjs <out folder> "<title>" <section id>... [--caps caps.json]'); process.exit(1); }

const test = fs.readFileSync(path.join(KIT, 'test.html'), 'utf8');
// the element with this id, through its own closing tag (counting nested tags of the same name)
function cut(id) {
  const open = new RegExp(`<(\\w+)\\b[^>]*\\bid="${id}"[^>]*>`).exec(test);
  if (!open) throw new Error(`no element with id="${id}" in test.html`);
  const tag = open[1], re = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
  re.lastIndex = open.index + open[0].length;
  for (let depth = 1, m; (m = re.exec(test));) if ((m[0][1] === '/' ? --depth : ++depth) === 0) return test.slice(open.index, m.index + m[0].length);
  throw new Error(`id="${id}" is never closed`);
}
let html = ids.map((id) => ({ id, html: cut(id) }));

// pieces: those whose CSS defines a class used in the chosen sections (plus their JS when there is one)
const used = new Set(html.flatMap((s) => [...s.html.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/))));
const pieces = fs.readdirSync(path.join(KIT, 'pieces')).filter((f) => f.endsWith('.css')).map((f) => f.slice(0, -4))
  .filter((p) => { // the piece's own hook: the classes and attributes of its first rule (.light-switch, [data-depth])
    const css = fs.readFileSync(path.join(KIT, 'pieces', p + '.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const first = /(?:^|\n)\s*([^{@\s][^{]*)\{/.exec(css);
    if (!first) return false;
    return [...first[1].matchAll(/\.([a-z][\w-]*)/g)].some((m) => used.has(m[1]))
      || [...first[1].matchAll(/\[([\w-]+)/g)].some((m) => html.some((s) => new RegExp(`\\s${m[1]}[\\s=>]`).test(s.html)));
  });
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');

// pictures: every relative file path the sections name is copied into img/ and the path rewritten
fs.mkdirSync(path.join(out, 'img'), { recursive: true });
const copied = new Map();
const pic = (rel) => {
  const src = path.resolve(KIT, rel.split('?')[0]);
  if (!fs.existsSync(src)) { console.error(`missing picture: ${rel} (setup-worktree --site <slug> keeps a site's pictures)`); process.exitCode = 1; return rel; }
  if (!copied.has(src)) { const site = (/pages\/([^/]+)\//.exec(rel) || [, 'kit'])[1], name = `${site}-${path.basename(src)}`;
    fs.copyFileSync(src, path.join(out, 'img', name)); copied.set(src, 'img/' + name); }
  return copied.get(src);
};
html = html.map((s) => ({ ...s, html: s.html.replace(/((?:\.\.\/|\.\/)?[\w./-]+\.(?:webp|jpe?g|png|avif|svg|mp4|webm))(?=["'\s),?])/g, (p) => (p.includes('/') && !/^https?:/.test(p) ? pic(p) : p)) }));

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const page = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
:root { --accent: #167AB8; --wash: rgba(22,122,184,.14); --ink: #111827; --card: #fff; --ground: #F9FAFB; color-scheme: light; }
*{box-sizing:border-box}
body { margin: 0; font: 16px/1.5 system-ui, sans-serif; color: var(--ink); background: var(--ground); overflow-x: clip; }
header.top { padding: 2.5rem max(5vw,16px) 1rem; max-width: 900px; margin: 0 auto; }
header.top h1 { font-size: clamp(1.9rem,6vw,2.8rem); line-height: 1.05; margin: 0 0 .5rem; text-wrap: balance; }
.cap { max-width: 900px; margin: 3.5rem auto 1rem; padding: 2rem max(5vw,16px) 0; border-top: 1px solid #E3E3E3; }
.cap h2 { margin: 0 0 .3rem; font-size: 1.35rem; } .cap p { margin: 0; color: #4B5563; max-width: 62ch; }
section { max-width: 900px; margin: 0 auto; padding: 1rem max(5vw,16px) 2rem; }
section h2 { font-size: clamp(1.5rem,4.5vw,2.4rem); line-height: 1.1; }
footer { max-width: 900px; margin: 3rem auto; padding: 0 max(5vw,16px); color: #6B7280; font-size: .9rem; }
${pieces.map((p) => read(path.join(KIT, 'pieces', p + '.css'))).join('\n')}
</style></head><body>
<header class="top"><h1>${esc(title)}</h1><p>Try each one on your phone and on a laptop.</p></header>
<main>
${html.map((s) => { const [h, p] = caps[s.id] || [s.id.replace(/-demo$/, '').replace(/-/g, ' ')]; return `<div class="cap"><h2>${esc(h)}</h2>${p ? `<p>${esc(p)}</p>` : ''}</div>\n${s.html}`; }).join('\n')}
</main>
<footer>Built from the kit's test page (scrollcraft/starter/kit/test.html).</footer>
<script>
${read(path.join(KIT, 'base.js'))}
${pieces.map((p) => read(path.join(KIT, 'pieces', p + '.js'))).join('\n')}
</script>
</body></html>
`;
fs.writeFileSync(path.join(out, 'index.html'), page);
console.log(`${out}/index.html: ${ids.length} section(s), pieces ${pieces.join(', ') || 'none'}, ${copied.size} picture(s)`);
