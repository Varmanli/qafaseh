"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft } from "lucide-react";
import type { HomeSlide } from "@/lib/classics/home-customization";
import { useHomeEditing } from "./HomeCustomization";

export function HomeSlider({ slides, variant, autoplay, interval }: { slides: HomeSlide[]; variant: "hero" | "featured"; autoplay: boolean; interval: number }) {
  const editing = useHomeEditing();
  const options = useMemo(() => ({
    direction: "rtl" as const,
    active: slides.length > 1,
    loop: slides.length > 1,
    align: "start" as const,
    containScroll: "trimSnaps" as const,
    watchDrag: !editing,
  }), [slides.length, editing]);
  const [emblaRef, emblaApi] = useEmblaCarousel(options);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const interacting = hovered || focused;
  const label = variant === "hero" ? "معرفی قفسه کهن" : "آثار معرفی‌شده";
  useEffect(() => {
    if (!emblaApi) return;
    const sync = () => setActive(emblaApi.selectedScrollSnap());
    sync();
    emblaApi.on("select", sync).on("reInit", sync);
    return () => { emblaApi.off("select", sync).off("reInit", sync); };
  }, [emblaApi]);
  useEffect(() => {
    if (!emblaApi || !autoplay || interacting || editing || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: number | undefined;
    const stop = () => { window.clearInterval(timer); };
    const start = () => {
      stop();
      if (!document.hidden) timer = window.setInterval(() => emblaApi.scrollNext(), interval * 1000);
    };
    const visibility = () => { if (document.hidden) stop(); else start(); };
    start();
    emblaApi.on("pointerDown", stop).on("pointerUp", start).on("settle", start);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      stop();
      emblaApi.off("pointerDown", stop).off("pointerUp", start).off("settle", start);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [emblaApi, autoplay, interval, interacting, editing, slides.length]);
  if (!slides.length) return null;
  return <div className={`home-slider home-slider-${variant}`} data-draggable={slides.length > 1 && !editing} role="group" aria-roledescription="اسلایدر" aria-label={label}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    onKeyDown={event => { if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); if (event.key === "ArrowLeft") emblaApi?.scrollNext(); else emblaApi?.scrollPrev(); } }}>
    <div ref={emblaRef} className="home-slider-viewport" dir="rtl">
      <div className="home-slider-track">
        {slides.map((slide, index) => <div key={index} className="home-slider-slide" inert={active !== index}>
    <div className={variant === "hero" ? "home-hero" : "home-feature"} role="group" aria-roledescription="اسلاید" aria-label={`${index + 1} از ${slides.length}`}>
      <div className={variant === "hero" ? "home-hero-copy" : "home-feature-copy"}>
        {variant === "hero" && slide.eyebrow ? <p className="home-eyebrow">{slide.eyebrow}</p> : null}
        {variant === "hero" ? <h1>{slide.title}</h1> : <h2>{slide.title}</h2>}
        <p className={variant === "hero" ? "home-hero-description" : undefined}>{slide.description}</p>
        {variant === "hero" ? <div className="home-hero-actions">{slide.actions.map((action, i) => <Link key={i} className={`home-button ${i === 0 ? "home-primary" : "home-secondary"}`} href={action.href}>{action.label}<ArrowLeft size={18} aria-hidden="true" /></Link>)}</div> : null}
      </div>
      {variant === "featured" && slide.actions.length ? <div className="home-feature-actions">{slide.actions.map((action, i) => <Link key={i} className={`home-button ${i === 0 ? "home-primary" : "home-secondary"}`} href={action.href}>{action.label}<ArrowLeft size={17} aria-hidden="true" /></Link>)}</div> : null}
      <div className={variant === "hero" ? "home-hero-art" : "home-feature-art"}>
        {variant === "hero" ? <span className="home-geometry" aria-hidden="true" /> : null}
        {slide.image ? <Image src={slide.image} alt={slide.alt} fill unoptimized sizes={variant === "hero" ? "(max-width: 640px) 90vw, 45vw" : "(max-width: 640px) 90vw, 38vw"} preload={variant === "hero" && index === 0} draggable={false} /> : null}
      </div>
    </div>
        </div>)}
      </div>
    </div>
  </div>;
}
