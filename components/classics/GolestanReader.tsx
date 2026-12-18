"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Expand,
  List,
  Maximize,
  Minimize,
  SlidersHorizontal,
} from "lucide-react";
import {
  ReaderContents,
  ReaderPreferences,
  defaultSettings,
  validatedSettings,
} from "./reading-mode/ReaderControls";
import { siteFontStack } from "@/lib/settings/fonts";
import {
  GOLESTAN_CHAPTERS as chapters,
  getGolestanChapter,
} from "@/lib/classics/golestan/chapters";
import { base, fa, type Leaf } from "@/lib/classics/golestan/reading";
import type { GolestanSampleStory as Story } from "@/lib/classics/golestan/sample";
import {
  library,
  Lightbox,
  Panel,
  Rosette,
  save,
  type Position,
} from "./GolestanShared";
import { GolestanText, modes, type Mode } from "./GolestanText";
import "./reading-mode/reading-mode.css";

function Contents({
  items,
  active,
  select,
  close,
}: {
  items: Leaf[];
  active: string;
  select: (slug: string) => void;
  close: () => void;
}) {
  const [chapter, setChapter] = useState(
    items.find((item) => item.slug === active)?.chapter ?? 0,
  );
  const sections = items
    .filter((item) => chapter < 0 || item.chapter === chapter)
    .map((item) => ({
      id: item.slug,
      parentId: null,
      href: base + "/" + item.slug,
      title: item.label + " · " + item.title,
      blocks: 1,
      narrative: true,
      summary: true,
    }));
  return (
    <div className="gl-contents">
      <select
        aria-label="انتخاب باب"
        value={chapter}
        onChange={(e) => setChapter(Number(e.target.value))}
      >
        <option value={-1}>سراسر گلستان</option>
        {chapters.map((name, i) => (
          <option key={name} value={i}>
            {name}
          </option>
        ))}
      </select>
      <ReaderContents
        sections={sections}
        active={active}
        select={(s) => select(s.id)}
        close={close}
      />
    </div>
  );
}

