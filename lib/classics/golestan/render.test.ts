import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GolestanText, type Mode } from "@/components/classics/GolestanText";
import { GOLESTAN_READING_ORDER as stories } from "./sample";

test("all four reading views render the complete editorial material for every section", () => {
  for (const story of stories) {
    function view(mode: Mode) {
      return renderToStaticMarkup(
        createElement(GolestanText, {
          story,
          mode,
          hints: true,
          commentary: true,
          numbers: true,
        }),
      );
    }
    const original = view("original");
    const glossary = view("glossary");
    const narrative = view("narrative");
    const includes = (html: string, text: string) => {
      const encoded = renderToStaticMarkup(
        createElement("span", null, text),
      ).slice(6, -7);
      assert.ok(html.includes(encoded), story.slug + " " + text.slice(0, 40));
    };
    includes(view("summary"), story.summary);
    for (const text of story.narrative) includes(narrative, text);
    for (const entry of story.glossary) {
      includes(glossary, entry.word);
      includes(glossary, entry.meaning);
    }
    for (const entry of story.explanations) {
      includes(original, entry.meaning);
      includes(glossary, entry.meaning);
    }
    for (const entry of story.arabicNotes) {
      for (const html of [original, glossary]) {
        includes(html, entry.phrase);
        includes(html, entry.meaning);
      }
    }
  }
});
