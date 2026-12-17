"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SectionContent } from "@/lib/classics/text/section-content";

export function SectionContentEditor({ sectionId, initial, blocks, characters, stories }: {
  sectionId: string; initial: SectionContent;
  blocks: { blockId: string; label: string; body: string }[];
  characters: { id: string; name: string }[]; stories: { slug: string; title: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(initial);
  const [meanings, setMeanings] = useState(blocks);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function upload(file: File | undefined, kind: "banner" | "illustrations") {
    if (!file) return;
    setBusy(true); setMessage("");
    try {
      const body = new FormData(); body.append("file", file); body.append("folder", "settings");
      const response = await fetch("/api/upload/image", { method: "POST", body });
      const data = await response.json();
      if (!response.ok || !data.url) throw Error(data.error || "آپلود انجام نشد");
      setContent(value => ({ ...value, [kind]: kind === "banner" ? data.url : [...value.illustrations, data.url].slice(0, 6) }));
    } catch (error) { setMessage(error instanceof Error ? error.message : "آپلود ناموفق بود"); }
    finally { setBusy(false); }
  }
  async function save() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/classics/section-content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sectionId, content, meanings: meanings.map(({blockId,body}) => ({blockId,body})) }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "ذخیره انجام نشد");
      setContent(data.saved); setMessage("ذخیره شد"); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "ذخیره ناموفق بود"); }
    finally { setBusy(false); }
  }
  return <div className="section-editor">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>ویرایش محتوای این بخش</button>
    {open ? <fieldset disabled={busy}>
      <label>روایت روان این بخش<textarea rows={7} value={content.narrative} onChange={e => setContent({...content,narrative:e.target.value})} /></label>
      <label>اتصال به روایت موجود<select value={content.storySlug} onChange={e => setContent({...content,storySlug:e.target.value})}><option value="">بدون اتصال</option>{stories.map(story => <option key={story.slug} value={story.slug}>{story.title}</option>)}</select></label>
      <p>اگر روایت اختصاصی خالی باشد، معرفی روایت متصل نمایش داده می‌شود.</p>
      <label>نشانی بنر<input value={content.banner} onChange={e => setContent({...content,banner:e.target.value})} /></label>
      <label>زیرنویس ادبی بنر<input value={content.bannerCaption ?? ""} onChange={e => setContent({...content,bannerCaption:e.target.value})} /></label>
      <label>آپلود بنر<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { void upload(e.target.files?.[0],"banner"); e.target.value=""; }} /></label>
      <label>تصویرسازی‌ها؛ هر نشانی در یک سطر<textarea value={content.illustrations.join("\n")} onChange={e => setContent({...content,illustrations:e.target.value.split("\n").filter(Boolean)})} /></label>
      <label>تصاویر هر حالت مطالعه (JSON اختیاری)<textarea rows={5} value={JSON.stringify(content.imagesByMode, null, 2)} onChange={e => { try { setContent({...content,imagesByMode:JSON.parse(e.target.value)}); } catch { /* Keep the last valid mapping while JSON is being edited. */ } }} /></label>
      <label>افزودن تصویرسازی<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { void upload(e.target.files?.[0],"illustrations"); e.target.value=""; }} /></label>
      <div className="section-character-options"><strong>شخصیت‌های مرتبط</strong>{characters.map(character => <label key={character.id}><input type="checkbox" checked={content.characterIds.includes(character.id)} onChange={e => setContent({...content,characterIds:e.target.checked?[...content.characterIds,character.id]:content.characterIds.filter(id => id!==character.id)})} />{character.name}</label>)}</div>
      {meanings.length ? <details><summary>ویرایش معنی ابیات این صفحه</summary>{meanings.map((meaning,index) => <label key={meaning.blockId}>{meaning.label}<textarea rows={3} value={meaning.body} onChange={e => setMeanings(items => items.map((item,i) => i===index?{...item,body:e.target.value}:item))} /></label>)}</details> : null}
      <button type="button" onClick={() => void save()}>{busy ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}</button>
    </fieldset> : null}
    {message ? <p role="status">{message}</p> : null}
  </div>;
}
