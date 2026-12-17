"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Quality } from "./ShahnamehSceneCanvas";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  BookOpen,
  Compass,
  RotateCcw,
} from "lucide-react";
import "./shahnameh-hero.css";

const ShahnamehSceneCanvas = dynamic(() => import("./ShahnamehSceneCanvas"), {
  ssr: false,
});

interface ShahnamehCinematicHeroProps {
  firstSectionHref: string;
  sectionCount: number;
}

type SceneIndex = 0 | 1 | 2 | 3 | 4;

const STATIONS: ReadonlyArray<{
  id: SceneIndex;
  num: string;
  label: string;
  targetProgress: number;
}> = [
  { id: 0, num: "۱", label: "دروازهٔ شاهنامه", targetProgress: 0.0 },
  { id: 1, num: "۲", label: "دوران اساطیری", targetProgress: 0.36 },
  { id: 2, num: "۳", label: "دوران پهلوانی", targetProgress: 0.55 },
  { id: 3, num: "۴", label: "دوران تاریخی", targetProgress: 0.73 },
  { id: 4, num: "۵", label: "میراث فردوسی", targetProgress: 0.99 },
];

function stationOpacity(
  progress: number,
  center: number,
  halfWidth: number,
  isFirst = false,
  isLast = false,
): number {
  if (isFirst && progress <= center) return 1;
  if (isLast && progress >= center) return 1;
  const d = Math.abs(progress - center);
  if (d >= halfWidth) return 0;
  const inner = halfWidth * 0.45;
  if (d <= inner) return 1;
  return 1 - (d - inner) / (halfWidth - inner);
}

