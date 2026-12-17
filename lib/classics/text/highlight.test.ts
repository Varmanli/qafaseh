import test from "node:test";
import assert from "node:assert/strict";
import { literaryMatch } from "./highlight";
test("search highlight preserves original spelling and diacritics", () => {
  const text = "به نام خداوندِ جان و خِرَد";
  const result = literaryMatch(text, "خرد");
  assert.equal(result.match, "خِرَد");
  assert.equal(result.before + result.match + result.after, text);
  assert.equal(literaryMatch("كتاب يار", "کتاب یار").match, "كتاب يار");
  assert.equal(literaryMatch("می‌رود", "می رود").match, "می‌رود");
  assert.equal(literaryMatch(text, "نیست").match, "");
});
