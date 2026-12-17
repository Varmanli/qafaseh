"use client";

import { createContext, useContext, useEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, ArrowDown, Pencil, Plus, RotateCcw, SlidersHorizontal, Trash2, Upload, X } from "lucide-react";
import toast from "react-hot-toast";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { HomeCustomization, HomeField, HomeLink, HomeSlide, HomeValue, HomeRegion, SavedHomeRegion } from "@/lib/classics/home-customization";

import { homeSlides } from "@/lib/classics/home-customization";

type CustomizationContext = {
  enabled: boolean;
  toggle: () => void;
  config: HomeCustomization;
  definitions: Record<string, HomeRegion>;
};
const Context = createContext<CustomizationContext | null>(null);
export function HomeCustomizationProvider({ children, isAdmin, config, definitions }: {
  children: ReactNode; isAdmin: boolean; config: HomeCustomization; definitions: Record<string, HomeRegion>;
}) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (isAdmin) {
      try { setEnabled(sessionStorage.getItem("classics-customize") === "on"); } catch { /* Storage is optional. */ }
    }
  }, [isAdmin]);
  function toggle() {
    const next = !enabled;
    setEnabled(next);
    try { sessionStorage.setItem("classics-customize", next ? "on" : "off"); } catch { /* Storage is optional. */ }
  }
  return <Context.Provider value={{ enabled: isAdmin && enabled, toggle, config, definitions: isAdmin ? definitions : {} }}>{children}</Context.Provider>;
}

export function useHomeEditing() { return useContext(Context)?.enabled ?? false; }

export function HomeCustomizationMenuItem({ onSelect }: { onSelect: () => void }) {
  const context = useContext(Context);
  if (!context || !Object.keys(context.definitions).length) return null;
  return <button type="button" role="menuitemcheckbox" aria-checked={context.enabled}
    onClick={() => { context.toggle(); onSelect(); }}
    className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-right text-xs font-bold text-primary hover:bg-primary/10">
    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10"><SlidersHorizontal className="size-3.5" /></span>
    <span className="flex-1">سفارشی‌سازی صفحه</span>
    <span className="text-[10px]">{context.enabled ? "فعال" : "غیرفعال"}</span>
  </button>;
}

