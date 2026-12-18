import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(await fs.readFile(path.join(root, "lib/classics/text/section-banners.json"), "utf8"));
const editorial = JSON.parse(await fs.readFile(path.join(root, "docs/shahnameh-editorial-progress.json"), "utf8"));
const evidence = new Map();
for (const item of await fs.readdir(path.join(root, "artifacts/shahnameh-v3-review"), { withFileTypes: true })) {
  if (!item.isDirectory() || !/^batch-\d+$/.test(item.name)) continue;
  for (const name of ["source-verses.json", "local-verses.json"]) {
    try {
      const entries = JSON.parse(await fs.readFile(path.join(root, "artifacts/shahnameh-v3-review", item.name, name), "utf8"));
      for (const entry of entries) evidence.set(entry.id, entry);
    } catch { /* Some review batches do not carry source text. */ }
  }
}
const headings = new Map(editorial.completedSections.map(section => [section.sectionId, section]));
const rows = Object.entries(manifest.sections).map(([id, image], index) => {
  const section = headings.get(id) ?? null;
  const source = evidence.get(id) ?? null;
  const verses = source?.verses;
  const text = Array.isArray(verses)
    ? verses.slice(0, 24).map(verse => [verse.hemistich_first, verse.hemistich_second, verse.body].filter(Boolean).join(" / ")).join("\n")
    : typeof verses === "string" ? verses : "";
  return { index: index + 1, id, image, title: section?.title ?? source?.title ?? "", fullPath: section?.fullPath ?? source?.full_path ?? "", textEvidence: text, hasVerseEvidence: Boolean(text) };
});
const output = path.join(root, "artifacts/shahnameh-caption-work/section-context.json");
await fs.mkdir(path.dirname(output), { recursive: true });
await fs.writeFile(output, JSON.stringify(rows, null, 2) + "\n", "utf8");
console.log(`saved ${rows.length} sections; ${rows.filter(row => row.hasVerseEvidence).length} have offline verse evidence`);
