import { z } from "zod";

const image = z.string().max(2048).refine(value => {
  if (!value) return true;
  if (/^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020]/.test(value)) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
}, "نشانی تصویر معتبر نیست");
const readingImage = z.object({ src: image.refine(Boolean, "نشانی تصویر الزامی است"), title: z.string().max(120).optional(), caption: z.string().max(240).optional() });
export const sectionContentSchema = z.object({
  narrative: z.string().max(30000).default(""),
  summary: z.string().max(30000).optional(),
  storySlug: z.string().max(200).default(""),
  characterIds: z.array(z.string().min(1).max(200)).max(50).default([]),
  banner: image.default(""),
  bannerCaption: z.string().max(240).optional(),
  illustrations: z.array(image).max(6).default([]),
  imagesByMode: z.object({ original: readingImage.optional(), narrative: readingImage.optional(), summary: readingImage.optional() }).default({}),
  revision: z.string().uuid().nullable().default(null),
});
export type SectionContent = z.infer<typeof sectionContentSchema>;
export const sectionContentInput = z.object({
  sectionId: z.string().min(1).max(250),
  content: sectionContentSchema,
  meanings: z.array(z.object({ blockId: z.string().min(1).max(250), body: z.string().max(4000) })).max(200),
}).superRefine((input, ctx) => {
  if (new Set(input.meanings.map(m => m.blockId)).size !== input.meanings.length)
    ctx.addIssue({ code: "custom", message: "شناسهٔ بیت تکراری است" });
});
