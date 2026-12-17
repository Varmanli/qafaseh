import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Compass,
  GitBranch,
  Library,
  Search,
  Users,
} from "lucide-react";
import { AvailabilityStatus } from "@/components/classics/AvailabilityStatus";
import { Breadcrumbs } from "@/components/classics/Breadcrumbs";
import { ClassicalBookCover } from "@/components/classics/ClassicalBookCover";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { EditorialSection } from "@/components/classics/EditorialSection";
import { EmptyState } from "@/components/classics/EmptyState";
import { ShahnamehWorkHub } from "@/components/classics/ShahnamehWorkHub";
import { EditorialBookCover, EditorialAuthorCard } from "@/components/classics/EditorialPrimitives";
import "@/app/classics/directory.css";
import "./profile.css";
import { WorkNavigation } from "@/components/classics/WorkNavigation";
import { WorkTableOfContents } from "@/components/classics/WorkTableOfContents";
import {
  getAuthorById,
  getCategoriesForWork,
  getPrimaryCategoryForWork,
  getReferencesByIds,
  getVisibleClassicalWorks,
  getWorkAuthorName,
  getWorkBySlug,
  getWorkNavigationTabs,
  getWorksByCategory,
  TEXT_FORM_LABELS,
  toPersianDigits,
} from "@/lib/classics/catalog";
import { getShahnamehLiveSummary } from "@/lib/classics/ferdowsi/live-summary";
import { publicEdition } from "@/lib/classics/text/store";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return getVisibleClassicalWorks().map((work) => ({ slug: work.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const work = getWorkBySlug(slug);
  if (!work) {
    return { title: "اثر یافت نشد | قفسه کهن" };
  }

  const authorName = getWorkAuthorName(work);
  const title =
    work.slug === "shahnameh"
      ? "شاهنامه‌سرا — شاهنامهٔ فردوسی | قفسه کهن"
      : `${work.title} — ${authorName} | قفسه کهن`;
  return {
    title,
    description: work.shortDescription,
    alternates: { canonical: `/classics/works/${work.slug}` },
    openGraph: {
      title,
      description: work.shortDescription,
      url: `/classics/works/${work.slug}`,
      locale: "fa_IR",
      type: "book",
    },
  };
}

export default async function ClassicalWorkDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ profile?: string }>;
}) {
  const { slug } = await params;
  const work = getWorkBySlug(slug);
  if (!work) {
    notFound();
  }

  let golestanReaderAvailable = false;
  if (slug === "golestan") {
    const { isGolestanReaderAvailable } = await import("@/lib/classics/golestan/local-editorial");
    golestanReaderAvailable = await isGolestanReaderAvailable();
  }
  if (golestanReaderAvailable && (await searchParams).profile !== "1") {
    const { GolestanHome } = await import("@/components/classics/GolestanHome");
    return <GolestanHome />;
  }

  const author = getAuthorById(work.authorId);
  const authorName = getWorkAuthorName(work);
  const categories = getCategoriesForWork(work.id);
  const primaryCategory = getPrimaryCategoryForWork(work.id);
  const primarySlug = primaryCategory?.slug ?? "epic-mythology";
  const tabs = getWorkNavigationTabs(work);
  const references = getReferencesByIds(work.referenceIds);

  const isShahnameh = work.slug === "shahnameh";
  const textEdition = await publicEdition(work.slug);
  const shahnamehLive = isShahnameh ? await getShahnamehLiveSummary() : null;

  if (isShahnameh && shahnamehLive) {
    return (
      <ShahnamehWorkHub
        work={work}
        textEdition={textEdition}
        liveSummary={shahnamehLive}
      />
    );
  }

  const relatedWorks = primaryCategory
    ? getWorksByCategory(primaryCategory.slug)
        .filter((item) => item.id !== work.id)
        .slice(0, 4)
    : [];

  return (
    <ClassicalShell activeCategorySlug={primarySlug} directory>
      <div className="book-profile-page">
      <Breadcrumbs items={[
        { label: "قفسه کهن", href: "/classics" },
        { label: "آثار", href: "/classics/works" },
        { label: work.title },
      ]} />
      <section className="book-profile-hero">
        <div className="book-profile-copy">
          <p className="home-eyebrow">از گنجینهٔ ادبیات پارسی</p>
          <h1>{work.title}</h1>
          {work.subtitle ? <p className="book-profile-subtitle">{work.subtitle}</p> : null}
          <div className="book-profile-byline">
            <span className="book-profile-byline-label">اثری از</span>
            {author ? <Link href={`/classics/authors/${author.slug}`} title={author.fullName}>{author.name}<ArrowLeft size={14} aria-hidden="true" /></Link> : <span>{authorName}</span>}
          </div>
          <p className="book-profile-description">{work.shortDescription}</p>
          <div className="book-profile-facts" aria-label="مشخصات کوتاه اثر">
            <span><BookOpen size={15} aria-hidden="true" />{TEXT_FORM_LABELS[work.textForm]}</span>
            <span>{work.era}</span>
          </div>
          <div className="book-profile-categories">
            {categories.map(cat => <Link key={cat.slug} href={`/classics/categories/${cat.slug}`}>{cat.title}</Link>)}
          </div>
          <div className="book-profile-actions">
            {golestanReaderAvailable ? <Link className="home-button home-secondary" href="/classics/works/golestan">مطالعهٔ گلستان</Link> : null}
            {textEdition ? <Link className="home-button home-primary" href={`/classics/works/${slug}/read`}><BookOpen size={18} />مطالعهٔ متن اصلی<ArrowLeft size={17} /></Link>
              : <a className="home-button home-primary" href="#work-overview">آشنایی با اثر<ArrowLeft size={17} /></a>}
            {tabs.includes("toc") ? <a className="home-button home-secondary" href="#work-toc">فهرست بخش‌ها</a> : author ? <Link className="home-button home-secondary" href={`/classics/authors/${author.slug}`}>دربارهٔ پدیدآور</Link> : null}
          </div>
        </div>
        <div className="book-profile-art">
          <span className="book-profile-art-panel" aria-hidden="true" />
          <div className="book-profile-cover"><ClassicalBookCover work={work} priority sizes="(max-width: 700px) 210px, 270px" /></div>
        </div>
      </section>
      {/* Configurable Work Section Navigation (only relevant tabs) */}
      <WorkNavigation tabs={tabs.filter(tab => tab !== "original-text" || !textEdition)} className="book-profile-navigation" />

      <EditorialSection className="book-profile-reading" id="original-text" title="متن اصلی اثر" eyebrow="کتابخانهٔ متن">
        {textEdition ? <div className="space-y-5">
          <p>{toPersianDigits(textEdition.section_count)} بخش · {toPersianDigits(textEdition.couplet_count)} بیت کامل · {toPersianDigits(textEdition.hemistich_count)} مصراع</p>
          <nav className="flex flex-wrap gap-5">
            <Link href={`/classics/works/${slug}/read`}>مطالعه متن اصلی</Link>
            <Link href={`/classics/works/${slug}/read`}>فهرست مطالب</Link>
            <Link href={`/classics/works/${slug}/text-search`}>جست‌وجو در {work.title}</Link>
            <Link href={`/classics/works/${slug}/read#edition-source`}>نسخه و منبع متن</Link>
          </nav>
        </div> : <p>متن اصلی پس از بررسی نسخه و حقوق انتشار در دسترس قرار می‌گیرد.</p>}
      </EditorialSection>

      {/* Overview & Verified Work Information */}
      <EditorialSection
        id="work-overview"
        eyebrow="شناخت اثر"
        title={`معرفی ${work.title}`}
        borderTop={false}
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12">
          {/* Literary Introduction */}
          <div className="space-y-5 text-sm leading-9 text-[var(--kohan-ink-secondary)] sm:text-base">
            {work.introductionParagraphs &&
            work.introductionParagraphs.length > 0 ? (
              work.introductionParagraphs.map((para, index) => (
                <p key={index}>{para}</p>
              ))
            ) : (
              <>
                <p>{work.shortDescription}</p>
                <p className="border-r-2 border-[var(--kohan-border-ornament)] pr-4 text-xs leading-7 text-[var(--kohan-ink-muted)] sm:text-sm">
                  معرفی تفصیلی، ساختار بخش‌ها و متن ویراستهٔ این اثر در فازهای
                  آیندهٔ قفسه کهن تکمیل و منتشر خواهد شد.
                </p>
              </>
            )}
          </div>

          {/* Structured Verified Metadata Table */}
          <aside className="border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-6">
            <h3 className="border-b border-[var(--kohan-border)] pb-3 text-sm font-extrabold text-[var(--kohan-ink)]">
              شناسنامهٔ اثر
            </h3>
            <dl className="mt-4 space-y-3.5 text-xs sm:text-sm">
              <div className="flex justify-between gap-4 border-b border-[var(--kohan-border)] pb-3">
                <dt className="text-[var(--kohan-ink-muted)]">پدیدآور</dt>
                <dd className="text-left font-bold text-[var(--kohan-ink)]">
                  {author ? (
                    <Link
                      href={`/classics/authors/${author.slug}`}
                      className="hover:text-[var(--kohan-gold)] hover:underline"
                    >
                      {author.name}
                    </Link>
                  ) : (
                    authorName
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[var(--kohan-border)] pb-3">
                <dt className="text-[var(--kohan-ink-muted)]">قالب ادبی</dt>
                <dd className="text-left font-semibold text-[var(--kohan-ink)]">
                  {TEXT_FORM_LABELS[work.textForm]}
                </dd>
              </div>
              {work.literaryGenreLabel ? (
                <div className="flex justify-between gap-4 border-b border-[var(--kohan-border)] pb-3">
                  <dt className="shrink-0 text-[var(--kohan-ink-muted)]">
                    گونهٔ ادبی
                  </dt>
                  <dd className="text-left font-semibold text-[var(--kohan-ink)]">
                    {work.literaryGenreLabel}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 border-b border-[var(--kohan-border)] pb-3">
                <dt className="text-[var(--kohan-ink-muted)]">دورهٔ تاریخی</dt>
                <dd className="text-left font-semibold text-[var(--kohan-ink)]">
                  {work.era}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-[var(--kohan-border)] pb-3">
                <dt className="text-[var(--kohan-ink-muted)]">زبان متن</dt>
                <dd className="text-left font-semibold text-[var(--kohan-ink)]">
                  {work.language ?? "فارسی"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--kohan-ink-muted)]">وضعیت انتشار</dt>
                <dd>
                  <AvailabilityStatus status={work.status} compact />
                </dd>
              </div>
            </dl>
          </aside>
        </div>
      </EditorialSection>

      {/* Shahnameh Live Encyclopedia Integration (no data duplication!) */}
      {isShahnameh ? (
        <>
          <EditorialSection
            id="work-stories"
            eyebrow="بخش فعال در شاهنامه‌سرا"
            title="داستان‌ها، روایت‌ها و تبارنامهٔ شاهنامه"
            description="بخش‌های فعال شاهنامه‌سرا به‌طور مستقیم به این صفحه متصل‌اند تا مسیر مطالعهٔ روایت‌ها، ناموران و تبارنامه‌ها یکپارچه باشد."
            actionLabel="همهٔ روایت‌های شاهنامه"
            actionHref="/classics/ferdowsi/stories"
            mutedSurface
          >
            {/* Unified Shahnameh Module Gateway Cards */}
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/classics/ferdowsi/stories"
                className="group border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-5 transition-colors hover:border-[var(--kohan-cat-accent)]"
              >
                <BookOpen
                  aria-hidden="true"
                  className="size-5 text-[var(--kohan-cat-accent)]"
                />
                <p className="mt-3 text-base font-extrabold text-[var(--kohan-ink)] group-hover:text-[var(--kohan-cat-accent)]">
                  روایت‌های شاهنامه
                </p>
                <p className="mt-1 text-xs text-[var(--kohan-ink-muted)]">
                  {shahnamehLive?.isConnected && shahnamehLive.storyCount > 0
                    ? `${toPersianDigits(shahnamehLive.storyCount)} روایت منتشرشده`
                    : "آرشیو روایت‌های بخش‌بندی‌شده"}
                </p>
              </Link>

              <Link
                href="/classics/ferdowsi/characters"
                className="group border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-5 transition-colors hover:border-[var(--kohan-cat-accent)]"
              >
                <Users
                  aria-hidden="true"
                  className="size-5 text-[var(--kohan-cat-accent)]"
                />
                <p className="mt-3 text-base font-extrabold text-[var(--kohan-ink)] group-hover:text-[var(--kohan-cat-accent)]">
                  ناموران و شخصیت‌ها
                </p>
                <p className="mt-1 text-xs text-[var(--kohan-ink-muted)]">
                  {shahnamehLive?.isConnected &&
                  shahnamehLive.characterCount > 0
                    ? `${toPersianDigits(shahnamehLive.characterCount)} پروندهٔ شخصیت`
                    : "پروندهٔ پهلوانان و شهریاران"}
                </p>
              </Link>

              <Link
                href="/classics/ferdowsi/lineage"
                className="group border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-5 transition-colors hover:border-[var(--kohan-cat-accent)]"
              >
                <GitBranch
                  aria-hidden="true"
                  className="size-5 text-[var(--kohan-cat-accent)]"
                />
                <p className="mt-3 text-base font-extrabold text-[var(--kohan-ink)] group-hover:text-[var(--kohan-cat-accent)]">
                  تبارنامه‌ها و خاندان‌ها
                </p>
                <p className="mt-1 text-xs text-[var(--kohan-ink-muted)]">
                  {shahnamehLive?.isConnected && shahnamehLive.lineageCount > 0
                    ? `${toPersianDigits(shahnamehLive.lineageCount)} تبارنامهٔ ثبت‌شده`
                    : "پیوندهای خاندانی در شاهنامه"}
                </p>
              </Link>

              <Link
                href="/classics/ferdowsi/search"
                className="group border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-5 transition-colors hover:border-[var(--kohan-cat-accent)]"
              >
                <Search
                  aria-hidden="true"
                  className="size-5 text-[var(--kohan-cat-accent)]"
                />
                <p className="mt-3 text-base font-extrabold text-[var(--kohan-ink)] group-hover:text-[var(--kohan-cat-accent)]">
                  جست‌وجو در شاهنامه‌سرا
                </p>
                <p className="mt-1 text-xs text-[var(--kohan-ink-muted)]">
                  جست‌وجوی مستقیم در روایت‌ها و ناموران
                </p>
              </Link>
            </div>

            {/* Live Stories from existing DB when connected */}
            {shahnamehLive?.featuredStories.length ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {shahnamehLive.featuredStories.map((story) => (
                  <Link
                    key={story.id}
                    href={`/classics/ferdowsi/stories/${encodeURIComponent(story.slug)}`}
                    className="group flex flex-col justify-between border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-5 transition-colors hover:border-[var(--kohan-cat-accent)]"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-[var(--kohan-cat-accent)]">
                        روایت فعال در شاهنامه‌سرا
                      </p>
                      <h3 className="mt-2 text-base font-extrabold text-[var(--kohan-ink)] group-hover:text-[var(--kohan-cat-accent)]">
                        {story.title}
                      </h3>
                      {story.shortDescription ? (
                        <p className="mt-2 line-clamp-3 text-xs leading-7 text-[var(--kohan-ink-secondary)]">
                          {story.shortDescription}
                        </p>
                      ) : null}
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--kohan-cat-accent)]">
                      <span>مطالعهٔ روایت</span>
                      <ArrowLeft aria-hidden="true" className="size-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}
          </EditorialSection>

          {/* Live Shahnameh Characters Preview */}
          <EditorialSection
            id="work-characters"
            eyebrow="دانشنامهٔ شخصیت‌ها"
            title="ناموران شاهنامه"
            description="گزیده‌ای از پروندهٔ شخصیت‌های ثبت‌شده در تالار شاهنامه‌سرا."
            actionLabel="مشاهدهٔ همهٔ ناموران"
            actionHref="/classics/ferdowsi/characters"
          >
            {shahnamehLive?.featuredCharacters.length ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {shahnamehLive.featuredCharacters.map((character) => (
                  <Link
                    key={character.id}
                    href={`/classics/ferdowsi/characters/${encodeURIComponent(character.slug)}`}
                    className="group border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-4 transition-colors hover:border-[var(--kohan-cat-accent)]"
                  >
                    <p className="text-sm font-extrabold text-[var(--kohan-ink)] group-hover:text-[var(--kohan-cat-accent)]">
                      {character.name}
                    </p>
                    {character.title || character.role ? (
                      <p className="mt-1 text-xs text-[var(--kohan-ink-secondary)]">
                        {character.title || character.role}
                      </p>
                    ) : null}
                    {character.dynasty ? (
                      <p className="mt-2 text-[11px] text-[var(--kohan-ink-muted)]">
                        {character.dynasty}
                      </p>
                    ) : null}
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                title="پروندهٔ شخصیت‌ها در شاهنامه‌سرا در دسترس است"
                description="برای مرور کامل ناموران، خاندان‌ها و پیوندهای شاهنامه وارد بخش شخصیت‌های شاهنامه‌سرا شوید."
                actionLabel="ورود به بخش ناموران شاهنامه"
                actionHref="/classics/ferdowsi/characters"
              />
            )}
          </EditorialSection>
        </>
      ) : null}

      {/* Hierarchical Table of Contents */}
      {tabs.includes("toc") ? (
        <EditorialSection
          id="work-toc"
          eyebrow="ساختار اثر"
          title="فهرست مطالب و بخش‌ها"
          description="مسیر آشنایی با بخش‌ها و فصل‌های این اثر."
          mutedSurface={isShahnameh}
        >
          <WorkTableOfContents sections={work.sections} workTitle={work.title} />
        </EditorialSection>
      ) : null}

      {/* Original Text Section (Phase 3 Reader Readiness) */}
      {tabs.includes("original-text") && !textEdition ? (
        <EditorialSection
          id="work-original-text"
          eyebrow="بخش مطالعهٔ متن اصلی"
          title={`متن اصلی ${work.title}`}
          mutedSurface={!isShahnameh}
        >
          <EmptyState
            title={`متن کامل «${work.title}» در فاز بعدی قفسه کهن منتشر می‌شود`}
            description={
              isShahnameh
                ? "ساختار نسخه‌شناسی، بخش‌بندی و نمایش بیت‌به‌بیت شاهنامه آماده است و ورود متن کامل انتقادی و محیط مطالعه در فاز سوم پیاده‌سازی خواهد شد. تا آن زمان می‌توانید روایت‌ها و ناموران شاهنامه را در شاهنامه‌سرا دنبال کنید."
                : "ساختار نمایش نظم و نثر و چندنسخه‌ای برای این اثر طراحی شده و متن کامل آن پس از آماده‌سازی نسخهٔ مرجع منتشر خواهد شد."
            }
            actionLabel={isShahnameh ? "ورود به شاهنامه‌سرا" : "بازگشت به همه آثار"}
            actionHref={isShahnameh ? "/classics/ferdowsi" : "/classics/works"}
          />
        </EditorialSection>
      ) : null}

      {/* Editions & References */}
      {tabs.includes("editions") ? (
        <EditorialSection
          id="work-editions"
          eyebrow="نسخه‌شناسی و مراجع"
          title="نسخه‌ها و منابع"
          mutedSurface={isShahnameh}
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Editions */}
            <div className="border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-6">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--kohan-ink)]">
                <Library
                  aria-hidden="true"
                  className="size-4 text-[var(--kohan-gold)]"
                />
                <h3>نسخه‌ها و تصحیح‌های مرجع</h3>
              </div>
              {work.editions && work.editions.length > 0 ? (
                <ul className="mt-4 space-y-4">
                  {work.editions.map((edition) => (
                    <li
                      key={edition.id}
                      className="border-r-2 border-[var(--kohan-cat-border)] pr-3.5"
                    >
                      <p className="text-sm font-bold text-[var(--kohan-ink)]">
                        {edition.title}
                        {edition.isDefault ? (
                          <span className="mr-2 text-[11px] font-semibold text-[var(--kohan-gold)]">
                            (نسخهٔ مبنا)
                          </span>
                        ) : null}
                      </p>
                      {edition.editor || edition.publisher ? (
                        <p className="mt-1 text-xs text-[var(--kohan-ink-secondary)]">
                          {[edition.editor, edition.publisher]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : null}
                      {edition.manuscriptBasis ? (
                        <p className="mt-1 text-xs leading-6 text-[var(--kohan-ink-muted)]">
                          {edition.manuscriptBasis}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs leading-7 text-[var(--kohan-ink-muted)]">
                  نسخهٔ انتقادی مبنا پیش از ورود متن کامل این اثر مشخص و ثبت
                  خواهد شد.
                </p>
              )}
            </div>

            {/* References */}
            <div className="border border-[var(--kohan-border)] bg-[var(--kohan-surface)] p-6">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--kohan-ink)]">
                <Compass
                  aria-hidden="true"
                  className="size-4 text-[var(--kohan-gold)]"
                />
                <h3>منابع پژوهشی مرتبط</h3>
              </div>
              {references.length > 0 ? (
                <ul className="mt-4 space-y-4">
                  {references.map((ref) => (
                    <li
                      key={ref.id}
                      className="border-r-2 border-[var(--kohan-border-ornament)] pr-3.5"
                    >
                      <p className="text-sm font-bold text-[var(--kohan-ink)]">
                        {ref.title}
                      </p>
                      {ref.authorOrEditor ? (
                        <p className="mt-1 text-xs text-[var(--kohan-gold)]">
                          {ref.authorOrEditor}
                          {ref.publisher ? ` · ${ref.publisher}` : ""}
                        </p>
                      ) : null}
                      {ref.note ? (
                        <p className="mt-1 text-xs leading-6 text-[var(--kohan-ink-muted)]">
                          {ref.note}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs leading-7 text-[var(--kohan-ink-muted)]">
                  منابع کتاب‌شناختی این اثر هم‌زمان با تکمیل متن افزوده می‌شود.
                </p>
              )}
            </div>
          </div>
        </EditorialSection>
      ) : null}

      {/* Related Works in Same Category */}
      {relatedWorks.length > 0 ? (
        <EditorialSection
          eyebrow="آثار هم‌جوار"
          title={`دیگر آثار تالار ${primaryCategory?.title ?? ""}`}
          actionLabel={`مشاهدهٔ تالار ${primaryCategory?.title ?? ""}`}
          actionHref={
            primaryCategory
              ? `/classics/categories/${primaryCategory.slug}`
              : "/classics/works"
          }
        >
          <div className="home-book-grid book-profile-related">
            {relatedWorks.map((item) => (
              <EditorialBookCover key={item.id} work={item} />
            ))}
          </div>
        </EditorialSection>
      ) : null}
      {author ? <section className="book-profile-author"><div><p className="home-eyebrow">پشت واژه‌های این کتاب</p><h2>با پدیدآور آشنا شوید</h2><p>{author.shortBio}</p></div><EditorialAuthorCard author={author} /></section> : null}
      </div>
    </ClassicalShell>
  );
}
