import test from "node:test";
import assert from "node:assert/strict";
import { annotate, searchText } from "./reading";
import { GOLESTAN_READING_ORDER as stories } from "./sample";
import { getGolestanChapter } from "./chapters";
import { normalizeLiteraryText } from "../text/normalize";

test("annotations keep all 1,992 source blocks verbatim, including marks and spaces", () => {
  for (const story of stories) {
    let marked = 0;
    for (const block of story.source.blocks) {
      for (const source of [block.body, block.first, block.second]) {
        if (!source) continue;
        const parts = annotate(source, story.glossary);
        assert.equal(parts.map((p) => p.text).join(""), source);
        for (const part of parts)
          if (part.entry) {
            assert.equal(
              normalizeLiteraryText(part.text),
              normalizeLiteraryText(part.entry.word),
            );
            marked++;
          }
      }
    }
    assert.ok(marked, story.slug);
  }
});
test("longest full word wins and matches do not cross punctuation", () => {
  const entries = ["جان", "جان پاک", "فتنه‌انگیز"].map((word) => ({
    word,
    meaning: word,
  }));
  const parts = annotate("جهان جانِ پاک جان، پاک فتنه انگیز", entries);
  assert.deepEqual(
    parts.flatMap((p) => (p.entry ? [p.entry.word] : [])),
    ["جان پاک", "جان", "فتنه‌انگیز"],
  );
});
test("the illustrated index includes every chapter and indexes every glossary entry and verse", () => {
  assert.deepEqual(
    Array.from(
      { length: 10 },
      (_, i) => stories.filter((s) => getGolestanChapter(s) === i).length,
    ),
    [1, 41, 48, 28, 14, 21, 9, 20, 108, 1],
  );
  for (const s of stories) {
    const text = searchText(s);
    for (const word of s.glossary)
      assert.ok(text.includes(normalizeLiteraryText(word.word)));
    for (const b of s.source.blocks)
      assert.ok(
        text.includes(
          normalizeLiteraryText(b.body || [b.first, b.second].join(" ")),
        ),
      );
  }
});
