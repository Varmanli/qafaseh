import { IllustratedBanner } from "@/components/classics/IllustratedBanner";
import { ShahnamehReader } from "@/components/classics/ShahnamehReader";
import { ReaderWelcome, ReadingPositionTracker } from "@/components/classics/ReaderWelcome";
import { Search } from "lucide-react";
import { ReadingSectionTabs } from "@/components/classics/ReadingSectionTabs";
import Image from "next/image";
import { VerseMeaning } from "@/components/classics/VerseMeaning";
import { SectionContentEditor } from "@/components/classics/SectionContentEditor";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/roles";
import { readCharacters } from "@/lib/classics/ferdowsi/character-store";
import { readStories } from "@/lib/classics/ferdowsi/story-store";
import { EditorialMediaImage } from "@/components/classics/EditorialMediaImage";
import { Suspense } from "react";
import ReaderLoading from "@/components/classics/ReaderLoading";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/classics/Breadcrumbs";
import { LiteraryWorkShell } from "@/components/classics/LiteraryWorkShell";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { OriginalReader } from "@/components/classics/OriginalReader";
import { OriginalContents } from "@/components/classics/OriginalContents";
import { ReadingContentsDrawer } from "@/components/classics/ReadingContentsDrawer";
import { ReaderCoverFullscreenButton } from "@/components/classics/ReaderCoverFullscreenButton";
import { ReadingModeEntry } from "@/components/classics/reading-mode/ReadingModeEntry";
import { getWorkBySlug } from "@/lib/classics/catalog";
import { editionSection, editionSectionAvailability, sectionBlocks, sectionEditorialDraft, sectionHref, sectionMeaningDetails, sectionReaderContent } from "@/lib/classics/text/store";
import { readingEdition } from "@/lib/classics/text/preview";
import { pageNumber } from "@/lib/classics/text/normalize";
import { canReadEditorialDraft, readingSections } from "@/lib/classics/text/reading-content";
import "@/app/classics/homepage.css";
import "@/app/classics/directory.css";
import "@/app/classics/work-shell.css";
import "yet-another-react-lightbox/styles.css";

