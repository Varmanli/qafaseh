"use client";

import { memo, useState } from "react";
import { ChevronDown, Flower } from "lucide-react";
import { annotate, fa, type Entry } from "@/lib/classics/golestan/reading";
import type { GolestanSampleStory } from "@/lib/classics/golestan/sample";
import { Panel } from "./IllustratedShared";

export const modes = {
  original: "متن اصلی",
  narrative: "بازنویسی",
  summary: "خلاصه",
  glossary: "واژگان و شرح",
};
export type Mode = keyof typeof modes;

export const GolestanText = memo(function GolestanText({
  story,
  mode,
  hints,
  commentary,
  numbers,
}: {
  story: GolestanSampleStory;
  mode: Mode;
  hints: boolean;
  commentary: boolean;
  numbers: boolean;
}) {
  const [word, setWord] = useState<{
    entry: Entry;
    top: number;
    left: number;
  }>();
  const { blocks } = story.source;
  const meanings = new Map(
    story.explanations.flatMap((e) =>
      e.sourceIds.map((id) => [id, e.meaning] as const),
    ),
  );
  function marked(text = "") {
    if (!hints) return text;
    return annotate(text, story.glossary).map(({ text, entry }, i) =>
      entry ? (
        <button
          key={i}
          className="gl-word"
          aria-haspopup="dialog"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            const rect = event.currentTarget.getBoundingClientRect();
            setWord({
              entry,
              top: Math.max(14, Math.min(innerHeight - 220, rect.bottom + 8)),
              left: Math.max(
                12,
                Math.min(innerWidth - 372, rect.left + rect.width / 2 - 180),
              ),
            });
          }}
        >
          {text}
        </button>
      ) : (
        text
      ),
    );
  }
  return (
    <div className="gl-text" key={mode} data-mode={mode}>
      {mode === "original" &&
        blocks.map((block, i) => {
          const meaning = meanings.get(block.sourceId);
          const notes = story.arabicNotes.filter(
            (note) => note.sourceId === block.sourceId,
          );
          const id = "golestan-" + block.sourceId;
          return (
            <div
              key={id}
              id={id}
              data-anchor={id}
              className={"gl-block gl-" + block.kind}
            >
              {numbers && (
                <a
                  className="gl-number"
                  aria-label={"پیوند بند " + fa(i + 1)}
                  href={"#" + id}
                >
                  {fa(i + 1)}
                </a>
              )}
              {block.kind === "couplet" ? (
                <details className="gl-verse-reading">
                  <summary className="gl-pair" aria-label="نمایش یا بستن شرح بیت">
                    <span>{marked(block.first)}</span>
                    <Flower size={17} aria-hidden="true" />
                    <span>{marked(block.second)}</span>
                  </summary>
                  {commentary && meaning && <p>{meaning}</p>}
                </details>
              ) : (
                <p>{marked(block.body ?? block.first)}</p>
              )}
              {commentary && meaning && block.kind !== "couplet" && (
                <details className="gl-meaning">
                  <summary>
                    شرح بند{" "}
                    <ChevronDown size={14} />
                  </summary>
                  <p>{meaning}</p>
                </details>
              )}
              {commentary &&
                notes.map((note, index) => (
                  <details key={index} className="gl-meaning">
                    <summary>
                      معنی عبارت عربی {notes.length > 1 ? fa(index + 1) : null}
                      <ChevronDown size={14} />
                    </summary>
                    <p>
                      <b lang="ar">{note.phrase}</b>
                      {note.meaning}
                    </p>
                  </details>
                ))}
            </div>
          );
        })}
      {mode === "narrative" &&
        story.narrative.map((p, i) => (
          <p data-anchor={"n" + i} key={i}>
            {p}
          </p>
        ))}
      {mode === "summary" && (
        <blockquote data-anchor="summary">{story.summary}</blockquote>
      )}
      {mode === "glossary" && (
        <>
          {story.glossary.map((e, i) => (
            <details data-anchor={"w" + i} key={i}>
              <summary>
                {e.word}
                <ChevronDown size={17} />
              </summary>
              <p>{e.meaning}</p>
            </details>
          ))}
          {commentary &&
            story.explanations.map((e, i) => (
              <details data-anchor={"v" + i} key={"v" + i}>
                <summary>
                  {blocks
                    .filter((b) => e.sourceIds.includes(b.sourceId))
                    .map((b) => (
                      <span key={b.sourceId}>
                        {b.first || b.body} {b.second}
                      </span>
                    ))}
                  <ChevronDown size={17} />
                </summary>
                <p>{e.meaning}</p>
              </details>
            ))}
          {commentary &&
            story.arabicNotes.map((e, i) => (
              <details data-anchor={"a" + i} key={"a" + i}>
                <summary lang="ar">
                  {e.phrase}
                  <ChevronDown size={17} />
                </summary>
                <p>{e.meaning}</p>
              </details>
            ))}
        </>
      )}
      {word && (
        <Panel
          title={word.entry.word}
          kind="definition"
          close={() => setWord(undefined)}
          position={{ top: word.top, left: word.left }}
        >
          <h2>{word.entry.word}</h2>
          <p>{word.entry.meaning}</p>
        </Panel>
      )}
    </div>
  );
});
