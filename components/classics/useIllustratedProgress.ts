"use client";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { library, save, type Position, golestanKey } from "./IllustratedShared";
import type { ReaderSettings } from "./reading-mode/ReaderControls";

export function useIllustratedProgress({
  key = golestanKey,
  items,
  start,
  count = 1,
  ready,
  mode,
  focus = false,
  settings,
  options = "",
  page = 1,
  complete = true,
  pending,
  toolbar,
  leaving,
  setActive,
}: {
  key?: string;
  items: { slug: string }[];
  start: number;
  count?: number;
  ready: boolean;
  mode: string;
  focus?: boolean;
  settings: ReaderSettings;
  options?: string;
  page?: number;
  complete?: boolean;
  pending: RefObject<Position | null>;
  toolbar: RefObject<HTMLElement | null>;
  leaving?: RefObject<boolean>;
  setActive?: (i: number) => void;
}) {
  const [percent, setPercent] = useState(0);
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
        top: node.getBoundingClientRect().top + pos.fraction * node.offsetHeight - 110,
        behavior: "instant",
      });
  }, [ready, settings, focus, options, pending]);

  const latest = useRef<Position | null>(null);
  useEffect(() => {
    if (!ready) return;
    const nodes = Array.from(toolbar.current!.parentElement!.querySelectorAll<HTMLElement>(".gl-leaf"));
    const anchorsByLeaf = nodes.map((node) => node.querySelectorAll<HTMLElement>("[data-anchor]"));
    const read = new Set(library(key).read);
    let frame = 0,
      timer = 0;
    function flush() {
      if (timer && latest.current && !document.querySelector(".focus-reader[open]"))
        save({ last: latest.current }, key);
      timer = 0;
    }
    function measure() {
      if (
        leaving?.current ||
        document.querySelector(".focus-reader[open]") ||
        !toolbar.current?.getClientRects().length
      )
        return;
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
      const bottom = anchors[anchors.length - 1]?.getBoundingClientRect().bottom ?? rect.bottom;
      const fraction = Math.min(1, Math.max(0, (line - rect.top) / rect.height));
      const finished = bottom <= innerHeight - 35 && first < innerHeight * 0.68;
      const leaf = items[start + index];
      if (
        finished &&
        complete &&
        (mode === "original" || mode === "narrative") &&
        !read.has(leaf.slug)
      ) {
        read.add(leaf.slug);
        save({ read: [...new Set([...library(key).read, ...read])] }, key);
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
        page,
        anchor: offset !== undefined && offset < innerHeight ? anchor.dataset.anchor : undefined,
        offset,
        fraction,
        mode,
        focus,
      };
      setActive?.(start + index);
      setPercent(
        finished
          ? 100
          : Math.floor(100 * Math.max(0, Math.min(1, (line - first) / Math.max(1, bottom - first)))),
      );
      clearTimeout(timer);
      timer = window.setTimeout(flush, 180);
    }
    function track() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    measure();
    const observer = new ResizeObserver(track);
    nodes.forEach((node) => observer.observe(node));
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("resize", track);
    window.addEventListener("pagehide", flush);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      flush();
      window.removeEventListener("scroll", track);
      window.removeEventListener("resize", track);
      window.removeEventListener("pagehide", flush);
    };
  }, [
    ready,
    count,
    mode,
    focus,
    start,
    items,
    settings,
    options,
    key,
    page,
    complete,
    toolbar,
    leaving,
    setActive,
  ]);

  return { percent, latest };
}
