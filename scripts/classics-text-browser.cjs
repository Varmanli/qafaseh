const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { Pool } = require('pg');
const { parse } = require('dotenv');
const jwt = require('jsonwebtoken');
const { chromium } = require('C:/Users/amirhosein/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const env = parse(fs.readFileSync('.env.classics.local'));
  const u = new URL(env.DATABASE_URL);
  assert.equal(`${u.hostname}:${u.port}${u.pathname}`, '127.0.0.1:15439/qafaseh_classics_integration');
  const out = path.resolve(process.env.CLASSICS_QA_OUTPUT || '.local-upload-metadata/classics-text/qa');
  fs.mkdirSync(out, { recursive: true });
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  const edition = (await pool.query("SELECT id FROM classics.work_editions WHERE source_provider='ganjoor-static' ORDER BY id LIMIT 1")).rows[0];
  assert.ok(edition, 'Import required before browser QA');
  const sections = (await pool.query('SELECT * FROM classics.work_sections WHERE edition_id=$1 AND has_text ORDER BY global_order', [edition.id])).rows;
  const admin = (await pool.query('SELECT id,session_version FROM "User" WHERE role=\'ADMIN\' LIMIT 1')).rows[0];
  assert.ok(admin, 'An existing isolated test admin is required');
  const expected = (await pool.query('SELECT * FROM classics.original_text_blocks WHERE section_id=$1 ORDER BY sort_order LIMIT 1', [sections[0].id])).rows[0];
  const regular = (await pool.query("SELECT id,session_version FROM \"User\" WHERE role='USER' LIMIT 1")).rows[0];
  await pool.end();
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const report = { viewports: [], checks: {}, screenshots: [], errors: [] };
  const base = process.env.CLASSICS_QA_BASE_URL || 'http://127.0.0.1:3100';
  const reader = `/classics/works/shahnameh/read/${sections[0].full_path}`;
  const preview = `preview=${encodeURIComponent(edition.id)}`;
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.on('pageerror', e => report.errors.push(e.message));
  page.setDefaultTimeout(20000);
  const shot = async name => { const filename = path.join(out, `${name}.png`); await page.screenshot({ path: filename, fullPage: false, animations: 'disabled' }); report.screenshots.push(filename); };
  async function go(url) { const r = await page.goto(base + url, { waitUntil: 'networkidle', timeout: 120000 }); return r.status(); }
  try {
    assert.equal(await go('/classics/works/shahnameh'), 200);
    await shot('work-detail');
    assert.equal(await page.getByRole('link', { name: 'مطالعه متن اصلی', exact: true }).count(), 0);
    const deniedStatuses = [];
    for (const url of [reader, reader + '?' + preview, '/classics/works/shahnameh/text-search?q=test']) {
      deniedStatuses.push(await go(url));
      // Next's loading boundary can stream HTTP 200 before notFound resolves.
      assert.equal(await page.locator('.original-block,.reading-text').count(), 0);
      assert.ok(!(await page.locator('body').innerText()).includes(expected.hemistich_first));
      assert.ok((await page.locator('meta[name="robots"]').first().getAttribute('content')).includes('noindex'));
    }
    report.checks.deniedHttpStatuses = deniedStatuses;
    report.checks.anonymousDraftDenied = true;
    assert.equal((await context.request.get(base + '/api/classics/ferdowsi/lineages')).status(), 401);
    if (regular) {
      const regularToken = jwt.sign({ id: regular.id, sessionVersion: regular.session_version }, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
      await context.addCookies([{ name: 'token', value: regularToken, url: base, httpOnly: true, sameSite: 'Lax' }]);
      await go(reader + '?' + preview);
      assert.equal(await page.locator('.reading-text').count(), 0);
      assert.equal((await context.request.get(base + '/api/classics/ferdowsi/lineages')).status(), 403);
      assert.equal((await context.request.post(base + '/api/classics/ferdowsi/lineages', { data: {} })).status(), 403);
      report.checks.regularUserDenied = true;
    }
    const token = jwt.sign({ id: admin.id, sessionVersion: admin.session_version }, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
    await context.addCookies([{ name: 'token', value: token, url: base, httpOnly: true, sameSite: 'Lax' }]);
    assert.equal((await context.request.get(base + '/api/classics/ferdowsi/lineages')).status(), 200);
    for (const width of [1440, 1280, 1024, 390, 360]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal(await go(reader + '?' + preview), 200);
      await page.locator('.original-block').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const layout = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, rtl: getComputedStyle(document.querySelector('.reading-text')).direction, font: getComputedStyle(document.querySelector('.reading-text')).fontFamily, columns: getComputedStyle(document.querySelector('.hemistich-pair')).gridTemplateColumns.split(' ').length, blocks: document.querySelectorAll('.original-block').length }));
      assert.ok(layout.scroll <= width, `Overflow at ${width}: ${layout.scroll}`);
      assert.equal(layout.rtl, 'rtl');
      assert.equal(layout.columns, width <= 640 ? 1 : 2);
      assert.ok(layout.blocks <= 200);
      assert.equal(await page.locator('.hemistich-pair').first().locator('span').nth(0).textContent(), expected.hemistich_first);
      assert.equal(await page.locator('.hemistich-pair').first().locator('span').nth(1).textContent(), expected.hemistich_second);
      report.viewports.push(layout);
      await shot(`reader-${width}`);
      if (width === 390) {
        await page.getByRole('button', { name: 'گشودن فهرست مطالب' }).click();
        assert.ok(await page.getByRole('dialog').isVisible());
        await shot('mobile-contents');
        await page.keyboard.press('Escape');
        assert.equal(await page.getByRole('dialog').isVisible(), false);
        report.checks.mobileDrawer = true;
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator('.reading-settings summary').click();
    await page.getByLabel('اندازهٔ قلم').selectOption('26');
    await page.getByLabel('فاصلهٔ سطرها').selectOption('3');
    await page.getByLabel('پهنای متن').selectOption('680');
    for (const theme of ['paper', 'dark', 'light']) {
      await page.getByLabel('رنگ کاغذ').selectOption(theme);
      assert.equal(await page.locator('.original-reader').getAttribute('data-reading-theme'), theme);
      await shot('settings-' + theme);
    }
    await page.getByLabel('شمارهٔ ابیات').uncheck();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('classics-reading') || '{}').numbers === false);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('.original-reader')?.getAttribute('data-numbers') === 'false');
    assert.equal(await page.locator('.original-reader').getAttribute('data-numbers'), 'false');
    assert.equal(await page.locator('.reading-text').evaluate(e => getComputedStyle(e).fontSize), '26px');
    report.checks.settingsPersisted = true;
    const next = page.getByRole('navigation', { name: 'بخش‌های متن' }).getByRole('link').last();
    await next.click();
    await page.waitForURL('**/' + sections[1].full_path + '?**');
    assert.ok(page.url().includes(preview));
    report.checks.nextNavigation = true;
    await page.getByRole('navigation', { name: 'بخش‌های متن' }).getByRole('link').first().click();
    await page.waitForURL('**/' + sections[0].full_path + '?**');
    report.checks.previousNavigation = true;
    await page.locator('#edition-source').scrollIntoViewIfNeeded();
    await shot('edition-source');
    assert.ok(await page.getByRole('link', { name: 'منبع متن', exact: true }).count());
    report.checks.attribution = true;
    assert.equal(await go('/classics/works/shahnameh/text-search?' + preview + '&q=' + encodeURIComponent('خداوند')), 200);
    const results = page.locator('ul.space-y-6 > li');
    assert.ok(await results.count() > 0);
    assert.ok(await results.count() <= 20);
    await shot('original-search');
    await results.first().getByRole('link').click();
    await page.waitForURL('**#verse-*');
    await page.locator('.original-block:target').waitFor({ state: 'attached' });
    report.checks.directVerseLink = true;
    assert.equal(await go('/classics/works/shahnameh/read?' + preview), 200);
    await shot('contents-desktop');
    report.checks.contents = true;
    report.checks.catalogViewports = [];
    for (const width of [1440, 1280, 1024, 390, 360]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const route of ['/classics', '/classics/categories/epic-mythology', '/classics/authors', '/classics/authors/ferdowsi', '/classics/works', '/classics/works/shahnameh', '/classics/ferdowsi']) {
        assert.equal(await go(route), 200);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        assert.equal(overflow, false, `${route} overflow at ${width}`);
        report.checks.catalogViewports.push({ route, width, overflow });
      }
    }
    await context.clearCookies();
    await go(reader + '?' + preview);
    assert.equal(await page.locator('.reading-text').count(), 0);
    report.checks.previewCacheIsolation = true;
  } catch (e) { report.failure = e.stack; report.failureUrl = page.url(); process.exitCode = 1; }
  finally { fs.writeFileSync(path.join(out, 'browser-report.json'), JSON.stringify(report, null, 2)); console.log(JSON.stringify(report, null, 2)); await browser.close(); }
})();
