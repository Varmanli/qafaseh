import test from "node:test";
import assert from "node:assert/strict";
import { sectionContentInput, sectionContentSchema } from "./section-content";

test("section enrichment accepts plain text and safe images but rejects unsafe URLs", () => {
  assert.equal(sectionContentSchema.parse({ narrative: "روایت", banner: "/classics/art.webp" }).narrative, "روایت");
  for (const banner of ["javascript:alert(1)", "//evil.test/a", "/\\evil.test/a", "https://u:p@example.org/a"])
    assert.equal(sectionContentSchema.safeParse({ banner }).success, false);
  assert.equal(sectionContentSchema.safeParse({ illustrations: Array(7).fill("/a.webp") }).success, false);
});
test("meaning writes cannot repeat a block or exceed the current reader page", () => {
  const base = {sectionId: "section", content: {}, meanings: [{blockId: "block", body: "معنی"}]};
  assert.equal(sectionContentInput.safeParse(base).success, true);
  assert.equal(sectionContentInput.safeParse({...base, meanings: [...base.meanings, ...base.meanings]}).success, false);
  assert.equal(sectionContentInput.safeParse({...base, meanings: Array.from({length:201},(_,i)=>({blockId:String(i),body:""}))}).success, false);
});