export function EditableHomeRegion({ region, children, as: Tag = "section", className = "", ...props }: {
  region: string; children: ReactNode; as?: "section" | "nav" | "header" | "footer"; className?: string;
  id?: string; "aria-label"?: string; "aria-labelledby"?: string;
}) {
  const context = useContext(Context);
  const [open, setOpen] = useState(false);
  const definition = context?.definitions[region];
  const saved = context?.config[region];
  const hidden = saved?.hidden ?? false;
  if (hidden && !context?.enabled) return null;
  return <Tag {...props} className={`${className}${context?.enabled ? " home-edit-region" : ""}${hidden ? " home-edit-hidden" : ""}`} data-home-region={region}>
    {context?.enabled && definition ? <>
      <div className="home-edit-toolbar">
        <button type="button" onClick={() => setOpen(true)} aria-label={`ویرایش ${definition.title}`}><Pencil size={14} />{definition.title}{hidden ? " (حذف‌شده)" : ""}</button>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="home-edit-dialog max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogTitle>ویرایش {definition.title}</DialogTitle>
          <DialogDescription>تغییرات پس از ذخیره برای همهٔ بازدیدکنندگان نمایش داده می‌شود.</DialogDescription>
          <RegionEditor key={saved?.revision ?? "default"} region={region} definition={definition} saved={saved} onClose={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </> : null}
    {hidden ? <p className="home-edit-hidden-label">این بخش حذف شده است؛ از ویرایش می‌توانید آن را بازگردانید.</p> : children}
  </Tag>;
}

function RegionEditor({ region, definition, saved, onClose }: {
  region: string; definition: HomeRegion; saved?: SavedHomeRegion; onClose: () => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, HomeValue>>(() => Object.fromEntries(definition.fields.map(f => [f.key, f.type === "slides" ? homeSlides(saved ? { [region]: saved } : {}, region) : saved?.values[f.key] ?? f.value])));
  const [hidden, setHidden] = useState(saved?.hidden ?? false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState("");
  function change(key: string, value: HomeValue) { setValues(previous => ({ ...previous, [key]: value })); }
  async function upload(field: HomeField, file?: File, onUploaded?: (url: string) => void) {
    if (!file) return;
    setUploading(field.key); setError("");
    try {
      const body = new FormData(); body.append("file", file); body.append("folder", "settings");
      const response = await fetch("/api/upload/image", { method: "POST", body });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "آپلود انجام نشد");
      if (onUploaded) onUploaded(data.url); else change(field.key, data.url);
    } catch (err) { setError(err instanceof Error ? err.message : "آپلود انجام نشد"); }
    finally { setUploading(null); }
  }
  async function save() {
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/admin/classics/home", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ region, revision: saved?.revision ?? null, hidden, values }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ذخیره انجام نشد");
      startTransition(() => router.refresh());
      toast.success("تغییرات ذخیره شد"); onClose();
    } catch (err) { setError(err instanceof Error ? err.message : "ذخیره انجام نشد"); }
    finally { setSaving(false); }
  }
  return <form onSubmit={event => { event.preventDefault(); void save(); }} className="home-edit-form">
    <fieldset disabled={saving || refreshing || uploading !== null}>
      {definition.fields.filter(field => !["hero", "featured"].includes(region) || ["slides", "autoplay", "interval"].includes(field.key)).map(field => <div className="home-edit-field" key={field.key}>
        {field.type === "slides" ? <SlideFields showEyebrow={region === "hero"} slides={values[field.key] as HomeSlide[]} onChange={slides => change(field.key, slides)} onUpload={(file, onUploaded) => { void upload(field, file, onUploaded); }} /> : field.type === "toggle" ? <label className="home-edit-remove"><input type="checkbox" checked={values[field.key] === "on"} onChange={e => change(field.key, e.target.checked ? "on" : "off")} />{field.label}</label> : field.type === "number" ? <><label htmlFor={`home-${region}-${field.key}`}>{field.label}</label><input id={`home-${region}-${field.key}`} type="number" min={3} max={30} value={values[field.key] as string} onChange={e => change(field.key, e.target.value)} /></> : field.type === "links" ? <>
          <p className="home-edit-label">{field.label}</p>
          {(values[field.key] as HomeLink[]).map((link, index) => <div className="home-edit-link" key={index}>
            <input aria-label={`${field.label} — عنوان ${index + 1}`} placeholder="عنوان" value={link.label} maxLength={150} required onChange={e => change(field.key, (values[field.key] as HomeLink[]).map((item, i) => i === index ? { ...item, label: e.target.value } : item))} />
            <input dir="ltr" aria-label={`${field.label} — نشانی ${index + 1}`} placeholder="/classics/..." value={link.href} maxLength={2048} required onChange={e => change(field.key, (values[field.key] as HomeLink[]).map((item, i) => i === index ? { ...item, href: e.target.value } : item))} />
            <button type="button" aria-label={`حذف ${link.label || "لینک"}`} onClick={() => change(field.key, (values[field.key] as HomeLink[]).filter((_, i) => i !== index))}><X size={16} /></button>
          </div>)}
          <button type="button" className="home-edit-add" disabled={(values[field.key] as HomeLink[]).length >= (field.key === "bottomMenu" ? 6 : 30)} onClick={() => change(field.key, [...values[field.key] as HomeLink[], { label: "", href: "/classics" }])}><Plus size={14} />افزودن لینک</button>
        </> : <>
          <label htmlFor={`home-${region}-${field.key}`}>{field.label}</label>
          {field.type === "text" ? <textarea id={`home-${region}-${field.key}`} rows={2} value={values[field.key] as string} maxLength={5000} onChange={e => change(field.key, e.target.value)} /> : <input id={`home-${region}-${field.key}`} dir="ltr" value={values[field.key] as string} maxLength={2048} onChange={e => change(field.key, e.target.value)} />}
          {field.type === "image" ? <label className="home-edit-upload"><Upload size={14} />{uploading === field.key ? "در حال آپلود..." : "انتخاب تصویر (JPG، PNG، WEBP؛ تا ۱ مگابایت)"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { void upload(field, e.target.files?.[0]); e.target.value = ""; }} /></label> : null}
        </>}
      </div>)}
      {definition.removable ? <label className="home-edit-remove"><input type="checkbox" checked={hidden} onChange={e => setHidden(e.target.checked)} /><Trash2 size={16} />حذف این بخش از صفحه (قابل بازگرداندن)</label> : null}
      <div className="home-edit-actions">
        <button type="submit" className="home-edit-save">{saving || refreshing ? "در حال ذخیره..." : "ذخیره تغییرات"}</button>
        <button type="button" onClick={onClose}>انصراف</button>
        <button type="button" onClick={() => { setValues(Object.fromEntries(definition.fields.map(f => [f.key, f.value]))); setHidden(false); }}><RotateCcw size={14} />مقادیر اولیه</button>
      </div>
    </fieldset>
    {error ? <p role="alert" className="text-sm text-rose-500">{error}</p> : null}
  </form>;
}

