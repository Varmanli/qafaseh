import assert from "node:assert/strict";
import test from "node:test";
import { sectionLabel, shahnamehGroups } from "./shahnameh-sections";

test("the illustrated catalogue and narrative archive share era boundaries and preserve reading order", () => {
  const paths = ["aghaz", "qmars", "garshasp", "kqobad", "homa", "darab", "yazdgerd3"];
  const sections = paths.flatMap((id, i) => {
    const chapter = {
      id,
      title: id,
      full_path: "shahname/" + id,
      global_order: i * 2,
      has_text: false,
      parent_id: null,
    };
    return [
      chapter,
      {
        ...chapter,
        id: id + "-1",
        parent_id: id,
        full_path: chapter.full_path + "/sh1",
        global_order: i * 2 + 1,
        has_text: true,
        title: "بخش ۱ - آغاز کتاب",
      },
    ];
  });
  const result = shahnamehGroups(sections);
  assert.deepEqual(
    result.map((r) => r.chapter),
    [0, 1, 1, 2, 2, 3, 3],
  );
  assert.deepEqual(
    result.map((r) => r.parent),
    paths,
  );
  assert.deepEqual(
    result.map((r) => r.section.id),
    paths.map((path) => path + "-1"),
  );
  assert.equal(result[0].label, "aghaz · بخش ۱");
  assert.equal(result[0].title, "آغاز کتاب");
});

test("only numbered section prefixes move into the reader byline", () => {
  assert.deepEqual(sectionLabel("بخش ۱۲ — زال و رودابه"), { number: "بخش ۱۲", title: "زال و رودابه" });
  assert.deepEqual(sectionLabel("زال - رودابه"), { number: "", title: "زال - رودابه" });
});
