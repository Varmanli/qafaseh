const fs = require('node:fs');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { parse } = require('dotenv');

(async () => {
  const env = parse(fs.readFileSync('.env.classics.local'));
  const target = new URL(env.DATABASE_URL);
  assert.equal(`${target.hostname}:${target.port}${target.pathname}`, '127.0.0.1:15439/qafaseh_classics_integration');
  const log = fs.createWriteStream('.local-upload-metadata/classics-text-production-server.log');
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '3103'], {
    env: { ...process.env, ...env, NODE_ENV: 'production', CLASSICS_TEXT_PREVIEW: 'true' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.pipe(log); child.stderr.pipe(log);
  const base = 'http://127.0.0.1:3103';
  const results = [];
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      try { const r = await fetch(base + '/api/health', { signal: AbortSignal.timeout(1000) }); if (r.status === 200) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    assert.ok(ready, 'Production server did not become ready');
    for (const route of ['/classics', '/classics/authors/ferdowsi', '/classics/works/shahnameh', '/classics/ferdowsi']) {
      const response = await fetch(base + route); assert.equal(response.status, 200); results.push({ route, status: response.status });
    }
    for (const route of ['/classics/works/shahnameh/read/shahname/aghaz/sh1', '/classics/works/shahnameh/read/shahname/aghaz/sh1?preview=shahnameh-ganjoor-d275703c5b53', '/classics/works/shahnameh/text-search?preview=shahnameh-ganjoor-d275703c5b53&q=test']) {
      const response = await fetch(base + route); const html = await response.text();
      assert.ok(!html.includes('به نام خداوندِ جان و خرد'));
      assert.ok(!html.includes('class="reading-text"'));
      assert.ok(html.includes('noindex'));
      results.push({ route, status: response.status, draftContentAbsent: true, noindex: true });
    }
    const sitemap = await (await fetch(base + '/classics/sitemap.xml')).text();
    assert.ok(!sitemap.includes('/read/') && !sitemap.includes('/text-search'));
    const report = { productionMode: true, previewFlagCannotOverrideProduction: true, draftSitemapEntries: 0, routes: results };
    fs.writeFileSync('.local-upload-metadata/classics-text-production-check.json', JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { child.kill(); log.end(); }
})();
