"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, RotateCcw } from "lucide-react";
import { isReadingMode, readingHref, READER_PAGE_SIZE, type ReaderSection, type ReadingMode, type ReadingPosition } from "@/lib/classics/text/reading-mode";
import { defaultSettings, shahnamehDefaultSettings, validatedSettings, type ReaderSettings } from "./ReaderControls";
import { FocusAction } from "../IllustratedReader";
import { library,save } from "../IllustratedShared";
import { ReadingSession } from "./ReadingSession";
import "./reading-mode.css";

function readSaved(key: string): { position?: ReadingPosition; settings?: unknown } {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? {}; }
  catch { return {}; }
}

function validPosition(position: ReadingPosition | undefined, sections: ReaderSection[]): position is ReadingPosition {
  if (!position || !isReadingMode(position.mode) || !Number.isSafeInteger(position.page) || position.page < 1) return false;
  if (position.block !== undefined && (typeof position.block !== "string" || position.block.length > 500)) return false;
  if (position.offset !== undefined && (!Number.isFinite(position.offset) || Math.abs(position.offset) > 50000)) return false;
  if (position.fraction !== undefined && (!Number.isFinite(position.fraction) || position.fraction < 0 || position.fraction > 1)) return false;
  const section = sections.find(section => section.id === position.section);
  return Boolean(section && (position.mode === "original"
    ? position.page <= Math.ceil(section.blocks / READER_PAGE_SIZE)
    : position.page === 1 && section[position.mode]));
}

function hashBlock() {
  try { return decodeURIComponent(location.hash.slice(1)).slice(0, 500) || undefined; }
  catch { return undefined; }
}

function ordinaryLocation() {
  const url = new URL(location.href);
  url.searchParams.delete("reading");
  if (!hashBlock()?.startsWith("verse-")) url.hash = "";
  return url;
}

