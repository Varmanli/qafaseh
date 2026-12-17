import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_SEARCH_QUERY_LENGTH,
  resolveClassicalSearch,
  searchPageHref,
} from "./search";

test("empty search returns clean discovery state without invalid query error", () => {
  const state = resolveClassicalSearch({});
  assert.equal(state.hasQuery, false);
  assert.equal(state.invalidQuery, false);
  assert.equal(state.counts.all, 0);
  assert.equal(state.discovery.categories.length, 8);
  assert.ok(state.discovery.featuredWorks.length >= 4);
  assert.ok(state.discovery.featuredAuthors.length >= 4);
});

test("Persian search normalizes Arabic characters and filters by supported result types", () => {
  const allState = resolveClassicalSearch({ q: "سعدي" });
  assert.equal(allState.hasQuery, true);
  assert.equal(allState.invalidQuery, false);
  assert.ok(allState.counts.works > 0);
  assert.ok(allState.counts.authors > 0);
  assert.equal(
    allState.counts.all,
    allState.counts.works + allState.counts.authors + allState.counts.categories,
  );

  const worksOnly = resolveClassicalSearch({ q: "سعدي", type: "works" });
  assert.equal(worksOnly.filters.type, "works");
  assert.ok(worksOnly.works.length > 0);
  assert.equal(worksOnly.authors.length, 0);
  assert.equal(worksOnly.categories.length, 0);

  const authorsOnly = resolveClassicalSearch({ q: "عطار", type: "authors" });
  assert.equal(authorsOnly.filters.type, "authors");
  assert.ok(authorsOnly.authors.some((a) => a.slug === "attar"));
  assert.equal(authorsOnly.works.length, 0);

  const categoriesOnly = resolveClassicalSearch({
    q: "عرفان",
    type: "categories",
  });
  assert.equal(categoriesOnly.filters.type, "categories");
  assert.ok(categoriesOnly.categories.some((c) => c.slug === "mysticism"));
});

test("search enforces max query length and rejects unknown filter types safely", () => {
  const oversized = resolveClassicalSearch({
    q: "ش".repeat(MAX_SEARCH_QUERY_LENGTH + 15),
  });
  assert.equal(oversized.hasQuery, true);
  assert.equal(oversized.invalidQuery, true);
  assert.equal(oversized.counts.all, 0);

  const unknownType = resolveClassicalSearch({
    q: "شاهنامه",
    type: "__proto__",
    page: "99999",
  });
  assert.equal(unknownType.filters.type, "all");
  assert.equal(unknownType.page, 1);

  const noMatch = resolveClassicalSearch({ q: "zz-nonexistent-classical-term" });
  assert.equal(noMatch.hasQuery, true);
  assert.equal(noMatch.invalidQuery, false);
  assert.equal(noMatch.counts.all, 0);
});

test("searchPageHref preserves query, type, and pagination cleanly", () => {
  assert.equal(searchPageHref({}), "/classics/search");
  assert.equal(
    searchPageHref({ q: "حافظ", type: "all" }, 1),
    "/classics/search?q=%D8%AD%D8%A7%D9%81%D8%B8",
  );
  const url = new URL(
    searchPageHref({ q: "حافظ", type: "works" }, 2),
    "https://example.org",
  );
  assert.equal(url.pathname, "/classics/search");
  assert.equal(url.searchParams.get("q"), "حافظ");
  assert.equal(url.searchParams.get("type"), "works");
  assert.equal(url.searchParams.get("page"), "2");
});
