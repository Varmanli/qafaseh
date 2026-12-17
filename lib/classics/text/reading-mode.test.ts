import assert from "node:assert/strict";
import test from "node:test";
import { readingHref, readingPlan, type ReaderSection } from "./reading-mode";

const section = (id: string, blocks: number, narrative = false, summary = false): ReaderSection => ({
  id, parentId: null, title: id, href: `/classics/works/example/read/${id}`, blocks, narrative, summary,
});

test("reader plans paginate original blocks in book order and skip gaps per mode", () => {
  const sections = [section("root", 0, false, true), section("prose", 203, true), section("verse", 4), section("end", 2, true, true)];
  const original = readingPlan(sections, "original");
  assert.equal(original.units, 209);
  assert.deepEqual(original.chunks.map(({ section, page, start, length }) => [section.id, page, start, length]), [
    ["prose", 1, 0, 200], ["prose", 2, 200, 3], ["verse", 1, 203, 4], ["end", 1, 207, 2],
  ]);
  assert.deepEqual(readingPlan(sections, "narrative").chunks.map(({ section }) => section.id), ["prose", "end"]);
  assert.deepEqual(readingPlan(sections, "summary").chunks.map(({ section }) => section.id), ["root", "end"]);
});

test("reading deep links retain preview and editorial options with a paged block anchor", () => {
  const target = { ...section("chapter", 220), href: "/classics/works/example/read/chapter?preview=one%3Atwo&draft=0" };
  const url = new URL(readingHref(target, { section: target.id, mode: "original", page: 2, block: "verse-ی" }), "https://example.test");
  assert.deepEqual(Object.fromEntries(url.searchParams), { preview: "one:two", draft: "0", page: "2", reading: "original" });
  assert.equal(decodeURIComponent(url.hash), "#verse-ی");
});