export function GolestanReader({
  story,
  items,
  publicEdition = false,
}: {
  story: Story;
  items: Leaf[];
  publicEdition?: boolean;
}) {
  const router = useRouter();
  const start = items.findIndex((i) => i.slug === story.slug);
  const [active, setActive] = useState(start);
  const [stories, setStories] = useState([story]);
  const [mode, setMode] = useState<Mode>("original");
  const [settings, setSettings] = useState({ ...defaultSettings, numbers: false });
  const [hints, setHints] = useState(true);
  const [commentary, setCommentary] = useState(true);
  const [narrative, setNarrative] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [panel, setPanel] = useState<"settings" | "contents">();
  const [zoom, setZoom] = useState<Story>();
  const [focus, setFocus] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [percent, setPercent] = useState(0);
  const toolbar = useRef<HTMLElement>(null);
  const leaving = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const pending = useRef<Position | null>(null);
  const current = items[active];
  const next = items[start + stories.length];
  const saved = favorites.includes(current.slug);
  const href = (slug: string) =>
    base + "/" + slug + (focus ? "?focus=1&mode=" + mode : "");

  useEffect(() => {
    const state = library();
    const query = new URLSearchParams(location.search);
    const last =
      query.has("resume") && state.last?.slug === story.slug
        ? state.last
        : null;
    pending.current = last;
    setFocus(last?.focus ?? query.has("focus"));
    const tab = last?.mode ?? query.get("mode");
    if (
      tab &&
      Object.hasOwn(modes, tab) &&
      !(tab === "narrative" && state.narrative === false)
    )
      setMode(tab as Mode);
    setSettings({ ...validatedSettings(state.settings), numbers: typeof state.settings?.numbers === "boolean" ? state.settings.numbers : false });
    setFavorites(state.favorites);
    setHints(state.hints !== false);
    setNarrative(state.narrative !== false);
    setCommentary(state.commentary !== false);
    setReady(true);
  }, [story.slug]);
  useEffect(() => {
    if (ready) save({ settings, hints, narrative, commentary });
  }, [ready, settings, hints, narrative, commentary]);

  // Keep the text under the toolbar fixed when the reader's typography changes.
  useLayoutEffect(() => {
    if (!ready || !pending.current) return;
    const pos = pending.current;
    pending.current = null;
    const node = document.getElementById("leaf-" + pos.slug);
    const anchor = node?.querySelector<HTMLElement>(
      '[data-anchor="' + CSS.escape(pos.anchor || "") + '"]',
    );
    if (anchor)
      window.scrollBy({
        top: anchor.getBoundingClientRect().top - (pos.offset ?? 110),
        behavior: "instant",
      });
    else if (node && pos.fraction > 0)
      window.scrollBy({
        top:
          node.getBoundingClientRect().top +
          pos.fraction * node.offsetHeight -
          110,
        behavior: "instant",
      });
  }, [ready, settings, focus, hints, narrative, commentary]);

  const latest = useRef<Position | null>(null);
  useEffect(() => {
    if (!ready) return;
    const nodes = Array.from(
      toolbar.current!.parentElement!.querySelectorAll<HTMLElement>(".gl-leaf"),
    );
    const anchorsByLeaf = nodes.map((node) =>
      node.querySelectorAll<HTMLElement>("[data-anchor]"),
    );
    const read = new Set(library().read);
    let frame = 0,
      timer = 0;
    function flush() {
      if (latest.current) save({ last: latest.current });
    }
    function measure() {
      if (leaving.current || !toolbar.current?.getClientRects().length) return;
      const line = (toolbar.current?.offsetHeight ?? 60) + 32;
      let index = 0,
        last = nodes.length - 1;
      while (index < last) {
        const mid = (index + last) >>> 1;
        if (nodes[mid].getBoundingClientRect().bottom <= line) index = mid + 1;
        else last = mid;
      }
      const node = nodes[index];
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const anchors = anchorsByLeaf[index];
      const first = anchors[0]?.getBoundingClientRect().top ?? rect.top;
      const bottom =
        anchors[anchors.length - 1]?.getBoundingClientRect().bottom ??
        rect.bottom;
      const fraction = Math.min(
        1,
        Math.max(0, (line - rect.top) / rect.height),
      );
      const finished = bottom <= innerHeight - 35 && first < innerHeight * 0.68;
      const leaf = items[start + index];
      if (
        finished &&
        (mode === "original" || mode === "narrative") &&
        !read.has(leaf.slug)
      ) {
        read.add(leaf.slug);
        save({ read: [...new Set([...library().read, ...read])] });
      }
      let low = 0,
        high = anchors.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (anchors[mid].getBoundingClientRect().bottom <= line) low = mid + 1;
        else high = mid;
      }
      const anchor = anchors[low];
      const offset = anchor?.getBoundingClientRect().top;
      latest.current = {
        slug: leaf.slug,
        anchor:
          offset !== undefined && offset < innerHeight
            ? anchor.dataset.anchor
            : undefined,
        offset,
        fraction,
        mode,
        focus,
      };
      setActive(start + index);
      setPercent(
        finished
          ? 100
          : Math.floor(
              100 *
                Math.max(
                  0,
                  Math.min(1, (line - first) / Math.max(1, bottom - first)),
                ),
            ),
      );
      clearTimeout(timer);
      timer = window.setTimeout(flush, 180);
    }
    function track() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    measure();
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("resize", track);
    window.addEventListener("pagehide", flush);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      flush();
      window.removeEventListener("scroll", track);
      window.removeEventListener("resize", track);
      window.removeEventListener("pagehide", flush);
    };
  }, [ready, stories, mode, focus, start, items, settings, commentary, hints]);

  useEffect(() => {
    if (!focus || !end.current || !next || failed) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || controller.signal.aborted) return;
        observer.disconnect();
        try {
          const res = await fetch(
            base + "/data?story=" + encodeURIComponent(next.slug),
            { signal: controller.signal },
          );
          if (!res.ok) throw Error();
          const leaf: Story = await res.json();
          if (!controller.signal.aborted) setStories((old) => [...old, leaf]);
        } catch {
          if (!controller.signal.aborted) setFailed(true);
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(end.current);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [next, failed, focus]);

  function select(slug: string) {
    setPanel(undefined);
    const leaf = document.getElementById("leaf-" + slug);
    if (leaf) leaf.scrollIntoView({ behavior: "instant" });
    else router.push(href(slug));
  }
  function toggleFocus() {
    if (!focus && document.fullscreenEnabled && !document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {
        /* The page still fills the viewport. */
      });
    } else if (
      focus &&
      document.fullscreenElement === document.documentElement
    ) {
      void document.exitFullscreen().catch(() => {});
    }
    if (focus && active !== start) {
      leaving.current = true;
      if (latest.current) {
        latest.current = { ...latest.current, focus: false };
        save({ last: latest.current });
      }
      router.replace(base + "/" + current.slug + "?resume=1", {
        scroll: false,
      });
      return;
    }
    pending.current = latest.current;
    if (focus) setStories([story]);
    setFocus(!focus);
  }
  function toggleFavorite() {
    const updated = saved
      ? favorites.filter((s) => s !== current.slug)
      : [...favorites, current.slug];
    setFavorites(updated);
    save({ favorites: updated });
  }
  function changeTab(tab: Mode, slug = current.slug) {
    setMode(tab);
    requestAnimationFrame(() =>
      document
        .querySelector("#leaf-" + slug + " .gl-tabs")
        ?.scrollIntoView({ block: "start", behavior: "instant" }),
    );
  }
  return (
    <div
      className="gl gl-reader"
      data-paper={settings.theme}
      data-focus={focus}
      dir="rtl"
      style={
        {
          "--desktop-size": settings.size + "px",
          "--mobile-size": settings.mobileSize + "px",
          "--spacing": settings.spacing,
          "--width": settings.width + "px",
          "--font":
            settings.font === "site" ? undefined : siteFontStack(settings.font),
        } as CSSProperties
      }
    >
      <nav ref={toolbar} className="gl-toolbar" aria-label="ابزار مطالعه">
        <div>
          <Link
            href={base}
            className="gl-back"
            aria-label="بازگشت به گلستان"
            onClick={() => {
              if (
                focus &&
                document.fullscreenElement === document.documentElement
              )
                void document.exitFullscreen();
            }}
          >
            <ArrowRight size={18} />
            <span>گلستان سعدی</span>
          </Link>
          <button aria-label="فهرست مطالب" onClick={() => setPanel("contents")}>
            <List size={20} />
            <span>فهرست</span>
          </button>
          <div className="gl-location">
            <button
              aria-label="بخش پیشین"
              disabled={!active}
              onClick={() => select(items[active - 1].slug)}
            >
              <ChevronRight size={20} />
            </button>
            <span>
              {fa(active + 1)} از {fa(items.length)}
            </span>
            <button
              aria-label="بخش بعدی"
              disabled={active === items.length - 1}
              onClick={() => select(items[active + 1].slug)}
            >
              <ChevronLeft size={20} />
            </button>
          </div>
          <button
            aria-pressed={saved}
            aria-label={
              saved ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"
            }
            onClick={toggleFavorite}
          >
            <Bookmark size={20} fill={saved ? "currentColor" : "none"} />
          </button>
          <button
            aria-label="تنظیمات مطالعه"
            onClick={() => setPanel("settings")}
          >
            <SlidersHorizontal size={19} />
            <span>تنظیمات</span>
          </button>
          <button
            className="gl-full"
            aria-label={
              focus ? "خروج از مطالعهٔ تمام‌صفحه" : "مطالعهٔ تمام‌صفحه و پیوسته"
            }
            onClick={toggleFocus}
          >
            {focus ? <Minimize size={19} /> : <Maximize size={19} />}
            <span>{focus ? "خروج" : "مطالعهٔ پیوسته"}</span>
          </button>
        </div>
        <progress aria-label="پیشرفت این بخش" value={percent} max={100} />
      </nav>
      {stories.map((part, index) => {
        const chapter = getGolestanChapter(part);
        const Heading = index ? "h2" : "h1";
        return (
          <article className="gl-leaf" id={"leaf-" + part.slug} key={part.slug}>
            <header>
              <p>
                {chapters[chapter]}
                {chapter > 0 && chapter < 9 && "  ·  " + part.source.title}
              </p>
              <Heading>{part.title}</Heading>
            </header>
            <figure className="gl-plate">
              <button
                aria-label="نمایش تمام‌صفحهٔ تصویر"
                onClick={() => setZoom(part)}
              >
                <Image
                  src={part.image}
                  alt={part.imageAlt}
                  width={1920}
                  height={960}
                  sizes="(max-width:980px) 96vw, 960px"
                  loading={index ? "lazy" : "eager"}
                  fetchPriority={index ? "auto" : "high"}
                />
                <span>
                  <Expand size={18} />
                </span>
              </button>
              <figcaption>{part.imageCaption}</figcaption>
            </figure>
            <div className="gl-tabs" role="group" aria-label="بخش‌های مطالعه">
              {(Object.keys(modes) as Mode[])
                .filter((m) => m !== "narrative" || narrative)
                .map((m) => (
                  <button
                    key={m}
                    aria-pressed={mode === m}
                    onClick={() => changeTab(m, part.slug)}
                  >
                    {modes[m]}
                  </button>
                ))}
            </div>
            <GolestanText
              story={part}
              mode={mode}
              hints={hints}
              commentary={commentary}
              numbers={settings.numbers}
            />
            <div className="gl-flourish">
              <Rosette />
            </div>
            <details className="gl-source">
              <summary>نسخه و منبع متن</summary>
              <a href={part.source.sourceUrl} target="_blank" rel="noreferrer">
                {part.source.title} در گنجور
              </a>
              <p>
                عنوان و شرح‌ها افزودهٔ تحریریه‌اند.
                {publicEdition ? null : " حقوق انتشار این پیش‌نویس محلی هنوز بررسی نشده است."}
              </p>
              <small dir="ltr">
                {part.source.sourceId} · {part.source.path}
              </small>
            </details>
          </article>
        );
      })}
      {focus && next && (
        <div ref={end} className="gl-edge">
          {failed ? (
            <button onClick={() => setFailed(false)}>
              تلاش دوباره برای بارگیری بخش بعد
            </button>
          ) : (
            "در حال آماده‌سازی بخش بعد…"
          )}
        </div>
      )}
      <nav className="gl-neighbors" aria-label="ادامهٔ مطالعه">
        {start > 0 ? (
          <Link href={href(items[start - 1].slug)}>
            <ArrowRight />
            <span>
              <small>بخش پیشین</small>
              {items[start - 1].title}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={href(next.slug)}>
            <span>
              <small>بخش بعدی</small>
              {next.title}
            </span>
            <ArrowLeft />
          </Link>
        ) : (
          <Link href={base}>بازگشت به گلستان</Link>
        )}
      </nav>
      {zoom && <Lightbox art={zoom} close={() => setZoom(undefined)} />}
      {panel && (
        <Panel
          title={panel === "contents" ? "فهرست مطالب" : "تنظیمات مطالعه"}
          kind="tools"
          close={() => setPanel(undefined)}
        >
          {panel === "contents" ? (
            <Contents
              items={items}
              active={current.slug}
              select={select}
              close={() => setPanel(undefined)}
            />
          ) : (
            <>
              <h2>تنظیمات مطالعه</h2>
              <ReaderPreferences
                settings={settings}
                defaults={{ ...defaultSettings, numbers: false }}
                change={(s) => {
                  pending.current = latest.current;
                  setSettings(s);
                }}
              />
              <label>
                <input
                  type="checkbox"
                  checked={hints}
                  onChange={(e) => setHints(e.target.checked)}
                />{" "}
                نشانه‌های واژگان
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={commentary}
                  onChange={(e) => setCommentary(e.target.checked)}
                />{" "}
                شرح ابیات و عبارت‌های عربی
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={narrative}
                  onChange={(e) => {
                    setNarrative(e.target.checked);
                    if (mode === "narrative") changeTab("original");
                  }}
                />{" "}
                بازنویسی روان
              </label>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}
