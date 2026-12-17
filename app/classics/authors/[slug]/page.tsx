import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ScrollText, BookOpen } from "lucide-react";
import { AuthorProfileTabs } from "@/components/classics/AuthorProfileTabs";
import { Breadcrumbs } from "@/components/classics/Breadcrumbs";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { EditorialAuthorCard, EditorialBookCover } from "@/components/classics/EditorialPrimitives";
import { HOMEPAGE_ARTWORK } from "@/lib/classics/artwork/homepage";
import "@/app/classics/directory.css";
import "./profile.css";
import {
  CLASSICAL_AUTHORS,
  getAuthorBySlug,
  getCategoryBySlug,
  getReferencesByIds,
  getRelatedAuthors,
  getWorksByAuthor,
} from "@/lib/classics/catalog";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return CLASSICAL_AUTHORS.map((author) => ({ slug: author.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const author = getAuthorBySlug(slug);
  if (!author) {
    return { title: "پدیدآور یافت نشد | قفسه کهن" };
  }

  return {
    title: `${author.fullName} | قفسه کهن`,
    description: author.shortBio,
    alternates: { canonical: `/classics/authors/${author.slug}` },
    openGraph: {
      title: `${author.fullName} | قفسه کهن`,
      description: author.shortBio,
      url: `/classics/authors/${author.slug}`,
      locale: "fa_IR",
      type: "profile",
    },
  };
}

export default async function AuthorProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const author = getAuthorBySlug(slug);
  if (!author) notFound();
  const works = getWorksByAuthor(author.id);
  const relatedAuthors = getRelatedAuthors(author, 4);
  const references = getReferencesByIds(author.referenceIds);
  const primaryCategorySlug = author.categorySlugs[0] ?? "epic-mythology";
  const art = HOMEPAGE_ARTWORK[author.slug];
  const firstWork = works[0];

  return <ClassicalShell directory activeCategorySlug={primaryCategorySlug}>
    <div className="author-profile-page">
      <Breadcrumbs items={[{label:"قفسه",href:"/"},{label:"قفسه کهن",href:"/classics"},{label:"شاعران و نویسندگان",href:"/classics/authors"},{label:author.name}]} />
      <section className="home-hero author-profile-hero" aria-labelledby="author-profile-title">
        <div className="home-hero-copy">
          <p className="home-eyebrow">{author.role}</p>
          <h1 id="author-profile-title">{author.name}</h1>
          {author.fullName && author.fullName !== author.name ? <p className="author-profile-fullname">{author.fullName}</p> : null}
          <div className="author-profile-details"><span><ScrollText size={15} aria-hidden="true" />{author.era}</span>{author.birthRegion ? <span><MapPin size={15} aria-hidden="true" />{author.birthRegion}</span> : null}</div>
          <p className="home-hero-description">{author.shortBio}</p>
          <div className="author-profile-categories">{author.categorySlugs.map(slug => { const category = getCategoryBySlug(slug); return category ? <Link key={slug} href={`/classics/categories/${slug}`}>{category.title}</Link> : null; })}</div>

        </div>
        <figure className="author-profile-figure">
          <div className="home-hero-art author-profile-art"><span className="author-portrait-orbit" aria-hidden="true" /><Image className={author.slug === "saadi" ? "author-portrait-clean-edge" : undefined} src={art?.src ?? "/classics/artwork/worlds/hero.webp"} alt={art?.alt ?? "کتاب سنگی، نشان پروندهٔ ادبی"} fill sizes="(max-width: 700px) 85vw, 40vw" preload /></div>
          {firstWork ? <Link className="author-portrait-work" href={`/classics/works/${firstWork.slug}`}><span className="author-portrait-work-icon"><BookOpen size={21} strokeWidth={1.4} /></span><span><small>از میراث {author.name}</small><strong>{firstWork.title}</strong></span><ArrowLeft size={18} aria-hidden="true" /></Link> : null}
          {art ? <figcaption className="home-art-caption">برداشت هنری از چهرهٔ {author.name}</figcaption> : null}
        </figure>
      </section>

      <AuthorProfileTabs key={author.slug} tabs={[
        { key: "biography", label: "زندگی و اندیشه", content: (
      <>
      <section id="biography" className="author-profile-section" aria-labelledby="author-bio-title">
        <div className="home-section-heading"><div><p className="author-section-eyebrow">پشت واژه‌ها</p><h2 id="author-bio-title">زندگی و اندیشهٔ {author.name}</h2></div></div>
        <div className={`author-biography-layout${author.literarySignificance?.length ? "" : " author-biography-only"}`}>
          <div className="author-biography-copy">{author.biographyParagraphs?.length ? author.biographyParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>) : <p>زندگی‌نامهٔ تفصیلی این پدیدآور هنوز منتشر نشده است.</p>}</div>

        </div>
      </section>
      <section id="sources" className="author-profile-section author-profile-sources" aria-labelledby="author-sources-title">
        <div className="home-section-heading"><h2 id="author-sources-title">منابع زندگی‌نامه</h2></div>
        {references.length ? <ul>{references.map(reference => <li key={reference.id}><h3>{reference.url ? <a href={reference.url} target="_blank" rel="noreferrer">{reference.title}<ArrowLeft size={14} aria-hidden="true" /></a> : reference.title}</h3>{reference.authorOrEditor || reference.publisher ? <p className="author-source-credit">{[reference.authorOrEditor, reference.publisher].filter(Boolean).join(" · ")}</p> : null}{reference.note ? <p>{reference.note}</p> : null}</li>)}</ul> : <p className="author-profile-empty">فهرست منابع این پرونده در حال تکمیل است.</p>}
      </section>

      </>
        ) },
        { key: "works", label: "کتاب‌ها و آثار", content: (
      <section id="author-works" className="author-profile-section" aria-labelledby="author-works-title">
        <div className="home-section-heading"><div><p className="author-section-eyebrow">میراثی برای خواندن</p><h2 id="author-works-title">در قفسهٔ {author.name}</h2></div><Link href={`/classics/works?q=${encodeURIComponent(author.name)}`}>همهٔ آثار<ArrowLeft size={16} aria-hidden="true" /></Link></div>
        {works.length === 1 && firstWork ? <div className="author-signature-work"><EditorialBookCover work={firstWork} /><div><p className="author-section-eyebrow">{author.role}</p><h3>{firstWork.title}</h3><p>{firstWork.shortDescription}</p><Link href={`/classics/works/${firstWork.slug}`} className="home-button home-primary">کشف {firstWork.title}<ArrowLeft size={17} aria-hidden="true" /></Link></div></div> : works.length ? <div className="home-book-grid author-profile-books">{works.map(work => <EditorialBookCover key={work.id} work={work} />)}</div> : <p className="author-profile-empty">هنوز اثری برای این پدیدآور ثبت نشده است.</p>}
      </section>

        ) },
        { key: "significance", label: "جایگاه در ادب پارسی", content: (
          <section className="author-profile-section" aria-labelledby="author-significance-title">
            <div className="home-section-heading"><h2 id="author-significance-title">جایگاه {author.name} در ادب پارسی</h2></div>
          {author.literarySignificance?.length ? <aside className="author-literary-note"><span className="author-note-line" aria-hidden="true" /><h3>جایگاه در ادب پارسی</h3><ul>{author.literarySignificance.map(point => <li key={point}>{point}</li>)}</ul></aside> : null}
            {!author.literarySignificance?.length ? <p className="author-profile-empty">این بخش در حال تکمیل است.</p> : null}
          </section>
        ) },
        ...(relatedAuthors.length ? [{ key: "related" as const, label: "هم‌مسیران", content: (
      <section id="related-authors" className="author-profile-section" aria-labelledby="related-authors-title">
        <div className="home-section-heading"><h2 id="related-authors-title">هم‌مسیران در ادب فارسی</h2><Link href="/classics/authors">همهٔ نویسندگان<ArrowLeft size={16} aria-hidden="true" /></Link></div>
        <div className="home-author-grid directory-authors-grid">{relatedAuthors.map(related => <EditorialAuthorCard key={related.id} author={related} />)}</div>
      </section>
        ) }] : []),

      ]} />
    </div>
  </ClassicalShell>;
}
