"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useMemo, type ReactNode } from "react";
import { ArrowRight, ArrowLeft, Search } from "lucide-react";
import { SHAHNAMEH_ROUTES as routes } from "@/lib/classics/catalog/capabilities";
import { sectionLabel } from "@/lib/classics/text/shahnameh-sections";
import type { ReaderSection } from "@/lib/classics/text/reading-mode";
import {
  ReaderContents,
  ReaderPreferences,
  shahnamehDefaultSettings,
  validatedSettings,
} from "./reading-mode/ReaderControls";
import { ReadingModeEntry } from "./reading-mode/ReadingModeEntry";
import { IllustratedToolbar, ModeTabs, readerStyle, ReaderPlate } from "./IllustratedReader";
import { library, save, Panel, Rosette, type Position, type Painting } from "./IllustratedShared";
import { useIllustratedProgress } from "./useIllustratedProgress";
import "./illustrated.css";

const modes = { original: "متن اصلی", narrative: "روایت روان", characters: "شخصیت‌ها" };
type Mode = keyof typeof modes;
export function ShahnamehReader({
  sectionId,
  sections,
  edition,
  storageKey,
  focusKey,
  page,
  more,
  art,
  initialMode,
  text,
  narrative,
  characters,
  source,
  editor,
  searchHref,
  preview,
}: {
  sectionId: string;
  sections: ReaderSection[];
  edition: string;
  storageKey: string;
  focusKey: string;
  page: number;
  more: boolean;
  art?: Painting;
  initialMode: Mode;
  text: ReactNode;
  narrative: ReactNode;
  characters: ReactNode;
  source: ReactNode;
  editor: ReactNode;
  searchHref: string;
  preview?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [settings, setSettings] = useState(shahnamehDefaultSettings);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<"settings" | "contents">();
  const pending = useRef<Position | null>(null);
  const toolbar = useRef<HTMLElement>(null);
  const items = useMemo(
    () => sections.filter((s) => s.blocks > 0).map((s) => ({ ...s, slug: s.id })),
    [sections],
  );
  const index = items.findIndex((s) => s.id === sectionId);
  const current = items[index];
  const { title, number } = sectionLabel(current.title);
  const parent = sections.find((s) => s.id === current.parentId);
  const saved = favorites.includes(sectionId);
  useEffect(() => {
    const state = library(storageKey);
    setFavorites(state.favorites);
    let prefs: unknown = state.settings;
    if (!prefs) {
      try {
        prefs =
          JSON.parse(localStorage.getItem(focusKey) || "null")?.settings ??
          JSON.parse(localStorage.getItem("classics-reading") || "null");
      } catch {}
    }
    setSettings(validatedSettings(prefs, shahnamehDefaultSettings));
    if (
      new URLSearchParams(location.search).has("resume") &&
      state.last?.slug === sectionId &&
      state.last.page === page
    ) {
      pending.current = state.last;
      if (Object.hasOwn(modes, state.last.mode)) setMode(state.last.mode as Mode);
    }
    setReady(true);
  }, [storageKey, focusKey, sectionId, page]);

  const { percent, latest } = useIllustratedProgress({
    key: storageKey,
    items,
    start: index,
    ready,
    mode,
    settings,
    page,
    complete: !more || mode === "narrative",
    pending,
    toolbar,
  });
  function toggleFavorite(id = sectionId) {
    const updated = favorites.includes(id)
      ? favorites.filter((item) => item !== id)
      : [...favorites, id];
    setFavorites(updated);
    save({ favorites: updated }, storageKey);
  }
  function change(value: typeof settings) {
    pending.current = latest.current;
    setSettings(value);
    save({ settings: value }, storageKey);
  }
  function href(section: ReaderSection) {
    return (
      section.href +
      (mode === "narrative" ? (section.href.includes("?") ? "&" : "?") + "tab=narrative" : "")
    );
  }
  function navigate(section: ReaderSection) {
    setPanel(undefined);
    if (section.id === sectionId && page === 1)
      document.getElementById("leaf-" + sectionId)?.scrollIntoView();
    else router.push(href(section));
  }
  const prev = items[index - 1],
    next = items[index + 1];
  return (
    <div
      dir="rtl"
      className="gl gl-reader gl-shahnameh"
      data-paper={settings.theme}
      data-numbers={settings.numbers}
      style={readerStyle(settings)}
    >
      <ReadingModeEntry
        slug="shahnameh"
        title="شاهنامهٔ فردوسی"
        edition={edition}
        sections={sections}
        sectionId={sectionId}
        page={page}
        storageKey={focusKey}
        libraryKey={storageKey}
        illustrated={{
          settings,
          change,
          closePanel: () => setPanel(undefined),
          favorites,
          toggleFavorite,
          render: (trigger, resume) => (
            <>
              <IllustratedToolbar
                toolbar={toolbar}
                title="شاهنامه‌سرا"
                back={routes.hub}
                active={index}
                count={items.length}
                navigate={(i) => navigate(items[i])}
                saved={saved}
                toggleFavorite={() => toggleFavorite()}
                setPanel={setPanel}
                percent={percent}
                focusAction={trigger}
              />
              {panel && (
                <Panel
                  kind="tools"
                  title={panel === "contents" ? "فهرست مطالب" : "تنظیمات مطالعه"}
                  close={() => setPanel(undefined)}
                >
                  {panel === "contents" ? (
                    <div className="gl-contents">
                      <ReaderContents
                        sections={sections}
                        active={sectionId}
                        select={navigate}
                        close={() => setPanel(undefined)}
                      />
                      <Link href={searchHref}>
                        <Search size={16} />
                        جست‌وجو در ابیات
                      </Link>
                      {resume}
                    </div>
                  ) : (
                    <>
                      <h2>تنظیمات مطالعه</h2>
                      <ReaderPreferences
                        defaults={shahnamehDefaultSettings}
                        settings={settings}
                        change={change}
                      />
                    </>
                  )}
                </Panel>
              )}
            </>
          ),
        }}
      />
      <article className="gl-leaf" id={"leaf-" + sectionId}>
        <header>
          {preview && <p role="status">پیش‌نمایش خصوصی نسخهٔ پیش‌نویس — انتشار عمومی مجاز نشده است.</p>}
          <p>
            {[parent?.title, number, page > 1 ? "صفحهٔ " + page.toLocaleString("fa-IR") : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h1>{title}</h1>
        </header>
        {art && <ReaderPlate part={art} />}
        <ModeTabs<Mode>
          modes={modes}
          mode={mode}
          change={(tab) => {
            setMode(tab);
            requestAnimationFrame(() =>
              document.querySelector(".gl-leaf .gl-tabs")?.scrollIntoView({ behavior: "instant" }),
            );
          }}
        />
        <div
          className="reading-section-tabpanel gl-text"
          data-mode={mode}
          data-reading-mode={mode}
          key={mode}
        >
          {mode === "original" ? text : mode === "narrative" ? narrative : characters}
        </div>
        <div className="gl-flourish">
          <Rosette />
        </div>
        {editor}
        {source}
      </article>
      <nav className="gl-neighbors" aria-label="ادامهٔ مطالعه">
        {prev ? (
          <Link href={href(prev)}>
            <ArrowRight />
            <span>
              <small>بخش پیشین</small>
              {sectionLabel(prev.title).title}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={href(next)}>
            <span>
              <small>بخش بعدی</small>
              {sectionLabel(next.title).title}
            </span>
            <ArrowLeft />
          </Link>
        ) : (
          <Link href={routes.hub}>بازگشت به شاهنامه‌سرا</Link>
        )}
      </nav>
    </div>
  );
}
