import assert from "node:assert/strict";
import test from "node:test";
import { CLASSICAL_AUTHORS, CLASSICAL_WORKS, getCategoriesForWork } from "./index";
import { authorsDirectory, worksDirectory, directoryFilters, directoryPageHref } from "./directory";

test("directories preserve every record through bounded pages", () => {
  for (const [browse, catalog, limit] of [[authorsDirectory, CLASSICAL_AUTHORS, 12], [worksDirectory, CLASSICAL_WORKS, 18]] as const) {
    const first = browse({});
    const ids: string[] = [];
    for (let page = 1; page <= first.pageCount; page++) {
      const result = browse({ page: String(page) });
      assert.ok(result.items.length <= limit);
      ids.push(...result.items.map(item => item.id));
    }
    assert.deepEqual(ids, catalog.map(item => item.id));
    assert.equal(browse({ page: "999999" }).page, first.pageCount);
    assert.equal(browse({ page: "-1" }).page, 1);
    assert.equal(browse({ page: "Infinity" }).page, 1);
  }
});

test("Persian search and combined work filters retain existing matching", () => {
  assert.equal(authorsDirectory({ q: "سعدي" }).items[0]?.slug, "saadi");
  const result = worksDirectory({ q: "سعدي", category: "wisdom-ethics", form: "mixed" });
  assert.ok(result.total > 0);
  assert.ok(result.items.every(work => work.textForm === "mixed" && getCategoriesForWork(work.id).some(c => c.slug === "wisdom-ethics")));
  const shahnameh = worksDirectory({ q: "شاهنامه", status: "in_progress" });
  assert.ok(shahnameh.items.some(work => work.slug === "shahnameh"));
  assert.equal(worksDirectory({ q: "zz-no-such-work" }).total, 0);
  assert.equal(authorsDirectory({ q: "zz-no-such-author" }).total, 0);
});

test("author sorting and filters do not mutate the catalog", () => {
  const original = CLASSICAL_AUTHORS.map(author => author.id);
  const ascending = authorsDirectory({ sort: "name-asc" }).items.map(author => author.name);
  assert.deepEqual(ascending, [...ascending].sort((a, b) => a.localeCompare(b, "fa")));
  const result = authorsDirectory({ category: "epic-mythology" });
  assert.ok(result.items.every(author => author.categorySlugs.includes("epic-mythology")));
  assert.deepEqual(CLASSICAL_AUTHORS.map(author => author.id), original);
});

test("directory parameters are bounded and paging links preserve active filters", () => {
  const invalid = directoryFilters({ q: "x".repeat(300), form: "toString", status: "__proto__", category: "bad", sort: "bad" });
  assert.equal(invalid.q.length, 200);
  assert.equal(invalid.form, "all"); assert.equal(invalid.status, "all"); assert.equal(invalid.category, "all");
  const filters = directoryFilters({ q: "سعدی", category: "wisdom-ethics", form: "mixed", status: "planned" });
  const url = new URL(directoryPageHref("/classics/works", filters, 2), "https://example.org");
  assert.equal(url.searchParams.get("q"), "سعدی"); assert.equal(url.searchParams.get("form"), "mixed");
  assert.equal(url.searchParams.get("category"), "wisdom-ethics"); assert.equal(url.searchParams.get("status"), "planned");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(directoryFilters({ q: ["اول", "دوم"] }).q, "اول");
});


test("work sorting spans all pages, preserves filters and leaves catalog order intact", () => {
  const original = CLASSICAL_WORKS.map(work => work.id);
  for (const sort of ["name-asc", "name-desc"]) {
    const expected = [...CLASSICAL_WORKS].sort((a, b) => (sort === "name-asc" ? 1 : -1) * a.title.localeCompare(b.title, "fa"));
    const ids: string[] = [];
    for (let page = 1; page <= worksDirectory({sort}).pageCount; page++) ids.push(...worksDirectory({sort,page:String(page)}).items.map(work => work.id));
    assert.deepEqual(ids, expected.map(work => work.id));
    const url = new URL(directoryPageHref("/classics/works", directoryFilters({sort, form:"mixed", category:"wisdom-ethics"}),2),"https://example.org");
    assert.equal(url.searchParams.get("sort"),sort);
    assert.equal(url.searchParams.get("form"),"mixed");
    assert.equal(url.searchParams.get("category"),"wisdom-ethics");
  }
  assert.deepEqual(CLASSICAL_WORKS.map(work => work.id),original);
});
