import { createHash } from "node:crypto";
import { z } from "zod";

const sourceUrl = z.url().refine(value => ["http:", "https:"].includes(new URL(value).protocol) && !new URL(value).username && !new URL(value).password, "Source URL must use HTTP or HTTPS without credentials");
const block = z.object({ sourceId: z.string().min(1).max(200), kind: z.enum(["couplet", "hemistich", "paragraph"]),
  first: z.string().optional(), second: z.string().optional(), body: z.string().optional(),
  position: z.string().optional(), verseIds: z.array(z.number().int()).optional(),
}).superRefine((b, ctx) => {
  if (b.kind === "couplet" ? !b.first?.trim() || !b.second?.trim() : !b.body?.trim())
    ctx.addIssue({ code: "custom", message: "Empty or incomplete text block" });
});
export const sourceSchema = z.object({
  provider: z.string().min(1), revision: z.string().min(1), workId: z.string().min(1),
  editionId: z.string().min(1), title: z.string().min(1), sourceUrl: sourceUrl,
  editor: z.string().optional(), license: z.string().optional(), attribution: z.string().min(1),
  sections: z.array(z.object({ sourceId: z.string().min(1).max(200), parentId: z.string().nullable(),
    path: z.string().max(2048).regex(/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/), title: z.string().min(1),
    sourceUrl: sourceUrl.optional(), sourceName: z.string().optional(),
    blocks: z.array(block),
  })).min(1),
});
export type LiterarySource = z.infer<typeof sourceSchema>;
export function validateSource(input: unknown) {
  const source = sourceSchema.parse(input);
  const sections = new Map(source.sections.map(s => [s.sourceId, s]));
  const paths = new Set(source.sections.map(s => s.path));
  const ids = source.sections.flatMap(s => s.blocks.map(b => b.sourceId));
  if (sections.size !== source.sections.length || paths.size !== sections.size || new Set(ids).size !== ids.length)
    throw Error("Duplicate source identity or section path");
  for (const s of source.sections) {
    const seen = new Set([s.sourceId]); let parent = s.parentId;
    while (parent) {
      if (seen.size > 64) throw Error("Section hierarchy exceeds 64 levels");
      if (seen.has(parent) || !sections.has(parent)) throw Error("Invalid section hierarchy");
      seen.add(parent); parent = sections.get(parent)!.parentId;
    }
  }
  return source;
}
export function sourceReport(source: LiterarySource) {
  const blocks = source.sections.flatMap(s => s.blocks);
  const couplets = blocks.filter(b => b.kind === "couplet").length;
  return { sections: source.sections.length, blocks: blocks.length, couplets,
    hemistichs: couplets * 2 + blocks.filter(b => b.kind === "hemistich").length,
    checksum: createHash("sha256").update(JSON.stringify(source.sections)).digest("hex") };
}
