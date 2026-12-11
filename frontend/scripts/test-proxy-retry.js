#!/usr/bin/env node
/**
 * The API proxy in server.js sends a GET once more when the connection drops before any reply (8 Nov 2026,
 * "Failed to load marketplace" after clearing a search). A fake API drops the first connection of every
 * request path; a GET must still come back 200 (second try).
 * Since 1 Dec 2026 a write is resent too, but ONLY when the dropped connection was a reused one (the API
 * never saw it): a POST on a fresh connection must come back 502 (never resent), and a POST on a connection
 * kept open from an earlier request must come back 200 (second try). Until 11 Dec 2026 this test still
 * expected 502 for every POST and so failed against the 1 Dec rule.
 *
 *   node frontend/scripts/test-proxy-retry.js      exit 1 when it fails
 */
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');

const seen = new Map();
const api = http.createServer((req, res) => {
  const n = (seen.get(req.method + req.url) || 0) + 1;
  seen.set(req.method + req.url, n);
  if (n === 1) { req.socket.destroy(); return; } // the dropped connection
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, try: n }));
});

const get = (port, method) => new Promise((resolve) => {
  const r = http.request({ port, method, path: '/api/marketplace/gigs?limit=0' }, (res) => {
    let body = ''; res.on('data', (c) => { body += c; }); res.on('end', () => resolve({ status: res.statusCode, body }));
  });
  r.on('error', (e) => resolve({ status: 0, body: e.message }));
  r.end(method === 'POST' ? '{}' : undefined);
});

api.listen(0, async () => {
  const apiPort = api.address().port, port = 3900 + Math.floor(Math.random() * 90);
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), API_PROXY_TARGET: `http://127.0.0.1:${apiPort}` }, stdio: 'ignore',
  });
  await new Promise((r) => setTimeout(r, 1500));
  // First request of the run: the proxy has no open connection to the API, so the POST goes on a fresh one.
  const fresh = await get(port, 'POST');
  const g = await get(port, 'GET');
  seen.clear();
  // The GET's second try left a connection open, so this POST goes on a reused one.
  const reused = await get(port, 'POST');
  srv.kill(); api.close();
  const ok = fresh.status === 502
    && g.status === 200 && /"try":2/.test(g.body)
    && reused.status === 200 && /"try":2/.test(reused.body);
  console.log(`POST fresh ${fresh.status} | GET ${g.status} ${g.body} | POST reused ${reused.status} ${reused.body}`);
  console.log(ok ? 'proxy retry: ok' : 'proxy retry: FAILED');
  process.exit(ok ? 0 : 1);
});
