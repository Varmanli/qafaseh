import assert from "node:assert/strict";
import test from "node:test";
import {
  getCategoryWorkCount,
  getFeaturedWorks,
  getHeritageWorks,
  getVisibleClassicalWorks,
  getWorkBySlug,
  getWorksByAuthor,
  getWorksByCategory,
  isWorkHrefVisible,
  isWorkSlugVisible,
  searchClassicalCatalog,
} from "./index";
import { worksDirectory } from "./directory";
import { resolveClassicalSearch } from "./search";

const HIDDEN_WORKS = [
  "bustan",
  "divan-hafez",
  "garshaspnameh",
  "haft-peykar",
  "kalileh-va-demneh",
  "khosrow-va-shirin",
  "mantiq-al-tayr",
  "masnavi-manavi",
  "robaiyat-khayyam",
  "safarnameh-naser-khosrow",
  "tarikh-beyhaqi",
  "vis-va-ramin",
];

async function withVisibleWorks<T>(value: string | undefined, fn: () => T | Promise<T>): Promise<T> {
  const previous = process.env.CLASSICS_VISIBLE_WORK_SLUGS;
  if (value === undefined) delete process.env.CLASSICS_VISIBLE_WORK_SLUGS;
  else process.env.CLASSICS_VISIBLE_WORK_SLUGS = value;
  try {
    return await fn();
  } finally {
    if (previous === undefined) delete process.env.CLASSICS_VISIBLE_WORK_SLUGS;
    else process.env.CLASSICS_VISIBLE_WORK_SLUGS = previous;
  }
}

test("CLASSICS_VISIBLE_WORK_SLUGS restricts catalog, directory, search, author, category, featured, and heritage shelves to shahnameh and golestan", async () => {
  await withVisibleWorks("shahnameh,golestan", () => {
    const visible = getVisibleClassicalWorks().map((w) => w.slug).sort();
    assert.deepEqual(visible, ["golestan", "shahnameh"]);

    // Allowed works remain accessible
    assert.equal(isWorkSlugVisible("shahnameh"), true);
    assert.equal(isWorkSlugVisible("golestan"), true);
    assert.equal(getWorkBySlug("shahnameh")?.slug, "shahnameh");
    assert.equal(getWorkBySlug("golestan")?.slug, "golestan");

    // All 12 non-launch works are hidden from direct lookup and href checks
    for (const slug of HIDDEN_WORKS) {
      assert.equal(isWorkSlugVisible(slug), false, `expected ${slug} hidden`);
      assert.equal(getWorkBySlug(slug), undefined, `expected getWorkBySlug(${slug}) undefined`);
      assert.equal(isWorkHrefVisible(`/classics/works/${slug}`), false);
      assert.equal(isWorkHrefVisible(`/classics/works/${slug}/read`), false);
    }

    assert.equal(isWorkHrefVisible("/classics/works/shahnameh"), true);
    assert.equal(isWorkHrefVisible("/classics/works/golestan/sample/dibache"), true);
    assert.equal(isWorkHrefVisible("/classics/authors/ferdowsi"), true);

    // Directory only lists shahnameh and golestan
    const dir = worksDirectory({});
    assert.deepEqual(dir.items.map((w) => w.slug).sort(), ["golestan", "shahnameh"]);
    assert.equal(dir.total, 2);

    // Search cannot find hidden works (e.g. مثنوی معنوی, دیوان حافظ, بوستان)
    assert.equal(searchClassicalCatalog("مثنوی").works.length, 0);
    assert.equal(searchClassicalCatalog("دیوان حافظ").works.length, 0);
    assert.equal(searchClassicalCatalog("بوستان").works.length, 0);
    assert.deepEqual(searchClassicalCatalog("شاهنامه").works.map((w) => w.slug), ["shahnameh"]);
    assert.deepEqual(searchClassicalCatalog("گلستان").works.map((w) => w.slug), ["golestan"]);

    const searchState = resolveClassicalSearch({ q: "مثنوی" });
    assert.equal(searchState.works.length, 0);
    assert.deepEqual(
      searchState.discovery.featuredWorks.map((w) => w.slug).sort(),
      ["golestan", "shahnameh"],
    );

    // Featured, heritage, author, and category shelves exclude hidden works
    assert.deepEqual(getFeaturedWorks().map((w) => w.slug).sort(), ["golestan", "shahnameh"]);
    assert.deepEqual(getHeritageWorks(), []);
    assert.deepEqual(getWorksByAuthor("saadi").map((w) => w.slug), ["golestan"]);
    assert.deepEqual(getWorksByAuthor("molana"), []);
    assert.deepEqual(getWorksByCategory("epic-mythology").map((w) => w.slug), ["shahnameh"]);
    assert.equal(getCategoryWorkCount("epic-mythology"), 1);
    assert.deepEqual(getWorksByCategory("mysticism"), []);
    assert.equal(getCategoryWorkCount("mysticism"), 0);
  });
});

test("unset or wildcard CLASSICS_VISIBLE_WORK_SLUGS preserves full catalog for future progressive launches", async () => {
  await withVisibleWorks(undefined, () => {
    assert.ok(getVisibleClassicalWorks().length > 14);
    assert.equal(getWorkBySlug("masnavi-manavi")?.slug, "masnavi-manavi");
  });
  await withVisibleWorks("*", () => {
    assert.ok(getVisibleClassicalWorks().length > 14);
    assert.equal(getWorkBySlug("bustan")?.slug, "bustan");
  });
});
