"use client";

import Image from "next/image";
import parse from "html-react-parser";
import { Children, useState } from "react";
import { Flower, Maximize2, X } from "lucide-react";
import { VerseMeaningTabs } from "@/components/classics/VerseMeaning";
import type { ReaderChunk } from "@/lib/classics/text/reading-mode";
import type { TextBlock, VerseMeaningDetail } from "@/lib/classics/text/store";

function Annotation({ meaning, poetry }: { meaning: VerseMeaningDetail; poetry: boolean }) {
  const [active, setActive] = useState(0);
  return <div className="focus-reader-annotation">
    <VerseMeaningTabs
      active={active}
      setActive={setActive}
      meaningLabel={poetry ? "شرح بیت" : "شرح متن"}
      meaning={meaning.body}
      glossary={meaning.glossary}
      notes={meaning.notes}
      isDraft={meaning.isDraft}
      needsHumanReview={meaning.needsHumanReview}
      reviewNote={meaning.reviewNote}
    />
  </div>;
}

function OriginalBlock({ block, meaning, link, showOrnament }: { block: TextBlock; meaning?: VerseMeaningDetail; link: (id: string) => string; showOrnament: boolean }) {
  const id = `verse-${block.id}`;
  const poetry = block.block_kind === "couplet" || block.block_kind === "hemistich";
  const number = block.verse_number ?? block.sort_order + 1;
  const text = block.block_kind === "couplet"
    ? <span className="focus-reader-couplet"><span>{block.hemistich_first}</span>{showOrnament && <Flower className="focus-reader-verse-ornament" size={17} aria-hidden="true" />}<span>{block.hemistich_second}</span></span>
    : block.body;
  const annotated = meaning && (meaning.body || meaning.glossary.length || meaning.notes);

  return <div data-reader-block={id} className={poetry ? "focus-reader-verse" : "focus-reader-paragraph"}>
    {poetry && <a className="focus-reader-number" href={link(id)} aria-label={`پیوند بیت ${number.toLocaleString("fa-IR")}`}>{number.toLocaleString("fa-IR")}</a>}
    {poetry && block.block_kind === "couplet" && annotated
      ? <details><summary>{text}<span className="sr-only"> — شرح بیت</span></summary><Annotation meaning={meaning} poetry={poetry} /></details>
      : block.hemistich_position === "Comment"
        ? <aside><small>یادداشت منبع</small><p>{text}</p></aside>
        : poetry ? text : <p>{text}</p>}
    {annotated && !(poetry && block.block_kind === "couplet") && (
      <details><summary>شرح و واژگان</summary><Annotation meaning={meaning} poetry={poetry} /></details>
    )}
  </div>;
}

export function OriginalText({ blocks, meanings, link, showOrnament = false }: Pick<ReaderChunk, "blocks" | "meanings"> & { link: (id: string) => string; showOrnament?: boolean }) {
  const annotations = new Map(meanings.map(meaning => [meaning.text_block_id, meaning]));
  const content = blocks.map(block => <OriginalBlock key={block.id} block={block} meaning={annotations.get(block.id)} link={link} showOrnament={showOrnament} />);
  return showOrnament ? <div className="focus-reader-original-text has-ornaments">{content}</div> : content;
}

function ReadingImage({ src, alt, id, title, caption }: { src: string; alt: string; id: string; title: string; caption?: string }) {
  const [open, setOpen] = useState(false);
  return <figure data-reader-block={id} className="focus-reader-figure">
    <div className="focus-reader-image-frame">
      <Image src={src} alt={caption || title || alt} width={900} height={600} unoptimized />
      {caption && <figcaption className="focus-reader-image-caption">{caption}</figcaption>}
      <button type="button" className="focus-reader-image-fullscreen" aria-label={`${title || alt} را تمام‌صفحه باز کن`} onClick={() => setOpen(true)}><Maximize2 size={15} /></button>
    </div>
    {title && <p className="focus-reader-image-title">{title}</p>}
    {open && <div className="focus-reader-lightbox" role="dialog" aria-modal="true" aria-label={title} onClick={() => setOpen(false)} onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}>
      <button type="button" aria-label="بستن تصویر" onClick={() => setOpen(false)}><X size={24} /></button>
      <Image src={src} alt={caption || title || alt} width={1800} height={1200} unoptimized onClick={event => event.stopPropagation()} />
      {caption && <p>{caption}</p>}
    </div>}
  </figure>;
}

export function ReaderProse({ passages, images, title, mode }: Pick<ReaderChunk, "passages" | "images"> & { title: string; mode: "original" | "narrative" | "summary" }) {
  return <div className="focus-reader-prose">
    {passages.map(({ id, html, image }) => <div key={id}>
      {id === "work-summary" && <h3>خلاصهٔ اثر</h3>}
      {Children.toArray(parse(html)).filter(node => typeof node !== "string" || node.trim()).map((node, index) =>
        <div key={index} data-reader-block={`${id}-${index + 1}`}>{node}</div>,
      )}
      {image && <ReadingImage src={image} alt={title} title="" id={`${id}-image`} />}
    </div>)}
    {images.map((image, index) => <ReadingImage key={image.src} src={image.src} alt={title} title={image.title || ""} caption={image.caption} id={`image-${index + 1}`} />)}
  </div>;
}
