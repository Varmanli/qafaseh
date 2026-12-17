import Image from "next/image";
import { getStoneBookCoverSrc } from "@/lib/classics/artwork/book-covers";
import { getWorkAuthorName, type ClassicalWork, type LiteraryCategorySlug } from "@/lib/classics/catalog";
import "@/app/classics/stone-covers.css";

interface ClassicalBookCoverProps {
  work: ClassicalWork;
  categoryContext?: LiteraryCategorySlug;
  dedicatedCoverSrc?: string | null;
  sizes?: string;
  priority?: boolean;
  className?: string;
  title?: string;
  authorName?: string;
}

export function ClassicalBookCover({ work, dedicatedCoverSrc, sizes = "(max-width: 640px) 40vw, 190px", priority = false, className = "", title = work.title, authorName = getWorkAuthorName(work) }: ClassicalBookCoverProps) {
  const imageSrc = dedicatedCoverSrc || getStoneBookCoverSrc(work.slug);
  return <div className={`stone-book-cover ${className}`}>
    <Image src={imageSrc} alt={`جلد ${title}، ${authorName}`} fill sizes={sizes} preload={priority} unoptimized={!!dedicatedCoverSrc} className="stone-book-cover-image" />
    {!dedicatedCoverSrc ? <>
      <div className="stone-book-cover-title">{title}</div>
      <div className={`stone-book-cover-author${authorName.length > 32 ? " stone-book-cover-credit" : ""}`}>{authorName}</div>
    </> : null}
  </div>;
}
