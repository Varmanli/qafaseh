"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = root.current;
    if (!container || !("IntersectionObserver" in window)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = new Set<Animation>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (reduced.matches || entry.target.contains(document.activeElement)) continue;
        const siblings = Array.from(entry.target.parentElement?.children ?? []);
        const delay = Math.max(0, siblings.indexOf(entry.target) % 4) * 55;
        const animation = entry.target.animate([
          { opacity: 0, transform: "translateY(22px)" },
          { opacity: 1, transform: "translateY(0)" },
        ], { duration: 620, delay, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
        animations.add(animation);
        animation.onfinish = () => { animations.delete(animation); animation.cancel(); };
      }
    }, { threshold: 0.08 });

    container.querySelectorAll(
      ".home-categories > a, .home-section-heading, .home-author, .home-book, .home-heritage-copy, .home-discovery-stage, .home-search-panel, [data-home-region='featured']",
    ).forEach(element => observer.observe(element));

    const stop = () => {
      if (reduced.matches) {
        observer.disconnect();
        animations.forEach(animation => animation.cancel());
        animations.clear();
      }
    };
    stop();
    reduced.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      animations.forEach(animation => animation.cancel());
      reduced.removeEventListener("change", stop);
    };
  }, []);

  return <div ref={root} className="home-content home-motion">{children}</div>;
}
