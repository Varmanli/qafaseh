"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Moon,
  Search,
  Shuffle,
  Sun,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { normalizeLiteraryText } from "@/lib/classics/text/normalize";
import type { ReactNode } from "react";
import { library, Lightbox, Rosette, type Painting } from "./IllustratedShared";
import "./illustrated.css";

const fa = (n: number) => n.toLocaleString("fa-IR");
export type IllustratedCard = Painting & {
  slug: string;
  href: string;
  title: string;
  hideResumeTitle?: boolean;
  summary: string;
  label: string;
  chapter: number;
};
type Arch = { chapter: number; name: string; subject: string; image: string; unit: string };
type HubProps = {
  items: IllustratedCard[];
  id: string;
  libraryKey: string;
  title: string;
  description: ReactNode;
  featured: number[];
  work: "golestan" | "shahnameh";
  randomLabel: string;
  selectedLabel: string;
  links: ReactNode;
  footer: ReactNode;
  chapterTitle: string;
  group: string;
  chapters: string[];
  arches: Arch[];
  searchUrl?: string;
  textSearch?: string;
  searchLabel: string;
  placeholder: string;
};
export function IllustratedHub({
  items,
  id,
  libraryKey,
  title,
  description,
  featured,
  work,
  randomLabel,
  selectedLabel,
  links,
  footer,
  chapterTitle,
  group,
  chapters,
  arches,
  searchUrl,
  textSearch,
  searchLabel,
  placeholder,
}: HubProps) {
  const selected = featured.filter((i) => items[i]);
  if (!selected.length && items.length) selected.push(0);
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [book, setBook] = useState<ReturnType<typeof library>>({
    read: [],
    favorites: [],
  });
  const [slide, setSlide] = useState(0);
  const [zoom, setZoom] = useState<IllustratedCard>();
  const [chapter, setChapter] = useState(-1);
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ term: string; slugs?: string[] }>();
  const [limit, setLimit] = useState(12);
  const term = normalizeLiteraryText(query);
  useEffect(() => {
    const update = () => setBook(library(libraryKey));
    update();
    window.addEventListener("pageshow", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("pageshow", update);
    };
  }, [libraryKey]);
  useEffect(() => {
    if (!term || !searchUrl) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(searchUrl + "?q=" + encodeURIComponent(term), {
          signal: controller.signal,
        });
        if (!res.ok) throw Error();
        const slugs = await res.json();
        if (!controller.signal.aborted) setResults({ term, slugs });
      } catch {
        if (!controller.signal.aborted) setResults({ term });
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, searchUrl]);
  const resume = items.find((i) => i.slug === book.last?.slug);
  const resumeParams = new URLSearchParams({ resume: "1" });
  const last = book.last;
  if (last?.focus && work === "shahnameh")
    resumeParams.set("reading", last.mode === "narrative" ? "narrative" : "original");
  if (last?.page && last.page > 1 && Number.isSafeInteger(last.page))
    resumeParams.set("page", String(last.page));
  if (last?.mode === "narrative") resumeParams.set("tab", "narrative");
  const progress = items.filter((i) => book.read.includes(i.slug)).length;
  const painting = items[selected[slide] ?? 0];
  const filtered = items.filter((item, index) => {
    if (chapter >= 0 && item.chapter !== chapter) return false;
    if (
      term &&
      (searchUrl
        ? results?.term !== term || !results.slugs?.includes(item.slug)
        : !normalizeLiteraryText(item.label + item.title + item.summary).includes(term))
    )
      return false;
    if (status === "chosen") return selected.includes(index) && (work !== "golestan" || index > 0);
    if (status === "saved") return book.favorites.includes(item.slug);
    return status === "all" || book.read.includes(item.slug) === (status === "read");
  });
  function browse(index: number, filter = "all") {
    setChapter(index);
    setLimit(12);
    setQuery("");
    setStatus(filter);
    document.getElementById(id)?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  if (!painting)
    return (
      <div dir="rtl" className="gl gl-home">
        <div className="gl-wrap">
          <div className="gl-section">
            <h1>{title}</h1>
          </div>
          <p>متن اصلی هنوز منتشر نشده است.</p>
          <nav className="gl-ribbon">{links}</nav>
          <footer className="gl-info">{footer}</footer>
        </div>
      </div>
    );
  return (
    <div className="gl gl-home" dir="rtl">
      <section className="gl-hero">
        <div className="gl-art" key={painting.slug}>
          <Image
            src={painting.image}
            alt={painting.imageAlt}
            fill
            sizes="(max-width:740px) 100vw, 71vw"
            loading="eager"
            fetchPriority="high"
            quality={78}
            unoptimized={work === "shahnameh" || !painting.image.startsWith("/classics/artwork/")}
          />
        </div>
        <div className="gl-hero-copy">
          <div className="gl-flourish">
            <Rosette />
          </div>
          <h1>{title}</h1>
          <p>{description}</p>
          <div className="gl-actions">
            <Link
              className="gl-primary"
              href={resume ? resume.href + "?" + resumeParams : items[0].href}
            >
              <BookOpen size={20} />
              {resume ? "ادامهٔ مطالعه" : "شروع مطالعه"}
            </Link>
            <button
              onClick={() => {
                const pool = work === "golestan" && items.length > 2 ? items.slice(1, -1) : items;
                router.push(pool[Math.floor(Math.random() * pool.length)].href);
              }}
            >
              <Shuffle size={18} />
              {randomLabel}
            </button>
          </div>
          {resume && !resume.hideResumeTitle && <p className="gl-last">{resume.title}</p>}
        </div>
        <div className="gl-gallery">
          <button aria-label="نگارهٔ بعدی" onClick={() => setSlide((slide + 1) % selected.length)}>
            <ChevronLeft />
          </button>
          <div>
            {selected.map((id, i) => (
              <button
                key={id}
                aria-label={items[id].imageCaption || items[id].title}
                aria-pressed={slide === i}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>
          <button
            aria-label="نگارهٔ قبلی"
            onClick={() => setSlide((slide + selected.length - 1) % selected.length)}
          >
            <ChevronRight />
          </button>
          <button aria-label="بزرگ‌نمایی نگاره" onClick={() => setZoom(painting)}>
            <Expand size={18} />
          </button>
          <Link href={painting.href} title={painting.title}>
            {painting.imageCaption || painting.title}
          </Link>
        </div>
      </section>
      <div className="gl-wrap">
        <nav className="gl-ribbon" aria-label="دسترسی سریع">
          {links}
          <button onClick={() => browse(-1, "saved")}>
            <Bookmark size={16} />
            نشان‌ها
          </button>
          <button
            className="gl-theme"
            aria-label={resolvedTheme === "dark" ? "حالت روشن" : "حالت تیره"}
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          >
            {resolvedTheme === "dark" ? <Sun size={19} /> : <Moon size={18} />}
          </button>
          <div>
            <span>پیشرفت مطالعه</span>
            <progress aria-label="پیشرفت مطالعه" max={items.length} value={progress} />
            {fa(progress)} از {fa(items.length)} بخش
          </div>
        </nav>
        <section id="chapters">
          <div className="gl-section">
            <h2>
              <Rosette />
              {chapterTitle}
            </h2>
            <button onClick={() => browse(-1)}>
              <Search size={18} />
              {searchLabel}
            </button>
          </div>
          <div className="gl-arches">
            {arches.map(({ name, subject, chapter, image, unit }) => {
              const members = items.filter((item) => item.chapter === chapter);
              if (!members.length) return null;
              return (
                <button key={chapter} onClick={() => browse(chapter)}>
                  <span className="gl-arch">
                    <Image
                      src={image}
                      alt=""
                      fill
                      sizes="(max-width:740px) 45vw, (max-width:1200px) 22vw, 285px"
                    />
                    <span>{name}</span>
                  </span>
                  <strong>{subject}</strong>
                  <small>
                    {fa(members.length)} {unit}
                  </small>
                </button>
              );
            })}
          </div>
        </section>
        <section id={id} className="gl-index">
          <div className="gl-section">
            <h2>
              <Rosette />
              فهرست مصور
            </h2>
            <button onClick={() => browse(-1, "chosen")}>
              {selectedLabel} <ArrowLeft size={16} />
            </button>
          </div>
          <div className="gl-filters">
            <label>
              <Search size={19} />
              <input
                aria-label={searchLabel}
                maxLength={200}
                type="search"
                placeholder={placeholder}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(12);
                }}
              />
            </label>
            <select
              aria-label={"انتخاب " + group}
              value={chapter}
              onChange={(e) => {
                setChapter(Number(e.target.value));
                setLimit(12);
              }}
            >
              <option value={-1}>همهٔ {group}‌ها</option>
              {chapters.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="وضعیت مطالعه"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setLimit(12);
              }}
            >
              <option value="all">همهٔ بخش‌ها</option>
              <option value="read">خوانده‌شده</option>
              <option value="unread">خوانده‌نشده</option>
              <option value="saved">نشان‌شده</option>
              <option value="chosen">منتخب</option>
            </select>
          </div>
          <p className="gl-count" role="status">
            {searchUrl && term && results?.term !== term
              ? "در حال جست‌وجو…"
              : searchUrl && term && !results?.slugs
                ? "جست‌وجو انجام نشد. دوباره تلاش کنید."
                : filtered.length
                  ? fa(filtered.length) + " بخش"
                  : "بخشی با این مشخصات پیدا نشد."}
            {textSearch && (
              <Link href={textSearch + "?q=" + encodeURIComponent(query.trim())}>
                <Search size={16} />
                جست‌وجو در ابیات
              </Link>
            )}
          </p>
          <div className="gl-results">
            {filtered.slice(0, limit).map((item) => (
              <article key={item.slug}>
                <div className="gl-result-art">
                  <Image
                    src={item.image}
                    unoptimized={!item.image.startsWith("/classics/artwork/")}
                    alt={item.imageAlt}
                    fill
                    sizes="(max-width:650px) 95vw, (max-width:980px) 50vw, 420px"
                  />
                  <button aria-label={"بزرگ‌نمایی " + item.title} onClick={() => setZoom(item)}>
                    <Expand size={17} />
                  </button>
                </div>
                <div>
                  <small>
                    {item.label}
                    {book.read.includes(item.slug) && (
                      <span>
                        <Check size={14} />
                        خوانده‌شده
                      </span>
                    )}
                    {book.favorites.includes(item.slug) && (
                      <Bookmark size={15} fill="currentColor" aria-label="نشان‌شده" />
                    )}
                  </small>
                  <h3>
                    <Link href={item.href} prefetch={false}>
                      {item.title}
                    </Link>
                  </h3>
                  <p>{item.summary}</p>
                </div>
              </article>
            ))}
          </div>
          {limit < filtered.length && (
            <button className="gl-more" onClick={() => setLimit((n) => n + 12)}>
              نمایش بخش‌های بیشتر
            </button>
          )}
        </section>
        <footer className="gl-info">{footer} </footer>
      </div>
      {zoom && <Lightbox art={zoom} close={() => setZoom(undefined)} />}
    </div>
  );
}
