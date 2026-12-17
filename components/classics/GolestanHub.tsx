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
import { GOLESTAN_CHAPTERS as chapters } from "@/lib/classics/golestan/chapters";
import { base, fa, type Card } from "@/lib/classics/golestan/reading";
import { library, Lightbox, Rosette } from "./GolestanShared";

const selected = [0, 7, 57, 170, 215];
const chapterArt = [
  "پادشاه و وزیر در بارگاه کاشی‌کاری‌شده",
  "درویشان زیر درختی پرشکوفه در کنار خانقاه",
  "بخشیدن نان در کنار آبادی بیابان",
  "دانشمند در سکوت به آواز پرندگان گوش می‌دهد",
  "دیدار دو جوان در باغ گل شیراز",
  "پیر دانشمند در کنار پنجره و دست‌نوشته",
  "آموزگار و شاگردان در مدرسهٔ ایرانی",
  "مجلس گفت‌وگوی مهمانان در کوشک باغ",
];
export function GolestanHub({ items }: { items: Card[] }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [book, setBook] = useState<ReturnType<typeof library>>({
    read: [],
    favorites: [],
  });
  const [slide, setSlide] = useState(0);
  const [zoom, setZoom] = useState<Card>();
  const [chapter, setChapter] = useState(-1);
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ term: string; slugs?: string[] }>();
  const [limit, setLimit] = useState(12);
  const term = normalizeLiteraryText(query);
  useEffect(() => {
    const update = () => setBook(library());
    update();
    window.addEventListener("pageshow", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("pageshow", update);
    };
  }, []);
  useEffect(() => {
    if (!term) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(base + "/data?q=" + encodeURIComponent(term), {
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
  }, [term]);
  const resume = items.find((i) => i.slug === book.last?.slug);
  const progress = items.filter((i) => book.read.includes(i.slug)).length;
  const painting = items[selected[slide]];
  const filtered = items.filter((item, index) => {
    if (chapter >= 0 && item.chapter !== chapter) return false;
    if (term && (results?.term !== term || !results.slugs?.includes(item.slug)))
      return false;
    if (status === "chosen") return index > 0 && selected.includes(index);
    if (status === "saved") return book.favorites.includes(item.slug);
    return (
      status === "all" || book.read.includes(item.slug) === (status === "read")
    );
  });
  function browse(index: number, filter = "all") {
    setChapter(index);
    setLimit(12);
    setQuery("");
    setStatus(filter);
    document.getElementById("golestan-index")?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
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
          />
        </div>
        <div className="gl-hero-copy">
          <div className="gl-flourish">
            <Rosette />
          </div>
          <h1>گلستان سعدی</h1>
          <p>
            حکایت‌ها و حکمت‌های{" "}
            <Link href="/classics/authors/saadi">سعدی شیرازی</Link> در هشت باب،
            <br /> با نگاره، بازنویسی روان و شرح ابیات
          </p>
          <div className="gl-actions">
            <Link
              className="gl-primary"
              href={
                base + "/" + (resume ? resume.slug + "?resume=1" : "dibache")
              }
            >
              <BookOpen size={20} />
              {resume ? "ادامهٔ مطالعه" : "شروع مطالعه"}
            </Link>
            <button
              onClick={() =>
                router.push(
                  base +
                    "/" +
                    items[1 + Math.floor(Math.random() * (items.length - 2))]
                      .slug,
                )
              }
            >
              <Shuffle size={18} />
              حکایت تصادفی
            </button>
          </div>
          {resume && <p className="gl-last">{resume.title}</p>}
        </div>
        <div className="gl-gallery">
          <button
            aria-label="نگارهٔ بعدی"
            onClick={() => setSlide((slide + 1) % selected.length)}
          >
            <ChevronLeft />
          </button>
          <div>
            {selected.map((id, i) => (
              <button
                key={id}
                aria-label={items[id].title}
                aria-pressed={slide === i}
                onClick={() => setSlide(i)}
              />
            ))}
          </div>
          <button
            aria-label="نگارهٔ قبلی"
            onClick={() =>
              setSlide((slide + selected.length - 1) % selected.length)
            }
          >
            <ChevronRight />
          </button>
          <button
            aria-label="بزرگ‌نمایی نگاره"
            onClick={() => setZoom(painting)}
          >
            <Expand size={18} />
          </button>
          <Link href={base + "/" + painting.slug}>{painting.title}</Link>
        </div>
      </section>
      <div className="gl-wrap">
        <nav className="gl-ribbon" aria-label="دسترسی سریع">
          <Link href={base + "/dibache"}>دیباچه</Link>
          <a href="#chapters">هشت باب</a>
          <Link href={base + "/" + items.at(-1)!.slug}>خاتمه</Link>
          <button onClick={() => browse(-1, "saved")}>
            <Bookmark size={16} />
            نشان‌ها
          </button>
          <button
            className="gl-theme"
            aria-label={resolvedTheme === "dark" ? "حالت روشن" : "حالت تیره"}
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            {resolvedTheme === "dark" ? <Sun size={19} /> : <Moon size={18} />}
          </button>
          <div>
            <span>پیشرفت مطالعه</span>
            <progress max={items.length} value={progress} />
            {fa(progress)} از {fa(items.length)} بخش
          </div>
        </nav>
        <section id="chapters">
          <div className="gl-section">
            <h2>
              <Rosette />
              باب‌های گلستان
            </h2>
            <button onClick={() => browse(-1)}>
              <Search size={18} />
              جست‌وجو در گلستان
            </button>
          </div>
          <div className="gl-arches">
            {chapterArt.map((description, i) => {
              const [name, subject] = chapters[i + 1].split(" در ");
              const group = items.filter((item) => item.chapter === i + 1);
              return (
                <button key={description} onClick={() => browse(i + 1)}>
                  <span className="gl-arch">
                    <Image
                      src={"/classics/artwork/golestan-chapters/quiet/bab-" + (i + 1) + ".webp"}
                      alt=""
                      fill
                      sizes="(max-width:740px) 45vw, (max-width:1200px) 22vw, 285px"
                    />
                    <span>{name}</span>
                  </span>
                  <strong>{subject}</strong>
                  <small>
                    {fa(group.length)} {i === 7 ? "حکمت" : "حکایت"}
                  </small>
                </button>
              );
            })}
          </div>
        </section>
        <section id="golestan-index">
          <div className="gl-section">
            <h2>
              <Rosette />
              فهرست مصور
            </h2>
            <button onClick={() => browse(-1, "chosen")}>
              حکایت‌های منتخب <ArrowLeft size={16} />
            </button>
          </div>
          <div className="gl-filters">
            <label>
              <Search size={19} />
              <input
                aria-label="جست‌وجو در گلستان"
                maxLength={200}
                type="search"
                placeholder="جست‌وجوی حکایت، حکمت، شعر یا واژه…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(12);
                }}
              />
            </label>
            <select
              aria-label="انتخاب باب"
              value={chapter}
              onChange={(e) => {
                setChapter(Number(e.target.value));
                setLimit(12);
              }}
            >
              <option value={-1}>همهٔ باب‌ها</option>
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
            {term && results?.term !== term
              ? "در حال جست‌وجو…"
              : term && !results?.slugs
                ? "جست‌وجو انجام نشد. دوباره تلاش کنید."
                : filtered.length
                  ? fa(filtered.length) + " بخش"
                  : "بخشی با این مشخصات پیدا نشد."}
          </p>
          <div className="gl-results">
            {filtered.slice(0, limit).map((item) => (
              <article key={item.slug}>
                <div className="gl-result-art">
                  <Image
                    src={item.image}
                    alt={item.imageAlt}
                    fill
                    sizes="(max-width:650px) 95vw, (max-width:980px) 50vw, 420px"
                  />
                  <button
                    aria-label={"بزرگ‌نمایی " + item.title}
                    onClick={() => setZoom(item)}
                  >
                    <Expand size={17} />
                  </button>
                </div>
                <div>
                  <small>
                    {item.chapter > 0 && item.chapter < 9
                      ? chapters[item.chapter].split(" در ")[0] + " · "
                      : ""}
                    {item.label}
                    {book.read.includes(item.slug) && (
                      <span>
                        <Check size={14} />
                        خوانده‌شده
                      </span>
                    )}
                    {book.favorites.includes(item.slug) && (
                      <Bookmark
                        size={15}
                        fill="currentColor"
                        aria-label="نشان‌شده"
                      />
                    )}
                  </small>
                  <h3>
                    <Link href={base + "/" + item.slug} prefetch={false}>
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
        <footer className="gl-info">
          <Link href="/classics/works/golestan?profile=1">
            شناسنامه و منابع گلستان
          </Link>
          <span>رونویسی گنجور · پیش‌نویس محلی برای بازبینی</span>
        </footer>
      </div>
      {zoom && <Lightbox art={zoom} close={() => setZoom(undefined)} />}
    </div>
  );
}