export function ShahnamehCinematicHero({
  firstSectionHref,
  sectionCount,
}: ShahnamehCinematicHeroProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef<number>(0);

  const [quality, setQuality] = useState<Quality>("auto");
  const [progress, setProgress] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [useStaticFallback, setUseStaticFallback] = useState(false);

  // Respect prefers-reduced-motion gracefully
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      setUseStaticFallback(mq.matches);
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Track continuous normalized scroll progress [0..1]
  useEffect(() => {
    if (useStaticFallback) return;

    let rafPending = false;
    const measure = () => {
      rafPending = false;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(el.offsetHeight - window.innerHeight, 1);
      const raw = Math.min(Math.max(-rect.top / scrollable, 0), 1);
      progressRef.current = raw;
      setProgress(raw);
    };

    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [useStaticFallback]);

  const handleSceneReady = useCallback(() => setSceneReady(true), []);
  const handleFallback = useCallback(() => setUseStaticFallback(true), []);

  const scrollToStation = (targetProgress: number) => {
    const el = containerRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(el.offsetHeight - window.innerHeight, 1);
    window.scrollTo({
      top: top + scrollable * targetProgress,
      behavior: "smooth",
    });
  };

  const skipToReading = () => {
    const target = document.getElementById("shahnameh-reading-start");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const activeStation: SceneIndex =
    progress < 0.19
      ? 0
      : progress < 0.44
        ? 1
        : progress < 0.67
          ? 2
          : progress < 0.88
            ? 3
            : 4;

  const op1 = stationOpacity(progress, 0.0, 0.14, true, false);
  const op2 = stationOpacity(progress, 0.36, 0.105);
  const op3 = stationOpacity(progress, 0.55, 0.105);
  const op4 = stationOpacity(progress, 0.73, 0.09);
  const op5 = stationOpacity(progress, 0.96, 0.085, false, true);

  if (useStaticFallback) {
    return (
      <section className="shah-hero-fallback" aria-label="معرفی شاهنامه‌سرا">
        <div className="shah-hero-fallback-inner">
          <p className="shah-eyebrow">به روایت حکیم ابوالقاسم فردوسی</p>
          <h1 className="shah-finale-title">شاهنامه‌سرا</h1>
          <blockquote className="shah-fallback-verse">
            <span>به نام خداوند جان و خرد</span>
            <span>کزین برتر اندیشه برنگذرد</span>
          </blockquote>
          <p className="shah-fallback-desc">
            سفر در جهان شاهنامه — از دروازهٔ آغازین و دوران اساطیری تا دوران
            پهلوانی، طاق کسری و میراث جاودان فردوسی.
          </p>
          <div className="shah-hero-actions">
            <Link className="shah-btn-primary" href={firstSectionHref}>
              <BookOpen size={17} aria-hidden="true" />
              <span>آغاز مطالعهٔ شاهنامه</span>
              <ArrowLeft size={16} aria-hidden="true" />
            </Link>
            <a className="shah-btn-secondary" href="#shahnameh-reading-start">
              <Compass size={16} aria-hidden="true" />
              <span>
                فهرست{" "}
                {sectionCount > 0
                  ? `${sectionCount.toLocaleString("fa-IR")} بخش`
                  : "شاهنامه"}
              </span>
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      className="shah-cinematic-runway"
      aria-label="سفر سه‌بعدی در جهان مینیاتوری شاهنامه"
    >
      <div className="shah-cinematic-sticky">
        {/* Bright sunlit sky placeholder before first WebGL frame */}
        <div
          className={`shah-hero-poster${sceneReady ? " is-hidden" : ""}`}
          aria-hidden="true"
        />

        {/* Single Unified Procedural Three.js Miniature World */}
        <ShahnamehSceneCanvas
          quality={quality}
          progressRef={progressRef}
          onReady={handleSceneReady}
          onFallback={handleFallback}
        />

        {/* Subtle bottom blend into the page reading section */}
        <div className="shah-hero-bottom-fade" aria-hidden="true" />

        {/* Compact Top Bar: 5-Station Journey Stepper + Return to Start + Direct Reading */}
        <div className="shah-hero-topbar">
          <nav
            className="shah-stepper"
            aria-label="ایستگاه‌های سفر در جهان شاهنامه"
          >
            {STATIONS.map((station) => {
              const isCurrent = activeStation === station.id;
              const isVisited = activeStation > station.id;
              return (
                <button
                  key={station.id}
                  type="button"
                  className={`shah-step-pill${isCurrent ? " is-current" : ""}${isVisited ? " is-visited" : ""}`}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => scrollToStation(station.targetProgress)}
                >
                  <span className="shah-step-num">{station.num}</span>
                  <span className="shah-step-label">{station.label}</span>
                </button>
              );
            })}
            <div className="shah-progress-track" aria-hidden="true">
              <div
                className="shah-progress-fill"
                style={{ transform: `scaleX(${Math.max(0.03, progress)})` }}
              />
            </div>
          </nav>

          <div className="shah-topbar-actions">
            <select
              aria-label="کیفیت گرافیک"
              className="shah-quality"
              value={quality}
              onChange={(e) => setQuality(e.target.value as Quality)}
            >
              <option value="auto">خودکار</option>
              <option value="low">سبک</option>
              <option value="medium">متوسط</option>
              <option value="high">بالا</option>
            </select>
            {progress > 0.14 ? (
              <button
                type="button"
                className="shah-top-btn shah-top-btn-soft"
                onClick={() => scrollToStation(0)}
                title="بازگشت به ابتدای سفر"
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>ابتدای سفر</span>
              </button>
            ) : null}
            <button
              type="button"
              className="shah-top-btn"
              onClick={skipToReading}
            >
              <span>ورود به متن</span>
              <ArrowDown size={13} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* STATION 1 — دروازهٔ شاهنامه (Airy opening couplet in the bright sky) */}
        <div
          inert={op1 < 0.25}
          className="shah-scene-layer shah-scene-1"
          style={{
            opacity: op1,
            transform: `translate3d(0, ${-progress * 90}px, 0)`,
            pointerEvents: op1 > 0.25 ? "auto" : "none",
          }}
        >
          <div className="shah-opening-banner">
            <p className="shah-eyebrow">
              دروازهٔ شاهنامه · حکیم ابوالقاسم فردوسی
            </p>
            <blockquote
              className="shah-opening-couplet"
              aria-label="بیت آغازین شاهنامه"
            >
              <span>به نام خداوند جان و خرد</span>
              <span className="shah-couplet-sep" aria-hidden="true" />
              <span>کزین برتر اندیشه برنگذرد</span>
            </blockquote>
          </div>

          <button
            type="button"
            className="shah-scroll-cue"
            onClick={() => scrollToStation(0.36)}
          >
            <span>برای ورود به جهان شاهنامه اسکرول کنید</span>
            <span className="shah-scroll-line" aria-hidden="true" />
          </button>
        </div>

        {/* STATION 2 — دوران اساطیری (Compact floating diorama caption) */}
        <div
          className="shah-scene-layer shah-scene-caption-wrap"
          style={{
            opacity: op2,
            transform: `translate3d(0, ${(0.33 - progress) * 60}px, 0)`,
            pointerEvents: op2 > 0.25 ? "auto" : "none",
          }}
          aria-hidden={op2 < 0.08}
        >
          <div className="shah-caption-card">
            <span className="shah-era-badge">ایستگاه دوم · عهد اسطوره</span>
            <h2 className="shah-caption-title">دوران اساطیری</h2>
            <p className="shah-caption-text">
              از تخت طلایی جمشید و کوه دماوند تا نبرد کاوه و فریدون با ضحاک
              ماردوش زیر درفش کاویانی.
            </p>
            <ul className="shah-motif-pills" aria-label="عناصر دوران اساطیری">
              <li>تخت جمشید</li>
              <li>ضحاک</li>
              <li>درفش کاویانی</li>
              <li>دماوند</li>
            </ul>
          </div>
        </div>

        {/* STATION 3 — دوران پهلوانی */}
        <div
          className="shah-scene-layer shah-scene-caption-wrap"
          style={{
            opacity: op3,
            transform: `translate3d(0, ${(0.56 - progress) * 60}px, 0)`,
            pointerEvents: op3 > 0.25 ? "auto" : "none",
          }}
          aria-hidden={op3 < 0.08}
        >
          <div className="shah-caption-card shah-caption-heroic">
            <span className="shah-era-badge">ایستگاه سوم · عهد پهلوانی</span>
            <h2 className="shah-caption-title">دوران پهلوانی</h2>
            <p className="shah-caption-text">
              سرزمین رستم و رخش، پرواز سیمرغ بر فراز کوهستان، دژهای ایرانی،
              خیمه‌های پهلوانان و هفت‌خوان.
            </p>
            <ul className="shah-motif-pills" aria-label="عناصر دوران پهلوانی">
              <li>رستم و رخش</li>
              <li>سیمرغ</li>
              <li>دژ ایرانی</li>
              <li>اژدهای هفت‌خوان</li>
            </ul>
          </div>
        </div>

        {/* STATION 4 — دوران تاریخی */}
        <div
          className="shah-scene-layer shah-scene-caption-wrap"
          style={{
            opacity: op4,
            transform: `translate3d(0, ${(0.77 - progress) * 60}px, 0)`,
            pointerEvents: op4 > 0.25 ? "auto" : "none",
          }}
          aria-hidden={op4 < 0.08}
        >
          <div className="shah-caption-card shah-caption-historical">
            <span className="shah-era-badge">ایستگاه چهارم · عهد تاریخی</span>
            <h2 className="shah-caption-title">دوران تاریخی</h2>
            <p className="shah-caption-text">
              عبور از طاق کسری، باغ‌های چهارباغ، حوض‌های فیروزه‌ای و شکوه معماری
              ایران ساسانی.
            </p>
            <ul className="shah-motif-pills" aria-label="عناصر دوران تاریخی">
              <li>طاق کسری</li>
              <li>باغ ایرانی</li>
              <li>ایوان ساسانی</li>
            </ul>
          </div>
        </div>

        {/* STATION 5 — میراث فردوسی (Real SEO <h1> always in DOM) */}
        <div
          className="shah-scene-layer shah-scene-caption-wrap"
          style={{
            opacity: op5,
            transform: `translate3d(0, ${(1 - op5) * 20}px, 0)`,
            pointerEvents: op5 > 0.25 ? "auto" : "none",
          }}
        >
          <div inert={op5 < 0.25} className="shah-finale-card">
            <span className="shah-era-badge">میراث جاودان حکیم توس</span>
            <h1 className="shah-finale-title">شاهنامه‌سرا</h1>
            <p className="shah-caption-text">
              بسی رنج بردم در این سال سی · عجم زنده کردم بدین پارسی
            </p>
            <div className="shah-hero-actions">
              <Link className="shah-btn-primary" href={firstSectionHref}>
                <BookOpen size={16} aria-hidden="true" />
                <span>آغاز مطالعهٔ شاهنامه</span>
                <ArrowLeft size={15} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="shah-btn-secondary"
                onClick={skipToReading}
              >
                <Compass size={15} aria-hidden="true" />
                <span>
                  فهرست{" "}
                  {sectionCount > 0
                    ? `${sectionCount.toLocaleString("fa-IR")} بخش`
                    : "بخش‌ها"}
                </span>
              </button>
              <button
                type="button"
                className="shah-btn-ghost"
                onClick={() => scrollToStation(0)}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>بازگشت به ابتدا</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
