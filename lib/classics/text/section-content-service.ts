import "server-only";
import { randomUUID } from "node:crypto";
import { pool } from "@/db";
import { RequestError } from "@/lib/api/request";
import { sectionContentInput, sectionContentSchema } from "./section-content";
import type { z } from "zod";

export async function saveSectionContent(input: z.infer<typeof sectionContentInput>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const row = (await client.query("SELECT metadata,work_id FROM classics.work_sections WHERE id=$1 FOR UPDATE", [input.sectionId])).rows[0];
    if (!row) throw new RequestError("بخش پیدا نشد", 404);
    const current = sectionContentSchema.parse(row.metadata?.reader ?? {});
    if (current.revision !== input.content.revision) throw new RequestError("این بخش تغییر کرده؛ صفحه را تازه کنید.", 409);
    const blockIds = input.meanings.map(m => m.blockId);
    const blocks = await client.query("SELECT id FROM classics.original_text_blocks WHERE section_id=$1 AND id=ANY($2::text[])", [input.sectionId, blockIds]);
    if (blocks.rowCount !== blockIds.length) throw new RequestError("بیت به این بخش تعلق ندارد", 422);
    const characters = await client.query("SELECT id FROM classics.characters WHERE id=ANY($1::text[]) AND work_id=$2", [input.content.characterIds,row.work_id]);
    if (characters.rowCount !== new Set(input.content.characterIds).size) throw new RequestError("شخصیت نامعتبر است", 422);
    if (input.content.storySlug && !(await client.query("SELECT id FROM classics.stories WHERE slug=$1 AND status='published' AND work_id=$2", [input.content.storySlug,row.work_id])).rowCount)
      throw new RequestError("روایت منتشرشده پیدا نشد", 422);
    const saved = { ...input.content, revision: randomUUID() };
    await client.query("UPDATE classics.work_sections SET metadata=jsonb_set(metadata,'{reader}',$2::jsonb),updated_at=now() WHERE id=$1", [input.sectionId, JSON.stringify(saved)]);
    await client.query("DELETE FROM classics.text_block_annotations WHERE text_block_id=ANY($1::text[]) AND annotation_type='meaning'", [blockIds]);
    for (const meaning of input.meanings) if (meaning.body.trim()) await client.query("INSERT INTO classics.text_block_annotations(id,text_block_id,annotation_type,body) VALUES($1,$2,'meaning',$3)", [randomUUID(), meaning.blockId, meaning.body.trim()]);
    await client.query("COMMIT");
    return saved;
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}
