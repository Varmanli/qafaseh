"use client";

import { FocusAction, IllustratedToolbar, ModeTabs, ReaderPlate, readerStyle } from "./IllustratedReader";
import { useIllustratedProgress } from "./useIllustratedProgress";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import {
  ReaderContents,
  ReaderPreferences,
  defaultSettings,
  validatedSettings,
} from "./reading-mode/ReaderControls";
import {
  GOLESTAN_CHAPTERS as chapters,
  getGolestanChapter,
} from "@/lib/classics/golestan/chapters";
import { base, fa, type Leaf } from "@/lib/classics/golestan/reading";
import type { GolestanSampleStory as Story } from "@/lib/classics/golestan/sample";
import {
  library,
  Panel,
  Rosette,
  save,
  type Position,
} from "./IllustratedShared";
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
  const [focus, setFocus] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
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

  const { percent, latest } = useIllustratedProgress({
    items,
    start,
    count: stories.length,
    ready,
    mode,
    focus,
    settings,
    options: [hints, narrative, commentary].join(),
    pending,
    toolbar,
    leaving,
    setActive,
  });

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
      style={readerStyle(settings)}
    >
      <IllustratedToolbar
        toolbar={toolbar}
        back={base}
        title="گلستان سعدی"
        active={active}
        count={items.length}
        navigate={(index) => select(items[index].slug)}
        saved={saved}
        toggleFavorite={toggleFavorite}
        setPanel={setPanel}
        percent={percent}
        focusAction={<FocusAction focus={focus} toggleFocus={toggleFocus} />}
      />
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
            <ReaderPlate part={part} index={index} />
            <ModeTabs<Mode>
              modes={narrative ? modes : { original: modes.original, summary: modes.summary, glossary: modes.glossary }}
              mode={mode}
              change={(tab) => changeTab(tab, part.slug)}
            />
            <GolestanText story={part} mode={mode} hints={hints} commentary={commentary} numbers={settings.numbers} />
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
            <button onClick={() => setFailed(false)}>تلاش دوباره برای بارگیری بخش بعد</button>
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
      {panel && (
        <Panel
          title={panel === "contents" ? "فهرست مطالب" : "تنظیمات مطالعه"}
          kind="tools"
          close={() => setPanel(undefined)}
        >
          {panel === "contents" ? (
            <Contents items={items} active={current.slug} select={select} close={() => setPanel(undefined)} />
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
                <input type="checkbox" checked={hints} onChange={(e) => setHints(e.target.checked)} /> نشانه‌های واژگان
              </label>
              <label>
                <input type="checkbox" checked={commentary} onChange={(e) => setCommentary(e.target.checked)} /> شرح
                ابیات و عبارت‌های عربی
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
