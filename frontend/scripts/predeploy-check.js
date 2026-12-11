#!/usr/bin/env node
/**
 * Checks that must pass before the website (this frontend) goes live (11 Dec 2026, Tzvi: "make sure that
 * nothing is deployed without all the checks").
 *
 * Railway runs this as the first half of the build command in frontend/railway.json:
 *     node scripts/predeploy-check.js && yarn run build
 * so a failure here stops the build, nothing is published, and the site that is live stays live.
 * Run it yourself the same way from frontend/:  node scripts/predeploy-check.js
 *
 * What it checks, in order (it stops at the first failure):
 *   1. server.js and the two files it loads parse (the CRA build never looks at them).
 *   2. scripts/test-seo-prerender.js: page titles and crawler content (fake API, no network).
 *   3. scripts/test-proxy-retry.js: the API proxy resends reads, and writes only on a reused connection.
 *   4. The unit tests in src/ (jest, through craco), except the files listed in SKIP_JEST below.
 * After it, `yarn run build` compiles the app; a compile error stops the publish the same way.
 *
 * Every check runs with the production variables removed (only PATH, HOME and a few harmless ones are
 * passed on), so no test can reach the live API or a real key while the site is being built.
 */
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const FRONTEND = path.join(__dirname, '..');

// Test files left out of the unit-test step, each with why. Keep this short and say what would bring it back.
const SKIP_JEST = {
  // Imports the whole app (App.js) to reach one function, and jest 27 cannot load all of it: react-router v7's
  // "react-router/dom" export, TextEncoder, date-fns ES modules, @radix-ui/utils... Bring it back by moving
  // inviteMessage into a small file of its own and testing that.
  'src/components/admin/InviteBusinessesTab.test.js': 'loads the whole app; jest 27 cannot (11 Dec 2026)',
};

// Railway builds this service from the frontend/ folder alone, so a test that reads a file from outside it
// (the shared price cases) cannot run there. It still runs wherever the whole repository is present.
const fs = require('node:fs');
if (!fs.existsSync(path.join(FRONTEND, '..', 'shared', 'listing_price_cases.json'))) {
  SKIP_JEST['src/utils/listingPrice.test.js'] = 'needs ../shared, which this build does not have';
}

const KEEP = ['PATH', 'HOME', 'TMPDIR', 'TMP', 'TEMP', 'LANG', 'LC_ALL', 'TERM', 'SYSTEMROOT', 'COMSPEC', 'PATHEXT',
  'APPDATA', 'LOCALAPPDATA', 'USERPROFILE', 'NODE_OPTIONS', 'YARN_CACHE_FOLDER', 'npm_config_cache'];
const cleanEnv = {};
for (const k of KEEP) if (process.env[k] !== undefined) cleanEnv[k] = process.env[k];
cleanEnv.CI = 'true';
cleanEnv.NODE_ENV = 'test';

const steps = [
  ['server code parses', process.execPath, ['--check', 'server.js']],
  ['seoPrerender.js parses', process.execPath, ['--check', 'seoPrerender.js']],
  ['businessHost.js parses', process.execPath, ['--check', 'businessHost.js']],
  ['page titles and crawler content (test-seo-prerender)', process.execPath, ['scripts/test-seo-prerender.js']],
  ['API proxy retries (test-proxy-retry)', process.execPath, ['scripts/test-proxy-retry.js']],
  ['unit tests in src/ (jest)', process.execPath, [
    require.resolve('@craco/craco/dist/bin/craco.js', { paths: [FRONTEND] }), 'test', '--watchAll=false',
    ...Object.keys(SKIP_JEST).map((f) => `--testPathIgnorePatterns=${f.replace(/[.]/g, '\\.')}`),
  ]],
];

console.log('== Pre-publish checks: website ==');
for (const f of Object.keys(SKIP_JEST)) console.log(`   (left out of the unit tests: ${f}: ${SKIP_JEST[f]})`);
const started = Date.now();
for (const [name, cmd, args] of steps) {
  const t = Date.now();
  console.log(`\n-- ${name}`);
  const r = spawnSync(cmd, args, { cwd: FRONTEND, env: cleanEnv, stdio: 'inherit', timeout: 10 * 60 * 1000 });
  const secs = ((Date.now() - t) / 1000).toFixed(1);
  if (r.status !== 0) {
    console.error(`\nPREDEPLOY CHECKS FAILED: "${name}" (${r.error ? r.error.message : `exit ${r.status}`}, ${secs}s).`);
    console.error('Nothing was published; the live site is unchanged. Fix the failure above and push again.');
    process.exit(1);
  }
  console.log(`-- ok: ${name} (${secs}s)`);
}
console.log(`\nPREDEPLOY CHECKS PASSED: website (${((Date.now() - started) / 1000).toFixed(0)}s)`);
