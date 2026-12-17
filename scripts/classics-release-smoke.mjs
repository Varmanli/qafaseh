import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const [address, manifestFile, access = "open"] = process.argv.slice(2);
const base = new URL(address);
if (base.hostname !== "127.0.0.1" || !["open", "closed"].includes(access)) throw Error("Use the isolated local application");
const report = [];
async function request(path, status = 200) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(20000), redirect: "manual" });
  assert.equal(response.status, status, path);
  report.push({ path, status });
  return response;
}

for (const path of ["/", "/books", "/classics", "/classics/works", "/classics/works/shahnameh", "/classics/works/golestan",
  "/classics/works/shahnameh/stories", "/classics/works/shahnameh/characters"]) {
  await (await request(path)).arrayBuffer();
}
const shahnameh = "/classics/works/shahnameh/read/shahname/aghaz/sh1";
const original = await (await request(shahnameh)).text();
assert.match(original, /reading-text/);
assert.match(original, /noindex/);
const section = "shahnameh-ganjoor-d275703c5b53:s:poem:1321";
const parameters = new URLSearchParams({ section, edition: "shahnameh-ganjoor-d275703c5b53", mode: "original", draft: "1" });
const chunk = await request("/api/classics/reading/shahnameh?" + parameters);
assert.match(chunk.headers.get("cache-control") ?? "", /private.*no-store/);
const text = await chunk.json();
assert.ok(text.blocks.length > 0);
assert.equal(text.draft, false);
assert.ok(text.meanings.every(item => !item.isDraft));
await request("/classics/works/bustan/read", 404);

const sample = "/classics/works/golestan/sample/dibache";
const sampleData = "/classics/works/golestan/sample/data?story=dibache";
if (access === "open") {
  assert.match(await (await request(sample)).text(), /دیباچه/);
  const story = await (await request(sampleData)).json();
  assert.equal(story.source.blocks.length, 120);
  assert.equal(story.glossary.length, 8);
  assert.ok(story.summary && story.narrative.length && story.explanations.length && story.imageCaption);
} else {
  await request(sample, 404);
  await request(sampleData, 404);
}
assert.match(await (await request("/classics/works/golestan/read/golestan/gbab1/sh1")).text(), /reading-text/);
assert.match(await (await request("/sitemap.xml")).text(), /<sitemapindex/);
const classics = await (await request("/classics/sitemap.xml")).text();
assert.match(classics, /\/classics\/works\/shahnameh/);
assert.match(classics, /\/classics\/works\/golestan/);
assert.doesNotMatch(classics, /\/read\/|\/sample\//);
assert.match(await (await request("/robots.txt")).text(), /Sitemap:/);

const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
for (const path of ["classics/artwork/sections/shahnameh-01.webp", "classics/artwork/golestan-stories/dibache.webp", "classics/shahnameh-hero/court.glb"]) {
  const item = manifest.files.find(asset => asset.path === path);
  const response = await request("/" + path);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length, item.bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), item.sha256);
}
if (process.env.CLASSICS_SMOKE_LEGACY_MEDIA === "1") {
  const item = manifest.files.find(asset => asset.store === "s3" && asset.path.endsWith("1777666117539-3cfc6592-6b11-47e3-bff0-8aa98c780039.webp"));
  const response = await request("/classics/ferdowsi/" + item.path);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length, item.bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), item.sha256);
}

if (access === "open" && process.env.CLASSICS_PLAYWRIGHT_MODULE) {
  const { chromium } = createRequire(import.meta.url)(process.env.CLASSICS_PLAYWRIGHT_MODULE);
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const page = await browser.newPage({ baseURL: base.origin, viewport: { width: 1200, height: 900 } });
    await page.goto(shahnameh, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "حالت مطالعه", exact: true }).click();
    await page.getByRole("dialog").waitFor();
    await page.getByRole("dialog").getByText(/به نام خداوند/).first().waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    await page.goto(sample, { waitUntil: "domcontentloaded" });
    const tabs = page.getByRole("group", { name: "بخش‌های مطالعه" }).first();
    const buttons = tabs.getByRole("button");
    assert.ok(await buttons.count() >= 3);
    const tab = buttons.nth(1);
    await tab.click();
    assert.equal(await tab.getAttribute("aria-pressed"), "true");
    await page.getByRole("button", { name: "فهرست مطالب" }).click();
    await page.getByRole("button", { name: "بخش بعدی" }).first().waitFor({ state: "attached" });
    report.push({ browser: "Edge", checked: ["Shahnameh focus reader", "Golestan reading tabs and contents"] });
  } finally {
    await browser.close();
  }
}
console.log(JSON.stringify({ access, report }));
