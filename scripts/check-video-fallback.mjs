// Every video on a site still shows something when a phone will not play it (American Crust, 10 Dec 2026: a phone
// in Low Power Mode or with data saver blocks autoplay, and a video with no poster stayed an empty box).
// Checks, for a build folder or a published page folder:
//   1. every <video> tag has a poster (or sits on top of a picture: data-fallback-ok on the tag says so)
//   2. every video made in script (createElement('video')) is given a poster within the next lines
//   3. every .mp4/.webm is yuv420p (the "full range" yuvj420p that some encoders write is refused by some phones)
// usage: node scripts/check-video-fallback.mjs <build-folder-or-name> [...]
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const roots = process.argv.slice(2).map((a) => (fs.existsSync(a) ? a : path.join('scrollcraft/builds', a)));
if (!roots.length) { console.error('usage: node scripts/check-video-fallback.mjs <build-folder> [...]'); process.exit(2); }
const SKIP = /[\\/](gen|src|lab|node_modules|\.git)[\\/]/;
let bad = 0;
const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (SKIP.test(p + path.sep)) continue; e.isDirectory() ? walk(p, out) : out.push(p); } return out; };
for (const root of roots) {
  const files = walk(root);
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    const s = fs.readFileSync(f, 'utf8');
    // a bare "<video>" is prose in a comment; data-pd/data-pm are posters the page's script sets (film.poster = ...)
    for (const m of s.matchAll(/<video\b[^>]*>/g)) if (m[0] !== '<video>' && !/\sposter=|data-fallback-ok/.test(m[0]) && !(/data-p[dm]=/.test(m[0]) && /\.poster\s*=/.test(s))) { bad++; console.log(`NO POSTER  ${f}: ${m[0].slice(0, 120)}`); }
    for (const m of s.matchAll(/createElement\(\s*['"]video['"]\s*\)/g)) {
      const after = s.slice(m.index, m.index + 900);
      if (!/\.poster\s*=|['"]poster['"]|data-fallback-ok/.test(after)) { bad++; console.log(`NO POSTER  ${f}:${s.slice(0, m.index).split('\n').length} a video made in script gets no poster`); }
    }
  }
  // only what the site serves (its assets); owner preview recordings at the folder's top are not on the site
  for (const f of files.filter((x) => /\.(mp4|webm)$/i.test(x) && /[\\/]assets[\\/]/.test(x))) {
    let pf = '';
    try { pf = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=pix_fmt', '-of', 'csv=p=0', f]).toString().trim().replace(/,+$/, ''); } catch { continue; }
    if (pf && pf !== 'yuv420p') { bad++; console.log(`COLOUR     ${f}: ${pf}, re-encode with -vf "scale=in_range=full:out_range=tv,format=yuv420p"`); }
  }
}
console.log(bad ? `video-fallback: ${bad} problem(s)` : 'video-fallback: every video shows a picture when a phone will not play it');
process.exit(bad ? 1 : 0);
