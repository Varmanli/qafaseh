import fs from "node:fs/promises";

const from = Number(process.argv[2]);
const captions = process.argv.slice(3);
if (!Number.isInteger(from) || captions.length === 0) throw new Error("Usage: node scripts/save-shahnameh-caption-batch.mjs <from> <caption...>");
const root = process.cwd();
const context = JSON.parse(await fs.readFile(`${root}/artifacts/shahnameh-caption-work/section-context.json`, "utf8"));
const manifestPath = `${root}/lib/classics/text/section-banner-captions.json`;
const progressPath = `${root}/docs/shahnameh-caption-progress.json`;
const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
const progress = JSON.parse(await fs.readFile(progressPath, "utf8"));
for (let i = 0; i < captions.length; i++) {
  const entry = context[from - 1 + i];
  if (!entry) throw new Error(`No image at index ${from + i}`);
  manifest.captions[entry.id] = captions[i].trim();
}
const total = Object.keys(manifest.captions).length;
progress.completed = total;
progress.remaining = progress.totalImages - total;
progress.visuallyReviewed = Math.max(progress.visuallyReviewed, from + captions.length - 1);
progress.lastCompletedImage = Math.max(progress.lastCompletedImage, from + captions.length - 1);
progress.batches.push({ from, to: from + captions.length - 1, captionCount: captions.length, status: "complete", visualReview: `artifacts/shahnameh-caption-work/batch-${String(from).padStart(3, "0")}.jpg`, textEvidence: `docs/shahnameh-editorial-progress.json (section title and story summary; items ${from}–${from + captions.length - 1})` });
await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
await fs.writeFile(progressPath, `${JSON.stringify(progress, null, 2)}\n`);
console.log(`Saved ${captions.length} captions; total ${total}/${progress.totalImages}`);
