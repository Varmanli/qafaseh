"use client";

import { useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { normalizeLiteraryText } from "@/lib/classics/text/normalize";
import type { ReaderSection } from "@/lib/classics/text/reading-mode";
import { SITE_FONT_OPTIONS } from "@/lib/settings/fonts";
import { defaultSizes, readerSizes, resetReaderSettings, savedSizes, useReaderSizeKey } from "./reader-size";

const spacings = [1.75, 2, 2.5, 3];
const widths = [560, 700, 900, 1100];
const themes = ["system", "light", "dark", "paper"] as const;
export const defaultSettings = { ...defaultSizes, spacing: 2.5, width: 700, theme: "system", font: "site", numbers: true };
export const shahnamehDefaultSettings = { ...defaultSettings, width: 1100 };
export type ReaderSettings = typeof defaultSettings;

export function validatedSettings(value: unknown, defaults: ReaderSettings = defaultSettings): ReaderSettings {
  const saved = value as Partial<ReaderSettings> | null;
  if (!saved) return defaults;
  return {
    ...savedSizes(saved),
    spacing: spacings.includes(saved.spacing ?? 0) ? saved.spacing! : defaults.spacing,
    width: widths.includes(saved.width ?? 0) ? saved.width! : defaults.width,
    theme: themes.some(theme => theme === saved.theme) ? saved.theme! : defaults.theme,
    font: SITE_FONT_OPTIONS.some(font => font.value === saved.font) ? saved.font! : defaults.font,
    numbers: typeof saved.numbers === "boolean" ? saved.numbers : defaults.numbers,
  };
}

export function ReaderPreferences({ settings, change, defaults = defaultSettings }: {
  settings: ReaderSettings;
  change: (settings: ReaderSettings) => void;
  defaults?: ReaderSettings;
}) {
  const sizeKey = useReaderSizeKey();
  const number = (value: number) => value.toLocaleString("fa-IR");
  return <div className="focus-reader-preferences">
    <label>فونت متن<select value={settings.font} onChange={event => change({ ...settings, font: event.target.value })}>
      <option value="site">فونت کتاب‌خوان</option>
      {SITE_FONT_OPTIONS.map(font => <option key={font.value} value={font.value}>{font.label}</option>)}
    </select></label>
    <label>اندازهٔ قلم<select value={settings[sizeKey]} onChange={event => change({ ...settings, [sizeKey]: Number(event.target.value) })}>
      {readerSizes.map(size => <option key={size} value={size}>{number(size)}</option>)}
    </select></label>
    <label>فاصلهٔ سطرها<select value={settings.spacing} onChange={event => change({ ...settings, spacing: Number(event.target.value) })}>
      {spacings.map(spacing => <option key={spacing} value={spacing}>{number(spacing)}</option>)}
    </select></label>
    <label>پهنای متن<select value={settings.width} onChange={event => change({ ...settings, width: Number(event.target.value) })}>
      {widths.map((width, index) => <option key={width} value={width}>{["باریک", "متعادل", "گسترده", "تمام‌عرض"][index]}</option>)}
    </select></label>
    <label>رنگ زمینه<select value={settings.theme} onChange={event => change({ ...settings, theme: event.target.value })}>
      {themes.map((theme, index) => <option key={theme} value={theme}>{["پوستهٔ سایت", "روشن", "تیره", "کاغذ گرم"][index]}</option>)}
    </select></label>
    <label className="focus-reader-check"><input type="checkbox" checked={settings.numbers} onChange={event => change({ ...settings, numbers: event.target.checked })} /> شمارهٔ ابیات</label>
    <button type="button" onClick={() => change(resetReaderSettings(defaults, settings, sizeKey))}><RotateCcw size={16} aria-hidden="true" />بازنشانی تنظیمات</button>
  </div>;
}

export function ReaderContents({ sections, active, select, close }: {
  sections: ReaderSection[];
  active: string;
  select: (section: ReaderSection) => void;
  close: () => void;
}) {
  const [query, setQuery] = useState("");
  const matches = new Set<string>();
  const parents = new Map(sections.map(section => [section.id, section.parentId]));
  const group = new Map<string | null, ReaderSection[]>();
  const term = normalizeLiteraryText(query);
  for (const section of sections) {
    const parent = section.parentId && parents.has(section.parentId) ? section.parentId : null;
    const children = group.get(parent) ?? [];
    children.push(section);
    group.set(parent, children);
    if (!term || normalizeLiteraryText(section.title).includes(term)) {
      let id: string | null | undefined = section.id;
      while (id && !matches.has(id)) {
        matches.add(id);
        id = parents.get(id);
      }
    }
  }

  function list(parent: string | null, depth: number) {
    const children = group.get(parent)?.filter(section => matches.has(section.id));
    if (!children?.length || depth > 32) return null;
    return <ul>{children.map(section => <li key={section.id}>
      <button type="button" aria-current={section.id === active ? "location" : undefined} onClick={() => select(section)}>{section.title}</button>
      {list(section.id, depth + 1)}
    </li>)}</ul>;
  }

  return <>
    <div className="focus-reader-panel-title"><h2>فهرست مطالب</h2><button type="button" aria-label="بستن فهرست" onClick={close}><X size={18} /></button></div>
    <label className="sr-only" htmlFor="focus-reader-search">جست‌وجو در فهرست</label>
    <input id="focus-reader-search" type="search" placeholder="جست‌وجو در فهرست" value={query} onChange={event => setQuery(event.target.value)} />
    <nav className="focus-reader-toc" aria-label="بخش‌های اثر">{matches.size ? list(null, 0) : <p>بخشی پیدا نشد.</p>}</nav>
  </>;
}