export const dynamic = "force-dynamic";
// Text routes are deliberately absent from sitemaps until rights review is complete.
export const metadata = { title: "مطالعهٔ متن اصلی | قفسه کهن", robots: { index: false, follow: false } };
export default async function ReadPage({ params, searchParams }: {
  params: Promise<{ slug: string; section?: string[] }>; searchParams: Promise<{ page?: string; preview?: string; draft?: string; reading?: string; tab?: string }>;
}) {
  const { slug, section } = await params;
  const query = await searchParams;
  const narrativeTab = query.tab === "narrative" || query.reading === "narrative";
  const preview = typeof query.preview === "string" ? query.preview : undefined;
  const edition = await readingEdition(slug, preview);
  if (!edition) notFound();
  const work = getWorkBySlug(slug);
  const workTitle = work?.title ?? edition.title;
  const readerUser = await getCurrentUser();
  const canEdit = isAdmin(readerUser);
  const showEditorialDraft = canReadEditorialDraft(query.draft, canEdit);
  const sections = await editionSectionAvailability(edition, showEditorialDraft);
  const path = section?.join("/");
  const selected = path ? sections.find(s => s.full_path === path) : undefined;
  const current = selected ? await editionSection(edition, selected.id) : undefined;
  if (path && !current) notFound();
  const page = pageNumber(query.page);
  const pageHref = (n: number) => `?page=${n}${preview ? `&preview=${encodeURIComponent(preview)}` : ""}`;
  const blocks = current ? await sectionBlocks(edition, current, page) : [];
  if (page > 1 && !blocks.length) notFound();
  const readingStorageKey = `classics-position:${readerUser?.id ?? "guest"}:${slug}`;
  const readerContent = current ? sectionReaderContent(current) : null;
  const editorialDraft = current && showEditorialDraft ? sectionEditorialDraft(current) : null;
  const activeNarrative = editorialDraft?.narrative || readerContent?.narrative || "";
  const linkedStorySlug = !activeNarrative && readerContent?.storySlug;
  const [meanings, characters, stories, focusSections] = await Promise.all([
    current ? sectionMeaningDetails(edition, current, showEditorialDraft) : Promise.resolve([]),
    slug === "shahnameh" ? readCharacters() : Promise.resolve([]),
    slug === "shahnameh" && (canEdit || linkedStorySlug) ? readStories() : Promise.resolve([]),
    readingSections(edition, sections, slug, preview, query.draft),
  ]);
  const meaningMap = Object.fromEntries(meanings.map(item => [item.text_block_id, item]));
  const activeSummary = editorialDraft?.summary || readerContent?.summary || "";
  const activeSources = editorialDraft?.sources ?? [];
  const linkedStory = stories.find(story => story.slug === linkedStorySlug);
  const relatedCharacters = characters.filter(character => readerContent?.characterIds.includes(character.id));
  const childSections = current ? sections.filter(section => section.parent_id === current.id) : [];
  const readable = sections.filter(s => s.has_text);
  const index = current ? readable.findIndex(s => s.id === current.id) : -1;
  const previous = index > 0 ? readable[index - 1] : undefined;
  const next = index >= 0 ? readable[index + 1] : undefined;
  const adjacentHref = (sectionPath: string) => {
    const href = sectionHref(slug, sectionPath, preview);
    return narrativeTab ? `${href}${preview ? "&" : "?"}tab=narrative` : href;
  };
  const textSearchHref = `/classics/works/${encodeURIComponent(slug)}/text-search${preview ? `?preview=${encodeURIComponent(preview)}` : ""}`;
  const libraryKey =
    slug === "shahnameh" ? readingStorageKey + ":library:" + edition.id + (preview ? ":preview" : "") : undefined;
  const focusKey =
    readingStorageKey + ":focus:" + edition.id + (preview ? ":preview" : "") + (showEditorialDraft ? ":editorial" : "");
  const illustrated = slug === "shahnameh" && !!current?.has_text && blocks.length > 0;
  const verses = !blocks.length ? (
    <p>این بخش متن مستقلی ندارد؛ بخش‌های فهرست را دنبال کنید.</p>
  ) : (
    blocks.slice(0, 200).map((b) => (
      <div key={b.id} id={`verse-${b.id}`} data-anchor={`verse-${b.id}`} className={`original-block ${b.block_kind}`}>
        <a
          className="verse-number"
          href={`#verse-${b.id}`}
          aria-label={`پیوند بند ${b.verse_number ?? b.sort_order + 1}`}
        >
          {(b.verse_number ?? b.sort_order + 1).toLocaleString("fa-IR")}
        </a>
        {b.block_kind === "couplet" ? (
          <VerseMeaning
            illustrated={illustrated}
            first={b.hemistich_first}
            second={b.hemistich_second}
            meaning={meaningMap[b.id]?.body}
            glossary={meaningMap[b.id]?.glossary}
            notes={meaningMap[b.id]?.notes}
            isDraft={meaningMap[b.id]?.isDraft}
            needsHumanReview={meaningMap[b.id]?.needsHumanReview}
            reviewNote={meaningMap[b.id]?.reviewNote}
          />
        ) : b.hemistich_position === "Comment" ? (
          <aside className="my-4 rounded-xl border border-[var(--kohan-border)] p-4 text-sm leading-8 text-[var(--kohan-ink-secondary)]">
            <p className="mb-2 text-xs font-bold text-[var(--kohan-gold)]">یادداشت منبع</p>
            <p>{b.body}</p>
          </aside>
        ) : (
          <p>{b.body}</p>
        )}
      </div>
    ))
  );
  const text = (
    <>
      {current && !blocks.length && childSections.length ? (
        <section className="reader-section-children">
          <h2>بخش‌های {current.title}</h2>
          <p>برای خواندن متن و روایت، یکی از بخش‌ها را انتخاب کن.</p>
          {childSections.map((child) => (
            <Link key={child.id} href={sectionHref(slug, child.full_path, preview)}>
              {child.title}
              <span aria-hidden="true">←</span>
            </Link>
          ))}
        </section>
      ) : null}
      {current && (blocks.length > 0 || !childSections.length) ? (
        illustrated ? (
          verses
        ) : (
          <Suspense fallback={<ReaderLoading />}>
            <OriginalReader>{verses}</OriginalReader>
          </Suspense>
        )
      ) : !current ? (
        <p>برای آغاز مطالعه، بخشی از فهرست را انتخاب کنید.</p>
      ) : null}
      <nav aria-label="صفحه‌های متن" className="reading-pagination">
        {page > 1 && <Link href={pageHref(page - 1)}>صفحهٔ قبل</Link>}
        {blocks.length > 200 && <Link href={pageHref(page + 1)}>ادامهٔ بخش</Link>}
      </nav>
    </>
  );
  const narrative =
    current && readerContent ? (
      <>
        <section className="reader-local-narrative">
          <header>
            <span>داستان به زبان ساده{editorialDraft ? " · پیش‌نویس تحریریه" : ""}</span>
            <h2>روایت این بخش</h2>
          </header>
          {activeSummary ? (
            <div className="mb-5 rounded-xl border border-[var(--kohan-border)] bg-[var(--kohan-gold-soft)] p-4">
              <strong className="mb-1.5 block text-xs text-[var(--kohan-gold)]">خلاصهٔ بخش</strong>
              <p className="text-sm leading-8 text-[var(--kohan-ink-secondary)]">{activeSummary}</p>
            </div>
          ) : null}
          {activeNarrative ? (
            <p className="reader-narrative" data-anchor="narrative">
              {activeNarrative}
            </p>
          ) : linkedStory ? (
            <p className="reader-narrative" data-anchor="narrative">
              {linkedStory.shortDescription}
            </p>
          ) : (
            <p className="reader-content-pending">روایت این بخش هنوز افزوده نشده است.</p>
          )}
          {activeSources.length ? (
            <div className="mt-6 border-t border-[var(--kohan-border)] pt-4">
              <strong className="mb-2 block text-xs text-[var(--kohan-gold)]">منابع بررسی‌شده</strong>
              <ul className="space-y-1 text-xs leading-7 text-[var(--kohan-ink-secondary)]">
                {activeSources.map((src, idx) => (
                  <li key={`${src.title}-${idx}`}>
                    {src.url ? (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-[var(--kohan-border)] underline-offset-4"
                      >
                        {src.title}
                      </a>
                    ) : (
                      src.title
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {linkedStory ? (
            <Link href={`/classics/works/shahnameh/stories/${linkedStory.slug}`}>
              پروندهٔ کامل روایت: {linkedStory.title}
            </Link>
          ) : null}
        </section>
        {readerContent.illustrations.length ? (
          <div className="reader-section-illustrations">
            {readerContent.illustrations.map((src, index) => (
              <figure key={src + index}>
                <Image
                  src={src}
                  alt={`تصویرسازی ${index + 1} برای ${current.title}`}
                  width={900}
                  height={600}
                  unoptimized
                />
              </figure>
            ))}
          </div>
        ) : null}
      </>
    ) : null;
  const characterPanel = (
    <section className="reader-local-characters">
      <header>
        <span>چهره‌های این روایت</span>
        <h2>شخصیت‌های مرتبط</h2>
      </header>
      {relatedCharacters.length ? (
        <div className="reader-related-characters">
          {relatedCharacters.map((character) => (
            <details key={character.id} className="reader-character-card">
              <summary>
                <span className="reader-character-portrait">
                  <EditorialMediaImage
                    src={character.portraitImage}
                    alt={character.name}
                    label={character.name}
                    variant="character"
                  />
                </span>
                <span>
                  <strong>{character.name}</strong>
                  <small>{character.title || character.role}</small>
                </span>
              </summary>
              <p>{character.shortDescription}</p>
              <Link href={`/classics/works/shahnameh/characters/${character.slug}`}>پروندهٔ کامل {character.name}</Link>
            </details>
          ))}
        </div>
      ) : (
        <p className="reader-content-pending">هنوز شخصیتی به این بخش پیوند داده نشده است.</p>
      )}
    </section>
  );
  const editor =
    canEdit && current && readerContent ? (
      <SectionContentEditor
        key={current.id + page + readerContent.revision}
        sectionId={current.id}
        initial={readerContent}
        blocks={blocks
          .slice(0, 200)
          .filter((block) => block.block_kind === "couplet")
          .map((block) => ({
            blockId: block.id,
            label: block.hemistich_first || "بیت",
            body: meaningMap[block.id]?.body || "",
          }))}
        characters={characters.map((character) => ({ id: character.id, name: character.name }))}
        stories={stories.map((story) => ({ slug: story.slug, title: story.title }))}
      />
    ) : null;
  const source = current ? (
    <details id="edition-source" className={illustrated ? "gl-source" : "reading-source"}>
      <summary>نسخه و منبع متن</summary>
      <p>
        {edition.title}
        {edition.editor ? ` — ${edition.editor}` : " — مصحح مشخص نشده"}
      </p>
      <p>{edition.attribution}</p>
      {edition.source_url && (
        <a href={edition.source_url} rel="noreferrer">
          منبع متن
        </a>
      )}
      <p>مجوز: {edition.license ?? "مشخص نشده"}</p>
      <p className="break-all" dir="ltr">
        {edition.source_revision}
      </p>
    </details>
  ) : null;
  if (illustrated && libraryKey && current && readerContent) {
    const { banner, bannerCaption } = readerContent;
    return (
      <ClassicalShell activeCategorySlug="epic-mythology" directory>
        {!preview && <ReadingPositionTracker storageKey={readingStorageKey} sectionId={current.id} page={page} />}
        <ShahnamehReader
          key={current.id + ":" + page + ":" + narrativeTab}
          sectionId={current.id}
          sections={focusSections}
          edition={edition.id}
          storageKey={libraryKey}
          focusKey={focusKey}
          page={page}
          more={blocks.length > 200}
          initialMode={narrativeTab ? "narrative" : "original"}
          preview={preview}
          searchHref={textSearchHref}
          text={text}
          narrative={narrative}
          characters={characterPanel}
          editor={editor}
          source={source}
          art={
            banner
              ? { image: banner, imageAlt: bannerCaption || current.title, imageCaption: bannerCaption || "" }
              : undefined
          }
        />
      </ClassicalShell>
    );
  }
  const readingModeEntry = (
    <ReadingModeEntry
      slug={slug}
      edition={edition.id}
      title={workTitle}
      sections={focusSections}
      sectionId={current?.id}
      page={page}
      storageKey={focusKey}
      libraryKey={libraryKey}
    />
  );
  const readerHeading = readerContent?.banner ? undefined : <div className="reader-unified-heading">
    <div className="reader-work-bar">
      <Breadcrumbs items={[
        { label: "قفسه کهن", href: "/classics" },
        { label: workTitle, href: `/classics/works/${encodeURIComponent(slug)}` },
        current
          ? { label: "متن اصلی", href: `/classics/works/${encodeURIComponent(slug)}/read${preview ? `?preview=${encodeURIComponent(preview)}` : ""}` }
          : { label: "متن اصلی" },
      ]} />
      <div className="reader-work-bar-links">
        <Link href={textSearchHref} aria-label="جست‌وجو در متن"><Search size={16} aria-hidden="true" /><span>جست‌وجو در متن</span></Link>
      </div>
    </div>
    {preview && <p role="status">پیش‌نمایش خصوصی نسخهٔ پیش‌نویس — انتشار عمومی مجاز نشده است.</p>}
    <div className="reader-heading-title"><p>در حال مطالعه</p><h1 className="reader-section-title">{current?.title ?? `فهرست مطالب — ${edition.title}`}</h1>{readingModeEntry}</div>
  </div>;
  const contentsDrawer = <ReadingContentsDrawer><OriginalContents sections={sections} slug={slug} current={path} preview={preview} /></ReadingContentsDrawer>;
  const showIndex=slug==="shahnameh" && !current && !preview;
  const content = <div dir="rtl" className={`kohan-container reader-study-page${showIndex ? " gl-book-index":""}`}>
    {slug !== "shahnameh" ? readerHeading : showIndex ? <IllustratedBanner title="فهرست شاهنامه" art="/classics/artwork/sections/shahname-221.webp"><Link href={textSearchHref}><Search size={16}/>جست‌وجو در ابیات</Link></IllustratedBanner> : null}
    {showIndex && readingModeEntry}
    {current?.has_text && !preview ? <ReadingPositionTracker storageKey={readingStorageKey} sectionId={current.id} page={page} /> : null}
    {!showIndex && !readerContent?.banner ? contentsDrawer : null}
    <div className="reading-layout"><aside className="desktop-reading-contents"><details className="reading-toc" open><summary>فهرست مطالب</summary><OriginalContents sections={sections} slug={slug} current={path} preview={preview} /></details></aside>
      <div className="min-w-0">
      {current && readerContent ? <>
        {readerContent.banner && <div className="reader-section-visual">
          <header className="reader-section-banner reader-section-cover">
            <figure className="reader-cover-art">
              <Image src={readerContent.banner} alt="" fill sizes="(max-width:800px) 95vw, 75vw" unoptimized loading="eager" />
              {readerContent.bannerCaption && <figcaption className="reader-section-banner-caption">{readerContent.bannerCaption}</figcaption>}
            </figure>
            <ReaderCoverFullscreenButton src={readerContent.banner} alt={readerContent.bannerCaption || current.title} />
            <div className="reader-cover-title">
              <div className="reader-cover-heading">
                <p>{workTitle}{slug === "shahnameh" ? " · فردوسی" : ""}</p>
                <h1>{current.title}</h1>
              </div>
              {readingModeEntry}
            </div>
            {contentsDrawer}
          </header>
        </div>}
        <ReadingSectionTabs key={current.id} initialMode={narrativeTab ? "narrative" : undefined} text={text} narrative={narrative} characters={characterPanel} />
        {editor}
      </> : <ReaderWelcome storageKey={readingStorageKey} title={workTitle} sections={readable.map(section=>({id:section.id,title:section.title,href:sectionHref(slug,section.full_path,preview)}))} />}
      <nav aria-label="بخش‌های متن" className="reading-pagination reading-section-nav">
        {previous && <Link href={adjacentHref(previous.full_path)}>بخش قبل: {previous.title}</Link>}
        {next && <Link href={adjacentHref(next.full_path)}>بخش بعد: {next.title}</Link>}
      </nav>
      {source}
      </div></div>
  </div>;
  return slug === "shahnameh" && work ? <LiteraryWorkShell work={work} activeTab="original-text" hasAuthorizedOriginalText preview={preview} sectionHeader={current || preview ? readerHeading : undefined}>{content}</LiteraryWorkShell> : <ClassicalShell directory>{content}</ClassicalShell>;
}