function SlideFields({ slides, onChange, onUpload, showEyebrow }: { showEyebrow: boolean; slides: HomeSlide[]; onChange: (slides: HomeSlide[]) => void; onUpload: (file: File, onUploaded: (url: string) => void) => void }) {
  function update(index: number, patch: Partial<HomeSlide>) { onChange(slides.map((slide, i) => i === index ? { ...slide, ...patch } : slide)); }
  function move(index: number, direction: number) {
    const next = [...slides];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    onChange(next);
  }
  return <div className="home-slide-fields">
    {slides.map((slide, index) => <details key={index} className="home-slide-editor" open={index === 0 ? true : undefined}>
      <summary>اسلاید {index + 1} — {slide.title || "اسلاید جدید"}</summary>
      <div className="home-slide-editor-body">
        {([ ["title", "عنوان"], ["eyebrow", "روتیتر"], ["description", "توضیحات"], ["image", "نشانی تصویر"], ["alt", "توضیح تصویر"] ] as const).filter(([key]) => showEyebrow || key !== "eyebrow").map(([key, label]) => <label className="home-edit-field" key={key}>{label}
          {key === "description" ? <textarea aria-label={`اسلاید ${index + 1} — ${label}`} value={slide[key]} maxLength={5000} onChange={e => update(index, { [key]: e.target.value })} /> : <input aria-label={`اسلاید ${index + 1} — ${label}`} value={slide[key]} dir={key === "image" ? "ltr" : undefined} required={key === "title"} maxLength={key === "title" ? 300 : key === "eyebrow" ? 150 : key === "alt" ? 500 : 2048} onChange={e => update(index, { [key]: e.target.value })} />}
        </label>)}
        <label className="home-edit-upload"><Upload size={14} />آپلود تصویر (تا ۱ مگابایت)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const file = e.target.files?.[0]; if (file) onUpload(file, url => update(index, { image: url })); e.target.value = ""; }} /></label>
        <p className="home-edit-label">دکمه‌های اسلاید</p>
        {slide.actions.map((action, actionIndex) => <div className="home-edit-link" key={actionIndex}>
          <input aria-label={`اسلاید ${index + 1} — متن دکمه ${actionIndex + 1}`} value={action.label} placeholder="متن دکمه" required maxLength={150} onChange={e => update(index, { actions: slide.actions.map((item, i) => i === actionIndex ? { ...item, label: e.target.value } : item) })} />
          <input aria-label={`اسلاید ${index + 1} — لینک دکمه ${actionIndex + 1}`} value={action.href} placeholder="/classics/..." dir="ltr" required maxLength={2048} onChange={e => update(index, { actions: slide.actions.map((item, i) => i === actionIndex ? { ...item, href: e.target.value } : item) })} />
          <button type="button" aria-label={`حذف دکمه ${actionIndex + 1} اسلاید ${index + 1}`} onClick={() => update(index, { actions: slide.actions.filter((_, i) => i !== actionIndex) })}><X size={16} /></button>
        </div>)}
        {slide.actions.length < 2 ? <button type="button" className="home-edit-add" onClick={() => update(index, { actions: [...slide.actions, { label: "", href: "/classics/works" }] })}><Plus size={14} />افزودن دکمه</button> : null}
        <div className="home-edit-actions">
          <button type="button" aria-label={`بالا بردن اسلاید ${index + 1}`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={14} /></button>
          <button type="button" aria-label={`پایین بردن اسلاید ${index + 1}`} disabled={index === slides.length - 1} onClick={() => move(index, 1)}><ArrowDown size={14} /></button>
          <button type="button" disabled={slides.length === 1} onClick={() => onChange(slides.filter((_, i) => i !== index))}><Trash2 size={14} />حذف اسلاید {index + 1}</button>
        </div>
      </div>
    </details>)}
    <button type="button" className="home-edit-add" disabled={slides.length >= 12} onClick={() => onChange([...slides, { title: "اسلاید جدید", description: "", image: "", alt: "", eyebrow: "", actions: [] }])}><Plus size={14} />افزودن اسلاید</button>
  </div>;
}
