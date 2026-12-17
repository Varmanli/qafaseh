import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import { getWorkBySlug, toPersianDigits } from "@/lib/classics/catalog";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { readStories } from "@/lib/classics/ferdowsi/story-store";
import { publicEdition } from "@/lib/classics/text/store";

export const metadata: Metadata = {
  title: "دوره‌ها و پادشاهان شاهنامه | شاهنامه‌سرا",
  description:
    "ساختار دوره‌های اساطیری، پهلوانی و تاریخی شاهنامهٔ فردوسی؛ از پیشدادیان و کیانیان تا اشکانیان و ساسانیان.",
  alternates: { canonical: "/classics/works/shahnameh/dynasties" },
};

export const dynamic = "force-dynamic";

const PERIODS = [
  {
    num: "۰۱",
    title: "دورهٔ اساطیری و پیشدادیان",
    description:
      "روایت اسطوره‌ای آغاز آیین شهریاری؛ از کیومرث، هوشنگ، طهمورث و جمشید تا قیام کاوه و پادشاهی فریدون.",
    eraFilter: "پیشدادیان",
  },
  {
    num: "۰۲",
    title: "دورهٔ پهلوانی و کیانیان",
    description:
      "عصر پهلوانان بزرگ؛ از زال و رستم تا کیقباد، کیکاووس، سیاوش، کیخسرو، لهراسب، گشتاسب و اسفندیار.",
    eraFilter: "کیانیان",
  },
  {
    num: "۰۳",
    title: "دورهٔ تاریخی؛ اشکانیان و ساسانیان",
    description:
      "از روزگار داراب و اسکندر و اشکانیان تا اردشیر بابکان، بهرام گور، انوشیروان، خسرو پرویز و یزدگرد سوم.",
    eraFilter: "اساطیری",
  },
] as const;

export default async function ShahnamehDynastiesPage() {
  const work = getWorkBySlug("shahnameh");
  if (!work) notFound();

  const [characters, stories, textEdition] = await Promise.all([
    readCharacters().catch(() => []),
    readStories().catch(() => []),
    publicEdition("shahnameh"),
  ]);

  const dynastyCounts = new Map<string, number>();
  for (const character of characters) {
    const dynasty = character.dynasty?.trim();
    if (dynasty) {
      dynastyCounts.set(dynasty, (dynastyCounts.get(dynasty) ?? 0) + 1);
    }
  }
  const recordedDynasties = Array.from(dynastyCounts.entries()).sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fa"),
  );

  return (
    <LiteraryWorkShell
      work={work}
      activeTab="dynasties"
      hasAuthorizedOriginalText={Boolean(textEdition)}
      breadcrumbsTail={[{ label: "دوره‌ها و پادشاهان" }]}
    >
      <div className="work-hub-page">
        <header className="search-editorial-header">
          <h1 className="search-editorial-title">دوره‌ها و پادشاهان شاهنامه</h1>
          <p className="search-editorial-subtitle">
            ترتیب روایی دوره‌های اساطیری، پهلوانی و تاریخی در شاهنامهٔ فردوسی —
            بر پایهٔ ساختار حماسه، نه گاه‌شماری تاریخیِ محض.
          </p>
        </header>

        {/* Chronological editorial list */}
        <section
          className="work-hub-section"
          style={{ marginTop: 12 }}
          aria-labelledby="periods-heading"
        >
          <div className="home-section-heading">
            <h2 id="periods-heading">ادوار سه‌گانهٔ شاهنامه</h2>
            <Link href={SHAHNAMEH_ROUTES.stories}>
              <span>همه داستان‌ها ({toPersianDigits(stories.length)})</span>
              <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          </div>

          <ol className="editorial-period-list">
            {PERIODS.map((period) => (
              <li key={period.num} className="editorial-period-item">
                <span className="editorial-period-num" aria-hidden="true">
                  {period.num}
                </span>
                <h3 className="editorial-period-title">{period.title}</h3>
                <p className="editorial-period-desc">{period.description}</p>
                <div className="editorial-period-links">
                  <Link
                    href={`${SHAHNAMEH_ROUTES.characters}?era=${encodeURIComponent(period.eraFilter)}`}
                  >
                    <span>شخصیت‌ها</span>
                    <ArrowLeft size={14} aria-hidden="true" />
                  </Link>
                  <Link
                    href={`${SHAHNAMEH_ROUTES.stories}?era=${encodeURIComponent(period.eraFilter)}`}
                  >
                    <span>داستان‌ها</span>
                    <ArrowLeft size={14} aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Recorded dynasties structured list */}
        {recordedDynasties.length > 0 ? (
          <section
            className="work-hub-section"
            aria-labelledby="recorded-dynasties-heading"
          >
            <div className="home-section-heading">
              <h2 id="recorded-dynasties-heading">دودمان‌ها و خاندان‌ها</h2>
              <Link href={SHAHNAMEH_ROUTES.lineage}>
                <span>شجره‌نامه</span>
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>

            <ul className="editorial-structured-list">
              {recordedDynasties.map(([dynasty, count]) => (
                <li key={dynasty} className="editorial-structured-row">
                  <div>
                    <h3>{dynasty}</h3>
                  </div>
                  <Link
                    href={`${SHAHNAMEH_ROUTES.characters}?dynasty=${encodeURIComponent(dynasty)}`}
                    className="editorial-structured-meta"
                  >
                    <span>{toPersianDigits(count)} شخصیت</span>
                    <ArrowLeft size={14} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {/* Verified catalog sections */}
        {work.sections && work.sections.length > 0 ? (
          <section
            className="work-hub-section"
            aria-labelledby="shahnameh-structure-heading"
          >
            <div className="home-section-heading">
              <h2 id="shahnameh-structure-heading">بخش‌های کلان شاهنامه</h2>
              <Link href={SHAHNAMEH_ROUTES.sources}>
                <span>نسخه‌ها و منابع</span>
                <ArrowLeft size={16} aria-hidden="true" />
              </Link>
            </div>

            <ul className="editorial-structured-list">
              {work.sections.map((section, idx) => (
                <li key={section.id} className="editorial-structured-row">
                  <div>
                    <h3>
                      {toPersianDigits(idx + 1)}. {section.title}
                    </h3>
                    {section.subtitle ? <p>{section.subtitle}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </LiteraryWorkShell>
  );
}