export function ReadingModeEntry({ slug, title, edition, sections, sectionId, page, storageKey, libraryKey, illustrated }: {
  slug: string;
  title: string;
  edition: string;
  sections: ReaderSection[];
  sectionId?: string;
  page: number;
  storageKey: string;
  libraryKey?:string;
  illustrated?: {
    closePanel:()=>void; favorites:string[]; toggleFavorite:(id:string)=>void;
    settings: ReaderSettings;
    change: (value:ReaderSettings)=>void;
    render:(trigger:ReactNode,resume:ReactNode)=>ReactNode;
  };
}) {
  const defaults = slug === "shahnameh" ? shahnamehDefaultSettings : defaultSettings;
  const [session, setSession] = useState<{ position: ReadingPosition; key: number } | null>(null);
  const [localSettings, setSettings] = useState(defaults);
  const settings = illustrated?.settings ?? localSettings;
  const [favorites, setFavorites] = useState<string[]>([]);
  const [saved, setSaved] = useState<ReadingPosition>();
  const [panel, setPanel] = useState<"contents" | "settings" | null>(null);
  const [ready, setReady] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const entry = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const originScroll = useRef<number | null>(null);
  const leaving = useRef(false);
  const latest = useRef<ReadingPosition | undefined>(undefined);
  const marker = `focus-reader:${edition}`;

  const startFor = useCallback(
    (section: ReaderSection | undefined, preferred: ReadingMode, preferredPage: number, block?: string) => {
      const supports = (candidate: ReaderSection, mode: ReadingMode) =>
        mode === "original" ? candidate.blocks > 0 : candidate[mode];
      const path = section?.href.split("?")[0];
      const descendants = path
        ? sections.filter((candidate) => candidate.href.split("?")[0].startsWith(`${path}/`))
        : [];
      for (const group of [section ? [section, ...descendants] : [], sections]) {
        for (const mode of new Set<ReadingMode>([preferred, "original", "narrative", "summary"])) {
          const target = group.find((candidate) => supports(candidate, mode));
          if (target) {
            const same = section === target && preferred === mode;
            return {
              section: target.id,
              mode,
              page:
                same && mode === "original" ? Math.min(preferredPage, Math.ceil(target.blocks / READER_PAGE_SIZE)) : 1,
              block: same ? block : undefined,
            };
          }
        }
      }
    },
    [sections],
  );

  const show = useCallback((position: ReadingPosition) => {
    latest.current = position;
    setPanel(null);
    setSession((previous) => ({ position, key: (previous?.key ?? 0) + 1 }));
  }, []);

  useEffect(() => {
    const local = readSaved(storageKey);
    const book = libraryKey ? library(libraryKey) : undefined;
    setFavorites(book?.favorites ?? []);
    setSettings(validatedSettings(book?.settings ?? local.settings, defaults));
    if (validPosition(local.position, sections)) setSaved(local.position);
    function restoreLocation() {
      const params = new URLSearchParams(location.search);
      const mode = params.get("reading");
      const section = sections.find((candidate) => candidate.href.split("?")[0] === location.pathname);
      if (leaving.current || !isReadingMode(mode)) {
        if (leaving.current && isReadingMode(mode)) history.replaceState(null, "", ordinaryLocation());
        leaving.current = false;
        setSaved(latest.current ?? (validPosition(local.position, sections) ? local.position : undefined));
        setSession(null);
        return;
      }
      const currentPage = Math.max(1, Math.trunc(Number(params.get("page"))) || 1);
      const block = hashBlock();
      const state = history.state?.readerPosition as ReadingPosition | undefined;
      const savedPosition = readSaved(storageKey).position;
      const matching = [state, savedPosition].find(
        (position) =>
          validPosition(position, sections) &&
          position.mode === mode &&
          position.section === section?.id &&
          position.page === currentPage &&
          (!block || position.block === block),
      );
      const next = matching ?? startFor(section, mode, currentPage, block);
      if (next) show(next);
    }
    const restoreHash = () => {
      if (isReadingMode(new URLSearchParams(location.search).get("reading")) && hashBlock() !== latest.current?.block) {
        restoreLocation();
      }
    };
    if (new URLSearchParams(location.search).has("reading")) restoreLocation();
    window.addEventListener("popstate", restoreLocation);
    window.addEventListener("hashchange", restoreHash);
    setReady(true);
    return () => {
      window.removeEventListener("popstate", restoreLocation);
      window.removeEventListener("hashchange", restoreHash);
    };
  }, [defaults, sections, show, startFor, storageKey, libraryKey]);

  const open = session !== null;
  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (open && !modal.open) {
      originScroll.current ??= window.scrollY;
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : entry.current;
      modal.showModal();
    } else if (!open && modal.open) {
      modal.close();
      (opener.current === document.body ? entry.current : opener.current)?.focus({ preventScroll: true });
      const top = originScroll.current;
      if (top !== null) {
        window.scrollTo({ top, behavior: "instant" });
        requestAnimationFrame(() => {
          if (modal.isConnected && !modal.open) window.scrollTo({ top, behavior: "instant" });
        });
      }
      originScroll.current = null;
    }
  }, [open]);

  function write(position: ReadingPosition | undefined, preferences: ReaderSettings) {
    if (libraryKey && position && position.mode !== "summary") {
      save(
        {
          last: {
            slug: position.section,
            page: position.page,
            mode: position.mode,
            anchor: position.block,
            fraction: position.fraction ?? 0,
            focus: true,
          },
        },
        libraryKey,
      );
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify({ edition, work: slug, position, settings: preferences }));
    } catch {
      /* Reading still works when storage is unavailable. */
    }
  }

  function setLocation(position: ReadingPosition, method: "pushState" | "replaceState") {
    const target = sections.find((section) => section.id === position.section);
    if (!target) return;
    const state = history.state?.readerMarker === marker ? history.state : null;
    const depth = (state?.readerDepth ?? 0) + Number(method === "pushState");
    const url = readingHref(target, position);
    history[method]({ readerMarker: marker, readerDepth: depth, readerPosition: position }, "", url);
  }

  function updatePosition(position: ReadingPosition) {
    if (JSON.stringify(position) === JSON.stringify(latest.current) && history.state?.readerMarker === marker) return;
    if (!isReadingMode(new URLSearchParams(location.search).get("reading"))) return;
    latest.current = position;
    write(position, settings);
    setLocation(position, "replaceState");
  }

  function begin(resume = false) {
    const current = sections.find((section) => section.id === sectionId);
    const panel = document.querySelector<HTMLElement>(".reading-section-tabpanel:not([hidden])");
    const mode = panel?.dataset.readingMode === "narrative" ? "narrative" : "original";
    const deepLink = hashBlock();
    const line = Math.max(28, (entry.current?.getBoundingClientRect().bottom ?? 0) + 12);
    const visible =
      mode === "original"
        ? Array.from(panel?.querySelectorAll<HTMLElement>(".original-block[id]") ?? []).find(
            (block) =>
              block.getBoundingClientRect().bottom > line && block.getBoundingClientRect().top < window.innerHeight,
          )
        : undefined;
    const block = deepLink?.startsWith("verse-") && mode === "original" ? deepLink : visible?.id;
    const start: ReadingPosition | undefined =
      resume && validPosition(saved, sections) ? saved : startFor(current, mode, page, block);
    if (!start) return;
    if (!resume && start.section === current?.id) {
      if (start.block === visible?.id && visible && !deepLink)
        start.offset = 28 + Math.min(0, visible.getBoundingClientRect().top - line);
      if (start.mode === "narrative") {
        const paragraph = panel?.querySelector(".reader-narrative")?.getBoundingClientRect();
        if (paragraph && paragraph.top < line && paragraph.bottom > line)
          start.fraction = (line - paragraph.top) / paragraph.height;
      }
    }
    originScroll.current = window.scrollY;
    write(start, settings);
    setLocation(start, "pushState");
    show(start);
  }

  function exit() {
    const state = history.state;
    if (state?.readerMarker === marker && state.readerDepth > 0) {
      leaving.current = true;
      history.go(-state.readerDepth);
      return;
    }
    history.replaceState(null, "", ordinaryLocation());
    setSaved(latest.current);
    setSession(null);
  }

  function toggleFavorite(id: string) {
    if (!libraryKey) return;
    const updated = favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id];
    setFavorites(updated);
    save({ favorites: updated }, libraryKey);
  }

  if (!sections.some((section) => section.blocks || section.narrative || section.summary)) return null;
  return (
    <>
      {illustrated ? (
        illustrated.render(
          <FocusAction buttonRef={entry} disabled={!ready} toggleFocus={() => begin()} />,
          saved && (
            <button
              onClick={() => {
                illustrated.closePanel();
                begin(true);
              }}
            >
              <RotateCcw size={16} />
              ادامه از آخرین موقعیت مطالعهٔ پیوسته
            </button>
          ),
        )
      ) : (
        <div className="focus-reader-entry">
          <button ref={entry} type="button" disabled={!ready} onClick={() => begin()}>
            <BookOpen size={18} aria-hidden="true" />
            حالت مطالعه
          </button>
          {saved && (
            <button type="button" onClick={() => begin(true)}>
              <RotateCcw size={16} aria-hidden="true" />
              ادامه از آخرین موقعیت
            </button>
          )}
        </div>
      )}
      <dialog
        ref={dialog}
        className="focus-reader"
        dir="rtl"
        aria-labelledby="focus-reader-title"
        onCancel={(event) => {
          event.preventDefault();
          if (panel) setPanel(null);
          else exit();
        }}
      >
        {session && (
          <ReadingSession
            key={session.key}
            illustrated={
              libraryKey
                ? {
                    libraryKey,
                    favorites: illustrated?.favorites ?? favorites,
                    toggleFavorite: illustrated?.toggleFavorite ?? toggleFavorite,
                  }
                : undefined
            }
            slug={slug}
            title={title}
            edition={edition}
            sections={sections}
            position={session.position}
            settings={settings}
            panel={panel}
            setPanel={setPanel}
            changeSettings={(value) => {
              write(latest.current, value);
              setSettings(value);
              if (illustrated) illustrated.change(value);
              else if (libraryKey) save({ settings: value }, libraryKey);
            }}
            updatePosition={updatePosition}
            navigate={(position) => {
              write(position, settings);
              setLocation(position, "pushState");
              show(position);
            }}
            exit={exit}
          />
        )}
      </dialog>
    </>
  );
}
