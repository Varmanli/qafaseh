"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode, type Ref, type CSSProperties } from "react";
import {
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Expand,
  List,
  SlidersHorizontal,
  Maximize,
  Minimize,
} from "lucide-react";
import { siteFontStack } from "@/lib/settings/fonts";
import { Lightbox, type Painting } from "./IllustratedShared";
import type { ReaderSettings } from "./reading-mode/ReaderControls";

export function readerStyle(settings: ReaderSettings) {
  return {
    "--desktop-size": settings.size + "px",
    "--mobile-size": settings.mobileSize + "px",
    "--gl-line-height": settings.spacing,
    "--width": settings.width + "px",
    "--font": settings.font === "site" ? undefined : siteFontStack(settings.font),
  } as CSSProperties;
}
export function ReaderPlate({ part, index = 0 }: { part: Painting; index?: number }) {
  const [zoom, setZoom] = useState(false);
  return (
    <>
      {" "}
      <figure className="gl-plate">
        <button aria-label="نمایش تمام‌صفحهٔ تصویر" onClick={() => setZoom(true)}>
          <Image
            src={part.image}
            unoptimized={!part.image.startsWith("/classics/artwork/")}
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
        {part.imageCaption && <figcaption>{part.imageCaption}</figcaption>}
      </figure>
      {zoom && <Lightbox art={part} close={() => setZoom(false)} />}
    </>
  );
}

export function ModeTabs<T extends string>({
  modes,
  mode,
  change,
}: {
  modes: Partial<Record<T, string>>;
  mode: T;
  change: (mode: T) => void;
}) {
  const keys = Object.keys(modes) as T[];
  return (
    <div className="gl-tabs" role="group" aria-label="بخش‌های مطالعه">
      {keys.map((key, i) => (
        <button
          key={key}
          aria-pressed={mode === key}
          onClick={() => change(key)}
          onKeyDown={(e) => {
            const next =
              e.key === "ArrowLeft"
                ? i + 1
                : e.key === "ArrowRight"
                  ? i - 1
                  : e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? keys.length - 1
                      : null;
            if (next === null) return;
            e.preventDefault();
            const index = (next + keys.length) % keys.length;
            e.currentTarget.parentElement
              ?.querySelectorAll("button")
              [index]?.focus({ preventScroll: true });
            change(keys[index]);
          }}
        >
          {modes[key]}
        </button>
      ))}
    </div>
  );
}

export function FocusAction({
  focus = false,
  toggleFocus,
  buttonRef,
  disabled,
}: {
  focus?: boolean;
  toggleFocus: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
  disabled?: boolean;
}) {
  return (
    <button
      ref={buttonRef}
      disabled={disabled}
      className="gl-full"
      aria-label={focus ? "خروج از مطالعهٔ تمام‌صفحه" : "مطالعهٔ تمام‌صفحه و پیوسته"}
      onClick={toggleFocus}
    >
      {focus ? <Minimize size={19} /> : <Maximize size={19} />}
      <span>{focus ? "خروج" : "مطالعهٔ پیوسته"}</span>
    </button>
  );
}
export function IllustratedToolbar({
  toolbar,
  back,
  title,
  active,
  count,
  navigate,
  saved,
  toggleFavorite,
  setPanel,
  percent,
  focusAction,
  contentsRef,
  settingsRef,
}: {
  toolbar?: Ref<HTMLElement>;
  contentsRef?: Ref<HTMLButtonElement>;
  settingsRef?: Ref<HTMLButtonElement>;
  back: string;
  title: string;
  active: number;
  count: number;
  navigate: (index: number) => void;
  saved: boolean;
  toggleFavorite: () => void;
  setPanel: (panel: "contents" | "settings") => void;
  percent: number;
  focusAction: ReactNode;
}) {
  const fa = (n: number) => n.toLocaleString("fa-IR");
  return (
    <nav ref={toolbar} className="gl-toolbar" aria-label="ابزار مطالعه">
      <div>
        <Link
          href={back}
          className="gl-back"
          aria-label={"بازگشت به " + title}
          onClick={() => {
            if (document.fullscreenElement === document.documentElement) void document.exitFullscreen();
          }}
        >
          <ArrowRight size={18} />
          <span>{title}</span>
        </Link>
        <button ref={contentsRef} aria-label="فهرست مطالب" onClick={() => setPanel("contents")}>
          <List size={20} />
          <span>فهرست</span>
        </button>
        <div className="gl-location">
          <button aria-label="بخش پیشین" disabled={!active} onClick={() => navigate(active - 1)}>
            <ChevronRight size={20} />
          </button>
          <span>
            {fa(active + 1)} از {fa(count)}
          </span>
          <button
            aria-label="بخش بعدی"
            disabled={active === count - 1}
            onClick={() => navigate(active + 1)}
          >
            <ChevronLeft size={20} />
          </button>
        </div>
        <button
          aria-pressed={saved}
          aria-label={saved ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
          onClick={toggleFavorite}
        >
          <Bookmark size={20} fill={saved ? "currentColor" : "none"} />
        </button>
        <button ref={settingsRef} aria-label="تنظیمات مطالعه" onClick={() => setPanel("settings")}>
          <SlidersHorizontal size={19} />
          <span>تنظیمات</span>
        </button>
        {focusAction}
      </div>
      <progress aria-label="پیشرفت این بخش" value={percent} max={100} />
    </nav>
  );
}
