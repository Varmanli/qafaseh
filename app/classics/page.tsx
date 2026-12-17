import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { ClassicalShell } from "@/components/classics/ClassicalShell";
import { LiterarySearch } from "@/components/classics/LiterarySearch";
import { ClassicalBookCover } from "@/components/classics/ClassicalBookCover";
import { getAllCategories, getWorkBySlug, isWorkHrefVisible, toPersianDigits } from "@/lib/classics/catalog";
import { getHomeCustomization } from "@/lib/classics/home-customization-service";
import { homeText, homeLinks, homeSlides, homeAuthorSlugs, homeWorkSlugs } from "@/lib/classics/home-customization";
import { HomeMotion } from "@/components/classics/HomeMotion";
import { HomeSlider } from "@/components/classics/HomeSlider";
import { EditableHomeRegion } from "@/components/classics/HomeCustomization";
import "./homepage.css";

export const metadata: Metadata = {
  title: "قفسه کهن | گنجینهٔ ادبیات کهن ایران",
  description: "سفری در جهان شعر، حکمت، حماسه و عرفان؛ با آثار بزرگ‌ترین شاعران و نویسندگان فارسی در قفسه کهن.",
  alternates: { canonical: "/classics" },
  openGraph: { title: "قفسه کهن | گنجینهٔ ادبیات کهن ایران", description: "میراث مکتوب ایران؛ از شاهنامه تا شعر و حکمت فارسی.", url: "/classics", locale: "fa_IR", type: "website" },
};
export const dynamic = "force-dynamic";

const literaryWorlds = getAllCategories();

function SectionTitle({ title, href, label }: { title: string; href: string; label: string }) {
  return <div className="home-section-heading">
    <h2>{title}</h2>
    <Link href={href}>{label}<ArrowLeft size={16} aria-hidden="true" />
    </Link>
  </div>;
}

export default async function ClassicsHomePage() {
  const config = await getHomeCustomization();
  const t = (region: string, key: string) => homeText(config, region, key);
  const menu = (region: string, key: string) => homeLinks(config, region, key);
  const visibleHeritageItems = menu("heritage", "items").filter((item) => isWorkHrefVisible(item.href));
  return (
    <ClassicalShell homepage>
      <HomeMotion>
        <EditableHomeRegion region="hero" className="home-slider-region" aria-label="معرفی قفسه کهن">
          <HomeSlider variant="hero" slides={homeSlides(config, "hero")} autoplay={t("hero", "autoplay") === "on"} interval={Number(t("hero", "interval"))} />
        </EditableHomeRegion>
        <EditableHomeRegion as="nav" region="categories" id="literary-worlds" className="home-categories" aria-label="جهان‌های ادبی">
          {menu("categories", "items").map((category, index) => {
            const world = literaryWorlds.find(world => category.href.split(/[?#]/)[0] === `/classics/categories/${world.slug}`) ?? literaryWorlds[index % literaryWorlds.length];
            return <Link key={category.href + category.label} href={category.href}>
              <span className="home-world-emblem" aria-hidden="true"><Image src={`/classics/artwork/worlds/${world.slug}.webp`} alt="" fill sizes="(max-width: 640px) 72px, 100px" /></span>
              <span>{category.label}</span>
            </Link>;
          })}
        </EditableHomeRegion>
        <EditableHomeRegion region="featured" className="home-slider-region" aria-label="آثار معرفی‌شده">
          <HomeSlider variant="featured" slides={homeSlides(config, "featured")} autoplay={t("featured", "autoplay") === "on"} interval={Number(t("featured", "interval"))} />
        </EditableHomeRegion>
        <EditableHomeRegion region="authors" className="home-section" aria-label="بزرگان ادب پارسی">
          <SectionTitle title={t("authors", "title")} href={t("authors", "href")} label={t("authors", "button")} />
          <div className="home-author-grid">{homeAuthorSlugs.map(slug => {
            return <Link className="home-author" href={t("authors", `${slug}.href`)} key={slug}>
              <div className="home-author-copy"><h3>{t("authors", `${slug}.name`)}</h3><p>{t("authors", `${slug}.role`)}</p></div>
              <div className="home-author-portrait">{t("authors", `${slug}.image`) ? <Image src={t("authors", `${slug}.image`)} alt={t("authors", `${slug}.name`)} fill unoptimized sizes="(max-width: 640px) 25vw, 180px" /> : null}</div>
            </Link>;
          })}</div>
          <p className="home-art-caption">{t("authors", "caption")}</p>
        </EditableHomeRegion>
        <EditableHomeRegion region="works" className="home-section home-bookshelf" aria-label="آثار منتخب">
          <SectionTitle title={t("works", "title")} href={t("works", "href")} label={t("works", "button")} />
          <div className="home-book-grid">{homeWorkSlugs.map(slug => {
            const work = getWorkBySlug(slug); if (!work) return null;
            return <Link className="home-book" href={t("works", `${slug}.href`)} key={slug} aria-label={`${t("works", `${slug}.title`)}، ${t("works", `${slug}.author`)}`}>
              <ClassicalBookCover work={work} title={t("works", `${slug}.title`)} authorName={t("works", `${slug}.author`)} dedicatedCoverSrc={t("works", `${slug}.image`) || undefined} />
            </Link>;
          })}</div>
        </EditableHomeRegion>
        {visibleHeritageItems.length > 0 ? (
        <EditableHomeRegion region="heritage" className="home-heritage" aria-labelledby="heritage-title">
          <div className="home-heritage-copy">
            <p className="home-eyebrow">{t("heritage", "eyebrow")}</p>
            <h2 id="heritage-title">{t("heritage", "title")}</h2>
            <p>{t("heritage", "description")}</p>
            <Link className="home-button home-primary" href={t("heritage", "href")}>{t("heritage", "button")}<ArrowLeft size={18} aria-hidden="true" /></Link>
          </div>
          <div className="home-discovery-stage">
            <div className="home-discovery-art">
              <span aria-hidden="true" />
              {t("heritage", "image") ? <Image src={t("heritage", "image")} alt={t("heritage", "caption")} unoptimized fill sizes="(max-width: 640px) 50vw, 280px" /> : null}
              <p>{t("heritage", "caption")}</p>
            </div>
            <ol className="home-heritage-entries">
              {visibleHeritageItems.map((work, index) => {
                return <li key={work.href + work.label}>
                  <Link href={work.href}>
                    <span className="home-entry-number" aria-hidden="true">{toPersianDigits(String(index + 1).padStart(2, "0"))}</span>
                    <span><h3>{work.label}</h3><small>آشنایی با اثر</small></span>
                    <ArrowLeft size={17} aria-hidden="true" />
                  </Link>
                </li>;
              })}
            </ol>
          </div>
        </EditableHomeRegion>
        ) : null}
        <EditableHomeRegion region="search" className="home-search-panel" aria-labelledby="search-title">
          <div>
            <p className="home-search-eyebrow">{t("search", "eyebrow")}</p>
            <h2 id="search-title">{t("search", "title")}</h2>
            <p>{t("search", "description")}</p>
          </div>
          <LiterarySearch placeholder={t("search", "placeholder")} />
        </EditableHomeRegion>

      </HomeMotion>
    </ClassicalShell>
  );
}
