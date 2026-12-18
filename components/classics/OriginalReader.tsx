"use client";
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";

import { SlidersHorizontal, ChevronDown, RotateCcw } from "lucide-react";
import { SITE_FONT_OPTIONS, siteFontStack } from "@/lib/settings/fonts";
import { defaultSizes, readerSizes, resetReaderSettings, savedSizes, useReaderSizeKey } from "./reading-mode/reader-size";

const defaults = { ...defaultSizes, spacing: 2.5, width: 900, numbers: true, theme: "system", font: "site" };
export function OriginalReader({ children }: { children: ReactNode }) {
  const id = useId();
  const [settings, setSettings] = useState(defaults);
  const sizeKey = useReaderSizeKey();
  const fontSize = settings[sizeKey];
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("classics-reading") || "null");
      if (saved) setSettings({
        ...savedSizes(saved),
        spacing: [2, 2.5, 3].includes(saved.spacing) ? saved.spacing : 2.5,
        width: [680, 900, 1100].includes(saved.width) ? saved.width : 900,
        numbers: typeof saved.numbers === "boolean" ? saved.numbers : true,
        theme: ["system", "light", "dark", "paper"].includes(saved.theme) ? saved.theme : "system",
        font: SITE_FONT_OPTIONS.some(font => font.value === saved.font) ? saved.font : "site",
      });
    } catch { /* Storage is optional. */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) { try { localStorage.setItem("classics-reading", JSON.stringify(settings)); } catch { /* Storage is optional. */ } } }, [settings, ready]);
  return <div className="original-reader" data-reading-theme={settings.theme} data-numbers={settings.numbers}>
    <details className="reading-settings"><summary><span><SlidersHorizontal size={17} aria-hidden="true" />تنظیمات مطالعه</span><ChevronDown size={16} aria-hidden="true" /></summary>
      <div className="reading-preferences">
        <div className="reading-preferences-heading"><p>مطالعه به سلیقهٔ تو<span>تنظیمات دلخواهت برای این مرورگر ذخیره می‌شود.</span></p><button type="button" onClick={() => setSettings(resetReaderSettings(defaults, settings, sizeKey))}><RotateCcw size={14} aria-hidden="true" />بازنشانی</button></div>
        <div className="reading-controls">
          <label htmlFor={`${id}-font`}>فونت متن<select aria-label="فونت متن" id={`${id}-font`} value={settings.font} onChange={e => setSettings({...settings,font:e.target.value})}><option value="site">فونت سایت</option>{SITE_FONT_OPTIONS.map(font=><option key={font.value} value={font.value}>{font.label}</option>)}</select></label>
          <fieldset className="reading-size-options"><legend>اندازهٔ قلم</legend><div>{readerSizes.map(size=><button type="button" key={size} aria-label={`اندازهٔ قلم ${size}`} aria-pressed={fontSize===size} onClick={()=>setSettings({...settings,[sizeKey]:size})}>{size.toLocaleString("fa-IR")}</button>)}</div></fieldset>
          <label htmlFor={`${id}-spacing`}>فاصلهٔ سطرها<select aria-label="فاصلهٔ سطرها" id={`${id}-spacing`} value={settings.spacing} onChange={e=>setSettings({...settings,spacing:Number(e.target.value)})}><option value={2}>فشرده</option><option value={2.5}>متعادل</option><option value={3}>باز</option></select></label>
          <label htmlFor={`${id}-width`}>پهنای متن<select aria-label="پهنای متن" id={`${id}-width`} value={settings.width} onChange={e=>setSettings({...settings,width:Number(e.target.value)})}><option value={680}>باریک</option><option value={900}>معمول</option><option value={1100}>گسترده</option></select></label>
          <label htmlFor={`${id}-theme`}>رنگ زمینه<select aria-label="رنگ زمینه" id={`${id}-theme`} value={settings.theme} onChange={e=>setSettings({...settings,theme:e.target.value})}><option value="system">پوستهٔ سایت</option><option value="light">روشن</option><option value="dark">تیره</option><option value="paper">کاغذ گرم</option></select></label>
          <label className="reading-numbers-toggle"><span>شمارهٔ ابیات<small>نمایش شماره کنار هر بیت</small></span><input type="checkbox" checked={settings.numbers} onChange={e=>setSettings({...settings,numbers:e.target.checked})} /></label>
        </div>
      </div>
    </details>
    <div className="reading-text" style={{ fontSize, lineHeight: settings.spacing, "--reading-row-height": `${fontSize * settings.spacing}px`, maxWidth: settings.width, fontFamily: settings.font === "site" ? undefined : siteFontStack(settings.font), "--reader-poem-font": settings.font === "site" ? undefined : siteFontStack(settings.font) } as CSSProperties}>{children}</div>
  </div>;
}
