"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";

const subscribe = (callback: () => void) => { window.addEventListener("storage", callback); return () => window.removeEventListener("storage", callback); };
const serverSnapshot = () => null;
function readPosition(key: string) { try { return localStorage.getItem(key); } catch { return null; } }

export function ReadingPositionTracker({ storageKey, sectionId, page }: { storageKey: string; sectionId: string; page: number }) {
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify({sectionId,page})); } catch { /* Reading works without storage. */ }
  }, [storageKey, sectionId, page]);
  return null;
}

export function ReaderWelcome({ storageKey, title, sections }: {
  storageKey: string; title: string; sections: {id: string; title: string; href: string}[];
}) {
  const snapshot = useSyncExternalStore(subscribe, () => readPosition(storageKey), serverSnapshot);
  let resume: (typeof sections)[number] | undefined;
  let page = 1;
  try {
    const saved = snapshot ? JSON.parse(snapshot) : null;
    resume = sections.find(section => section.id === saved?.sectionId);
    if (Number.isSafeInteger(saved?.page) && saved.page > 0 && saved.page <= 10000) page = saved.page;
  } catch { /* Ignore old or invalid reading positions. */ }
  const target = resume ?? sections[0];
  return <section className="reader-welcome" aria-labelledby="reader-welcome-title">
    <div className="reader-welcome-copy">
      <p className="reader-welcome-eyebrow">{resume ? "از همان‌جا که مانده بودی" : "هر بار، دریچه‌ای به یک داستان"}</p>
      <h2 id="reader-welcome-title">{resume ? "ادامهٔ خواندن" : "وقتِ خواندن است"}</h2>
      <p className="reader-welcome-description">{resume ? `دوباره به ${title} برگرد؛ آخرین بخشی که باز کردی اینجا منتظر توست.` : `سفر در ${title} را از آغاز شروع کن یا بخش دلخواهت را از فهرست پیدا کن.`}</p>
      {target ? <div className="reader-welcome-destination"><BookOpen size={18} strokeWidth={1.4} aria-hidden="true" /><span><small>{resume ? "آخرین بخش مطالعه‌شده" : "نخستین برگ"}</small><strong>{target.title}</strong></span></div> : null}
      {target ? <Link className="home-button home-primary" href={`${target.href}${resume && page>1 ? `${target.href.includes("?")?"&":"?"}page=${page}` : ""}`}>{resume ? "ادامهٔ مطالعه" : "شروع مطالعه"}<ArrowLeft size={17} aria-hidden="true" /></Link> : null}
      {resume ? <p className="reader-welcome-device-note">جای مطالعه در همین مرورگر ذخیره می‌شود.</p> : null}
    </div>
    <div className="reader-welcome-art"><span aria-hidden="true" /><Image src="/classics/artwork/reader-journey.webp" alt="تصویر سنگی اختصاصی کتاب شاهنامه، مسیر داستان و سیمرغ" fill sizes="(max-width:700px) 75vw, 380px" /></div>
  </section>;
}
