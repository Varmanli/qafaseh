"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, Languages, ScrollText, Sparkles, X } from "lucide-react";
import { OriginalReader } from "@/components/classics/OriginalReader";
import { VerseMeaning } from "@/components/classics/VerseMeaning";
import type { GolestanSampleStory } from "@/lib/classics/golestan/sample";

const tabs = [
  { key: "original", label: "متن اصلی", icon: BookOpen },
  { key: "narrative", label: "روایت روان", icon: ScrollText },
  { key: "summary", label: "خلاصه", icon: Sparkles },
  { key: "glossary", label: "واژگان و شرح", icon: Languages },
] as const;

function StoryIllustration({ story }: { story: GolestanSampleStory }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const panel = dialog.current;
    if (!panel) return;
    if (open && !panel.open) panel.showModal();
    if (!open && panel.open) panel.close();
  }, [open]);

  return (
    <figure className="golestan-sample-figure">
      <button
        className="golestan-sample-image-button"
        type="button"
        onClick={() => setOpen(true)}
        aria-label={"نمایش تمام‌صفحه: " + story.imageCaption}
      >
        <Image
          src={story.image}
          alt={story.imageAlt}
          width={1920}
          height={960}
          sizes="(max-width: 900px) 94vw, 1000px"
          loading="eager"
          unoptimized
        />
        <span>نمایش تمام‌صفحه</span>
      </button>
      <figcaption>{story.imageCaption}</figcaption>
      <dialog
        ref={dialog}
        className="golestan-sample-lightbox"
        aria-label={story.imageCaption}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (
            event.target === event.currentTarget &&
            event.currentTarget.matches(":modal")
          ) {
            event.currentTarget.close();
          }
        }}
      >
        <button
          type="button"
          className="golestan-sample-lightbox-close"
          aria-label="بستن تصویر"
          onClick={() => dialog.current?.close()}
        >
          <X size={22} aria-hidden="true" />
        </button>
        <div className="golestan-sample-lightbox-image">
          <Image src={story.image} alt={story.imageAlt} fill sizes="100vw" unoptimized />
        </div>
        <p>{story.imageCaption}</p>
      </dialog>
    </figure>
  );
}

export function GolestanSampleReader({ story }: { story: GolestanSampleStory }) {
  const [active, setActive] = useState<(typeof tabs)[number]["key"]>("original");
  const id = useId();
  const meanings = new Map(
    story.explanations.flatMap((entry) =>
      entry.sourceIds.map((sourceId) => [sourceId, entry.meaning] as const),
    ),
  );
  const arabicNotes = new Map(story.arabicNotes.map((entry) => [entry.sourceId, entry]));

  function moveTab(index: number, key: string) {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(key)) return;
    const next =
      key === "Home"
        ? 0
        : key === "End"
          ? tabs.length - 1
          : key === "ArrowLeft"
            ? (index + 1) % tabs.length
            : (index + tabs.length - 1) % tabs.length;
    setActive(tabs[next].key);
    document.getElementById(id + "-tab-" + next)?.focus({ preventScroll: true });
  }

  return (
    <section className="golestan-sample-reader" dir="rtl" aria-label={"مطالعهٔ " + story.title}>
      <div className="golestan-sample-tablist" role="tablist" aria-label="بخش‌های مطالعه">
        {tabs.map((tab, index) => (
          <button
            key={tab.key}
            id={id + "-tab-" + index}
            type="button"
            role="tab"
            aria-selected={active === tab.key}
            aria-controls={id + "-panel-" + index}
            tabIndex={active === tab.key ? 0 : -1}
            onClick={() => setActive(tab.key)}
            onKeyDown={(event) => moveTab(index, event.key)}
          >
            <tab.icon size={17} aria-hidden="true" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {tabs.map((tab, index) =>
        active === tab.key ? (
          <div
            key={tab.key}
            id={id + "-panel-" + index}
            role="tabpanel"
            aria-labelledby={id + "-tab-" + index}
            tabIndex={0}
            className="golestan-sample-panel"
          >
            {tab.key === "original" ? (
              <>
                <StoryIllustration story={story} />
                <OriginalReader>
                  {story.source.blocks.map((block, blockIndex) => {
                    const arabic = arabicNotes.get(block.sourceId);
                    return (
                      <div
                        key={block.sourceId}
                        id={"golestan-" + block.sourceId}
                        className={"original-block " + block.kind}
                      >
                        <a
                          className="verse-number"
                          href={"#golestan-" + block.sourceId}
                          aria-label={"پیوند بند " + (blockIndex + 1)}
                        >
                          {(blockIndex + 1).toLocaleString("fa-IR")}
                        </a>
                        {block.kind === "couplet" ? (
                          <VerseMeaning
                            first={block.first ?? null}
                            second={block.second ?? null}
                            meaning={meanings.get(block.sourceId)}
                          />
                        ) : (
                          <p>{block.body}</p>
                        )}
                        {arabic ? (
                          <aside className="golestan-sample-arabic-note">
                            <strong>معنی عبارت عربی</strong>
                            <p>{arabic.meaning}</p>
                          </aside>
                        ) : null}
                      </div>
                    );
                  })}
                </OriginalReader>
                <p className="golestan-sample-source-note">
                  متن این بخش از رونویسی گنجور گرفته شده و برای این نمونه با منبع ثابت‌شده نگهداری می‌شود.
                </p>
              </>
            ) : null}

            {tab.key === "narrative" ? (
              <>
                <StoryIllustration story={story} />
                <article className="golestan-sample-copy">
                  <header>
                    <span>بازنویسی کامل حکایت</span>
                    <h2>{story.title}</h2>
                  </header>
                  {story.narrative.map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex}>{paragraph}</p>
                  ))}
                </article>
              </>
            ) : null}

            {tab.key === "summary" ? (
              <>
                <StoryIllustration story={story} />
                <article className="golestan-sample-summary">
                  <span>در چند جمله</span>
                  <h2>{story.title}</h2>
                  <p>{story.summary}</p>
                </article>
              </>
            ) : null}

            {tab.key === "glossary" ? (
              <article className="golestan-sample-glossary">
                <header>
                  <span>برای خواندن آسان‌تر</span>
                  <h2>واژگان و شرح متن</h2>
                </header>
                <dl>
                  {story.glossary.map((entry) => (
                    <div key={entry.word}>
                      <dt>{entry.word}</dt>
                      <dd>{entry.meaning}</dd>
                    </div>
                  ))}
                </dl>
                <section>
                  <h3>مفهوم شعرها</h3>
                  <ul>
                    {story.explanations.map((entry, noteIndex) => (
                      <li key={noteIndex}>{entry.meaning}</li>
                    ))}
                  </ul>
                </section>
                {story.arabicNotes.length ? (
                  <section>
                    <h3>عبارت‌های عربی</h3>
                    {story.arabicNotes.map((entry) => (
                      <div className="golestan-sample-arabic-entry" key={entry.sourceId}>
                        <p lang="ar" dir="rtl">{entry.phrase}</p>
                        <span>{entry.meaning}</span>
                      </div>
                    ))}
                  </section>
                ) : null}
              </article>
            ) : null}
          </div>
        ) : null,
      )}
    </section>
  );
}
