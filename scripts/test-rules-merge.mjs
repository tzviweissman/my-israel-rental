#!/usr/bin/env node
// Self-test of merge3 (scripts/contents.mjs), the rules-file merge commit-rules and push-onto-main share.
// The commit check runs it when either script or contents.mjs changes (8 Dec 2026: the merge doubled R3ab.5-7 on main).
//   node scripts/test-rules-merge.mjs
import assert from 'node:assert/strict';
import { merge3 } from './contents.mjs';

const L = 'x'.repeat(70);   // rule lines are long; an edit is told by its first 60 characters
const cases = [
  ['a contents-list clash takes main\'s list',
    ['T\n- 5: A\n- 9: Mine\nbody\n', 'T\n- 5: A\nbody\n', 'T\n- 5: A\n- 8: Theirs\nbody\n'], {},
    'T\n- 5: A\n- 8: Theirs\nbody\n', 0],
  ['lines both sides added come out once',
    [`A\nR5 | five ${L}\nZ\n`, 'A\nZ\n', `A\nR5 | five ${L}\nZ\n`], { bothAdded: true }, `A\nR5 | five ${L}\nZ\n`, 0],
  ['an edited line replaces main\'s, a new line follows main\'s',
    [`A\nR5 | five ${L}\nR7 | seven ${L} edited\nR8 | new\nZ\n`, 'A\nZ\n', `A\nR5 | five ${L}\nR7 | seven ${L}\nZ\n`], { bothAdded: true },
    `A\nR5 | five ${L}\nR7 | seven ${L} edited\nR8 | new\nZ\n`, 0],
  ['two new sections are both kept, main\'s first, a blank before the heading',
    ['A\n## Mine\nm\nZ\n', 'A\nZ\n', 'A\n## Theirs\nt\nZ\n'], { bothAdded: true }, 'A\n## Theirs\nt\n\n## Mine\nm\nZ\n', 0],
  ['the same line changed two ways is a real clash',
    ['A\nB mine\nZ\n', 'A\nB\nZ\n', 'A\nB theirs\nZ\n'], { bothAdded: true }, null, 1],
  ['without bothAdded, two additions at one spot are a clash (push-onto-main stops)',
    ['A\nmine\nZ\n', 'A\nZ\n', 'A\ntheirs\nZ\n'], {}, null, 1],
];
let failed = 0;
for (const [name, [mine, base, theirs], opts, want, badCount] of cases) {
  try {
    const { text, bad } = merge3(mine, base, theirs, opts);
    assert.equal(bad.length, badCount);
    if (want !== null) assert.equal(text, want);
    console.log(`ok   ${name}`);
  } catch (e) { failed++; console.log(`FAIL ${name}\n${e.message}`); }
}
if (failed) process.exit(1);
console.log(`all ${cases.length} merge cases pass`);
