import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { Rosette } from "../IllustratedShared";

export function ShahnamehEditorialHero({
  firstSectionHref,
  sectionCount,
}: {
  firstSectionHref: string;
  sectionCount: number;
}) {
  const sectionLabel = sectionCount
    ? `${sectionCount.toLocaleString("fa-IR")} بخش`
    : "فهرست کامل";

  return (
    <section className="shah-editorial-hero" aria-labelledby="shah-editorial-title">
      <div className="shah-editorial-art" aria-hidden="true">
        <Image
          src="/classics/artwork/sculpture/hero-ferdowsi.webp"
          alt=""
          fill
          sizes="(max-width: 850px) 82vw, 71vw"
          loading="lazy"
          fetchPriority="high"
        />
      </div>
      <div className="shah-editorial-copy">
        <div className="shah-editorial-flourish" aria-hidden="true">
          <span>✦</span>
          <Rosette />
        </div>
        <p className="shah-editorial-eyebrow">حماسه و اسطوره · حکیم توس</p>
        <h1 id="shah-editorial-title">شاهنامهٔ فردوسی</h1>
        <p className="shah-editorial-description">
          داستان پادشاهان و پهلوانان ایران، در سه روزگار اساطیری، پهلوانی و تاریخی.
        </p>
        <blockquote className="shah-editorial-verse">
          <span>به نام خداوند جان و خرد</span>
          <span>کزین برتر اندیشه برنگذرد</span>
        </blockquote>
        <div className="shah-editorial-actions">
          <Link className="shah-editorial-primary" href={firstSectionHref}>
            <BookOpen size={19} aria-hidden="true" />
            <span>آغاز مطالعه</span>
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
          <a className="shah-editorial-secondary" href="#shahnameh-reading-start">
            فهرست {sectionLabel}
          </a>
        </div>
      </div>
    </section>
  );
}
