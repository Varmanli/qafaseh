"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, List, SlidersHorizontal, X } from "lucide-react";
import { READER_PAGE_SIZE, READING_MODES, readingHref, readingPlan, type ReaderChunk, type ReaderSection, type ReadingMode, type ReadingPosition } from "@/lib/classics/text/reading-mode";
import { siteFontStack } from "@/lib/settings/fonts";
import { OriginalText, ReaderProse } from "./ReaderText";
import { ReaderContents, ReaderPreferences, shahnamehDefaultSettings, type ReaderSettings } from "./ReaderControls";
import { IllustratedToolbar, FocusAction, ModeTabs, ReaderPlate } from "../IllustratedReader";
import { library, save, Panel as ReaderPanel } from "../IllustratedShared";
import { SHAHNAMEH_ROUTES } from "@/lib/classics/catalog/capabilities";
import { useReaderSizeKey } from "./reader-size";

const BUFFER_SIZE = 5;
const PREFETCH_DISTANCE = 650;
type Panel = "contents" | "settings";
type Anchor = { chunk: number; block?: string; offset?: number; fraction?: number };

export function ReadingSession({ illustrated, slug, title, edition, sections, position, settings, changeSettings, updatePosition, navigate, exit, panel, setPanel }: {
  illustrated?: {libraryKey:string;favorites:string[];toggleFavorite:(id:string)=>void};
  slug: string;
  title: string;
  edition: string;
  sections: ReaderSection[];
  position: ReadingPosition;
  settings: ReaderSettings;
  changeSettings: (settings: ReaderSettings) => void;
  updatePosition: (position: ReadingPosition) => void;
  navigate: (position: ReadingPosition) => void;
  exit: () => void;
  panel: Panel | null;
  setPanel: (panel: Panel | null) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const contentsButton = useRef<HTMLButtonElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const sizeKey = useReaderSizeKey();
  const plan = useMemo(() => readingPlan(sections, position.mode), [sections, position.mode]);
  const readable=useMemo(()=>sections.filter(s=>s.blocks>0),[sections]);
  const completed=useRef(new Set<string>());
  const start = Math.max(0, plan.chunks.findIndex(chunk => chunk.section.id === position.section && chunk.page === position.page));
  const [loaded, setLoaded] = useState<{ index: number; chunk: ReaderChunk }[]>([]);
  const [active, setActive] = useState(start);
  const [progress, setProgress] = useState(0);
  const [sectionProgress,setSectionProgress]=useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const request = useRef<AbortController | null>(null);
  const restore = useRef<Anchor | null>({ chunk: start, block: position.block, offset: position.offset, fraction: position.fraction });
  const lastY = useRef(0);
  const frame = useRef(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<ReadingPosition | null>(null);
  const onPosition = useRef(updatePosition);
  useLayoutEffect(() => { onPosition.current = updatePosition; }, [updatePosition]);

  const measure = useCallback(() => {
    const scroller = viewport.current;
    if (!scroller) return;
    const top = scroller.getBoundingClientRect().top;
    const line = top + 28;
    const pages = Array.from(scroller.querySelectorAll<HTMLElement>("[data-reader-chunk]"));
    const part = pages.find(element => element.getBoundingClientRect().bottom > line) ?? pages.at(-1);
    if (!part) return;
    const index = Number(part.dataset.readerChunk);
    const anchors = part.querySelectorAll<HTMLElement>("[data-reader-block]");
    let low = 0;
    let high = anchors.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (anchors[middle].getBoundingClientRect().bottom <= line) low = middle + 1;
      else high = middle;
    }
    const blockIndex = Math.min(low, anchors.length - 1);
    const block = anchors[blockIndex];
    const element = block && block.getBoundingClientRect().top <= line ? block : part;
    return {
      index,
      finished: part.getBoundingClientRect().bottom <= scroller.getBoundingClientRect().bottom + 2,
      block: element.dataset.readerBlock,
      offset: Math.round(element.getBoundingClientRect().top - top),
      fraction: element === part ? 0 : Math.max(0, (blockIndex + Math.max(0, Math.min(1, (line - block.getBoundingClientRect().top) / Math.max(1, block.offsetHeight)))) / anchors.length),
    };
  }, []);

  const keepAnchor = useCallback(() => {
    const anchor = measure();
    if (anchor) restore.current = { chunk: anchor.index, block: anchor.block, offset: anchor.offset };
  }, [measure]);

  const load = useCallback(async (index: number, edge?: "previous" | "next") => {
    const target = plan.chunks[index];
    if (request.current || !target) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(index);
    setFailed(null);
    try {
      const query = new URL(target.section.href, window.location.origin).searchParams;
      query.set("edition", edition);
      query.set("mode", position.mode);
      query.set("section", target.section.id);
      query.set("page", String(target.page));
      if (target.section.id === sections[0].id) query.set("intro", "1");
      const response = await fetch(`/api/classics/reading/${encodeURIComponent(slug)}?${query}`, { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const chunk: ReaderChunk = await response.json();
      if (controller.signal.aborted) return;
      if (edge) keepAnchor();
      setLoaded(previous => {
        const item = { index, chunk };
        if (edge === "previous") return [item, ...previous].slice(0, BUFFER_SIZE);
        if (edge === "next") return [...previous, item].slice(-BUFFER_SIZE);
        return [item];
      });
    } catch {
      if (!controller.signal.aborted) setFailed(index);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending(null);
      }
    }
  }, [edition, keepAnchor, plan, position.mode, sections, slug]);

  useEffect(() => {
    const scroller = viewport.current;
    scroller?.focus({ preventScroll: true });
    void load(start);
    const flush = () => { if (latest.current) onPosition.current(latest.current); };
    window.addEventListener("pagehide", flush);
    return () => {
      request.current?.abort();
      request.current = null;
      cancelAnimationFrame(frame.current);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      window.removeEventListener("pagehide", flush);
    };
  }, [load, start]);

  function track() {
    const anchor = measure();
    const scroller = viewport.current;
    if (!anchor || !scroller) return;
    const target = plan.chunks[anchor.index];
    const atEnd = loaded.at(-1)?.index === plan.chunks.length - 1 &&
      scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 12;
    if (illustrated && position.mode!=="summary" && anchor.finished && plan.chunks[anchor.index+1]?.section.id!==target.section.id && !completed.current.has(target.section.id)) {
      completed.current.add(target.section.id);
      const {read}=library(illustrated.libraryKey);
      if(!read.includes(target.section.id))save({read:[...read,target.section.id]},illustrated.libraryKey);
    }
    if(illustrated) {
      const blocks=position.mode==="original"? target.section.blocks : 1;
      const preceding=position.mode==="original"?(target.page-1)*READER_PAGE_SIZE:0;
      setSectionProgress(Math.floor(100*(preceding+target.length*(anchor.finished?1:anchor.fraction))/blocks));
    }
    const previous = latest.current;
    setActive(anchor.index);
    setProgress(atEnd ? 100 : Math.min(99.9, Math.floor(1000 * (target.start + target.length * anchor.fraction) / plan.units) / 10));
    latest.current = { mode: position.mode, section: target.section.id, page: target.page, block: anchor.block, offset: anchor.offset };
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (previous && (previous.section !== target.section.id || previous.page !== target.page)) commit();
    else saveTimer.current = setTimeout(commit, 180);
  }

  function commit() {
    if (latest.current) onPosition.current(latest.current);
  }

  useLayoutEffect(() => {
    const anchor = restore.current;
    const scroller = viewport.current;
    if (!anchor || !scroller) return;
    const part = scroller.querySelector<HTMLElement>(`[data-reader-chunk="${anchor.chunk}"]`);
    if (!part && !loaded.length) return;
    if (part && (anchor.block || anchor.offset !== undefined || anchor.fraction)) {
      const block = anchor.block && part.querySelector<HTMLElement>(`[data-reader-block="${CSS.escape(anchor.block)}"]`);
      const withinSection = anchor.fraction ? part.offsetHeight * anchor.fraction : 0;
      scroller.scrollTop += (block || part).getBoundingClientRect().top - scroller.getBoundingClientRect().top - (anchor.offset ?? 20) + withinSection;
    }
    lastY.current = scroller.scrollTop;
    restore.current = null;
    track();
  });

  const first = loaded[0]?.index;
  const last = loaded.at(-1)?.index;
  useEffect(() => {
    if (!bottom.current || last === undefined || pending !== null || failed !== null || last - active >= BUFFER_SIZE - 1) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void load(last + 1, "next");
    }, { root: viewport.current, rootMargin: `0px 0px ${PREFETCH_DISTANCE}px` });
    observer.observe(bottom.current);
    return () => observer.disconnect();
  }, [active, failed, last, load, pending]);
  useEffect(() => {
    if (!panel) return;
    document.querySelector<HTMLElement>(`#focus-reader-panel ${panel === "contents" ? 'input[type="search"]' : "select"}`)
      ?.focus({ preventScroll: true });
  }, [panel]);

  function scroll() {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const scroller = viewport.current;
      if (!scroller || restore.current) return;
      const y = scroller.scrollTop;
      const delta = y - lastY.current;
      lastY.current = y;
      track();
      if (pending !== null || failed !== null || first === undefined || last === undefined) return;
      if (delta < 0 && y < PREFETCH_DISTANCE && first > 0) void load(first - 1, "previous");
      if (delta > 0 && last - active < BUFFER_SIZE - 1 && scroller.scrollHeight - y - scroller.clientHeight < PREFETCH_DISTANCE) void load(last + 1, "next");
    });
  }

  const section = plan.chunks[active].section;
  function switchMode(mode: ReadingMode, origin = section) {
    const available = (candidate: ReaderSection) => mode === "original" ? candidate.blocks > 0 : candidate[mode];
    const index = sections.indexOf(origin);
    const target = sections.slice(index).find(available) ?? sections.slice(0, index).findLast(available);
    if (target) {
      commit();
      navigate({ section: target.id, page: 1, mode });
    }
  }
  function selectSection(next: ReaderSection) {
    const available = (candidate: ReaderSection) => (Object.keys(READING_MODES) as ReadingMode[])
      .filter(mode => mode === "original" ? candidate.blocks > 0 : candidate[mode]);
    const path = next.href.split("?")[0];
    const selected = [next, ...sections.filter(candidate => candidate.href.split("?")[0].startsWith(`${path}/`))]
      .find(candidate => available(candidate).length)
      ?? plan.chunks.find(chunk => sections.indexOf(chunk.section) > sections.indexOf(next))?.section
      ?? section;
    const modes = available(selected);
    const mode = modes.includes(position.mode) ? position.mode : modes[0];
    commit();
    setPanel(null);
    if (selected.id === section.id && mode === position.mode && active === start && plan.chunks[active].page === 1 && !latest.current?.block) {
      viewport.current?.focus({ preventScroll: true });
      return;
    }
    navigate({ section: selected.id, page: 1, mode });
  }
  function closePanel() {
    (panel === "contents" ? contentsButton : settingsButton).current?.focus({ preventScroll: true });
    setPanel(null);
  }

  const font = settings.font === "site" ? undefined : siteFontStack(settings.font);
  const illustratedIndex=illustrated ? readable.indexOf(section) : -1;

  return <div className={illustrated?"focus-reader-layout gl gl-continuous":"focus-reader-layout"} data-paper={settings.theme} data-theme={settings.theme} data-numbers={settings.numbers} onKeyDown={event => {
    if (event.key !== "Escape" || (event.target as Element).closest(".gl-lightbox")) return;
    commit();
    if (panel) { event.preventDefault(); closePanel(); }
  }} data-work={slug} style={{
    "--reading-size": `${settings[sizeKey]}px`, "--reading-spacing": settings.spacing,
    "--reading-width": `${settings.width}px`, "--reading-font": font, "--reading-poem": font,
  } as CSSProperties}>
    {illustrated && illustratedIndex>=0 ? <>
      <span className="sr-only" id="focus-reader-title">{title}</span>
      <IllustratedToolbar title="شاهنامه‌سرا" back={SHAHNAMEH_ROUTES.hub} active={illustratedIndex} count={readable.length}
        saved={illustrated.favorites.includes(section.id)} toggleFavorite={()=>illustrated.toggleFavorite(section.id)}
        contentsRef={contentsButton} settingsRef={settingsButton} setPanel={next=>setPanel(next===panel?null:next)}
        percent={sectionProgress} navigate={index=>selectSection(readable[index])}
        focusAction={<FocusAction focus toggleFocus={()=>{commit();exit()}}/>}/>
    </> : <header className="focus-reader-toolbar">
      <button type="button" className="focus-reader-exit" onClick={() => { commit(); exit(); }} aria-label="خروج از حالت مطالعه"><ArrowRight size={20} /><span>خروج</span></button>
      <strong id="focus-reader-title">{title}</strong>
      <div className="focus-reader-tools">
        <button ref={contentsButton} type="button" aria-label="فهرست مطالب" aria-expanded={panel === "contents"} aria-controls={panel === "contents" ? "focus-reader-panel" : undefined} onClick={() => setPanel(panel === "contents" ? null : "contents")}><List size={20} /><span>فهرست</span></button>
        <select aria-label="نوع محتوا" value={position.mode} onChange={event => switchMode(event.target.value as ReadingMode)}>
          {(Object.keys(READING_MODES) as ReadingMode[]).filter(mode => sections.some(candidate => mode === "original" ? candidate.blocks > 0 : candidate[mode])).map(mode => <option key={mode} value={mode}>{READING_MODES[mode]}</option>)}
        </select>
        <button ref={settingsButton} type="button" aria-label="تنظیمات مطالعه" aria-expanded={panel === "settings"} aria-controls={panel === "settings" ? "focus-reader-panel" : undefined} onClick={() => setPanel(panel === "settings" ? null : "settings")}><SlidersHorizontal size={19} /><span>تنظیمات</span></button>
      </div>
    </header>}
    {panel && illustrated ? <ReaderPanel kind="tools" title={panel==="contents"?"فهرست مطالب":"تنظیمات مطالعه"} close={closePanel}>
      <div id="focus-reader-panel" className={panel==="contents"?"gl-contents":undefined}>
        {panel==="contents" ? <ReaderContents sections={sections} active={section.id} select={selectSection} close={closePanel} />
        : <><h2>تنظیمات مطالعه</h2><ReaderPreferences settings={settings} defaults={shahnamehDefaultSettings} change={value=>{keepAnchor();changeSettings(value)}}/></>}
      </div>
    </ReaderPanel> : panel && <aside id="focus-reader-panel" className="focus-reader-panel" aria-label={panel === "contents" ? "فهرست مطالب" : "تنظیمات مطالعه"}>
      {panel === "contents"
        ? <ReaderContents sections={sections} active={section.id} select={selectSection} close={closePanel} />
        : <><div className="focus-reader-panel-title"><h2>تنظیمات مطالعه</h2><button type="button" aria-label="بستن تنظیمات" onClick={closePanel}><X size={18} /></button></div>
          <ReaderPreferences settings={settings} defaults={slug === "shahnameh" ? shahnamehDefaultSettings : undefined} change={value => { keepAnchor(); changeSettings(value); }} /></>}
    </aside>}
    <div ref={viewport} className="focus-reader-scroll" role="region" aria-label="متن مطالعه" tabIndex={0} onScroll={scroll}>
      <div className="focus-reader-column" onClick={event => {
        const link = (event.target as Element).closest<HTMLAnchorElement>(".focus-reader-number");
        if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const part = link.closest<HTMLElement>("[data-reader-chunk]");
        if (!part) return;
        const target = plan.chunks[Number(part.dataset.readerChunk)];
        commit();
        navigate({ section: target.section.id, page: target.page, mode: position.mode, block: decodeURIComponent(link.hash.slice(1)) });
      }}>
        {first !== undefined && first > 0 && <div className="focus-reader-edge"><button type="button" disabled={pending !== null} onClick={() => void load(first - 1, "previous")}>{pending === first - 1 ? "در حال بارگذاری…" : failed === first - 1 ? "تلاش دوباره برای بخش قبل" : "خواندن بخش قبل"}</button></div>}
        {!loaded.length && <div className="focus-reader-state" role="status">
          {failed === start ? <><p>این بخش بارگذاری نشد.</p><button type="button" onClick={() => void load(start)}>تلاش دوباره</button></> : "در حال آماده‌سازی متن…"}
        </div>}
        {loaded.map(({ index, chunk }) => {
          const target = plan.chunks[index];
          const tabs=Object.fromEntries(Object.entries(READING_MODES).filter(([mode])=>mode==="original"?target.section.blocks>0:target.section[mode as "summary"|"narrative"]));
          const cover=illustrated && target.page===1 ? chunk.images[0] : undefined;
          const images=cover?chunk.images.slice(1):chunk.images;
          return <article className="focus-reader-chunk" data-reader-chunk={index} key={index}>
            <header className="focus-reader-section-heading">
              {chunk.draft && <small>پیش‌نویس تحریریه</small>}
              <h2>{target.section.title}</h2>
              {target.page > 1 && <small>ادامهٔ بخش · صفحهٔ {target.page.toLocaleString("fa-IR")}</small>}
            </header>
            {cover && <ReaderPlate part={{image:cover.src,imageAlt:cover.caption||target.section.title,imageCaption:cover.caption||""}}/>}
            {illustrated && <ModeTabs<ReadingMode> modes={tabs} mode={position.mode} change={mode=>{if(mode!==position.mode)switchMode(mode,target.section)}}/>}
            {position.mode === "original" ? <><OriginalText {...chunk} showOrnament={slug === "shahnameh" || slug === "golestan"} link={block => readingHref(target.section, { mode: "original", page: target.page, section: target.section.id, block })} /><ReaderProse passages={[]} images={images} title={target.section.title} mode="original" /></> : <ReaderProse {...chunk} images={images} title={target.section.title} mode={position.mode} />}
          </article>;
        })}
        {last !== undefined && last < plan.chunks.length - 1 && <div ref={bottom} className="focus-reader-edge"><button type="button" disabled={pending !== null} onClick={() => void load(last + 1, "next")}>{pending === last + 1 ? "در حال بارگذاری…" : failed === last + 1 ? "تلاش دوباره برای بخش بعد" : "خواندن بخش بعد"}</button></div>}
      </div>
    </div>
    <footer className="focus-reader-progress">
      <span className="focus-reader-current">{section.title}</span>
      <progress aria-label="پیشرفت مطالعه در اثر" value={progress} max={100} />
      <span>{progress.toLocaleString("fa-IR")}٪</span>
    </footer>
  </div>;
}
