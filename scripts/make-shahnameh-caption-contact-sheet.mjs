import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const from = Math.max(1, Number(process.argv[2] || 1));
const count = Math.min(50, Math.max(1, Number(process.argv[3] || 25)));
const width = 320, height = 180, labelHeight = 30, columns = 5;
const root = process.cwd();
const context = JSON.parse(await fs.readFile(path.join(root, "artifacts/shahnameh-caption-work/section-context.json"), "utf8"));
const entries = context.slice(from - 1, from - 1 + count);
const tiles = await Promise.all(entries.map(async (entry, i) => {
  const imagePath = path.join(root, "public", entry.image.replace(/^\//, ""));
  const image = await sharp(imagePath).resize(width, height, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
  const label = Buffer.from(`<svg width="${width}" height="${labelHeight}"><rect width="100%" height="100%" fill="#111"/><text x="12" y="21" fill="#fff" font-size="16" font-family="Arial">#${entry.index}${entry.title ? ` · ${entry.title.slice(0, 34)}` : ""}</text></svg>`);
  return { input: await sharp({ create: { width, height: height + labelHeight, channels: 4, background: "#111" } }).composite([{ input: image, top: 0, left: 0 }, { input: label, top: height, left: 0 }]).png().toBuffer(), left: (i % columns) * width, top: Math.floor(i / columns) * (height + labelHeight) };
}));
const rows = Math.ceil(entries.length / columns), out = path.join(root, `artifacts/shahnameh-caption-work/batch-${String(from).padStart(3, "0")}.jpg`);
await sharp({ create: { width: columns * width, height: rows * (height + labelHeight), channels: 3, background: "#222" } }).composite(tiles).jpeg({ quality: 88 }).toFile(out);
console.log(out);
