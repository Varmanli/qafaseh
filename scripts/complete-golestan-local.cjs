const fs = require("node:fs");
const crypto = require("node:crypto");
const sharp = require("sharp");

const end = Number(process.argv[2]);
const mapFile = process.argv[3];
if (!Number.isInteger(end) || end < 221 || end > 290 || !mapFile) {
  throw new Error("Provide the last section number and the image map path.");
}
const full = JSON.parse(fs.readFileSync(".local-upload-metadata/classics-text/d275703c5b535a39ccc5e62718d5b560ad3d7ad4/golestan/source.json", "utf8"));
const manifestPath = "lib/classics/golestan/sample-source.json";
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const images = JSON.parse(fs.readFileSync(mapFile, "utf8"));
async function complete() {
  for (const [number, file] of Object.entries(images)) {
    const target = "public/classics/artwork/golestan-stories/hikayat-" + number + ".webp";
    await sharp(file).resize(1920, 960, { fit: "cover", position: "attention" })
      .webp({ quality: 84, effort: 6 }).toFile(target);
  }
  const sections = full.sections.filter((section) => section.sourceId.startsWith("poem:")).slice(1, end + 1);
  for (let n = 221; n <= end; n++) {
    if (!fs.existsSync("public/classics/artwork/golestan-stories/hikayat-" + n + ".webp")) {
      throw new Error("Missing image " + n);
    }
  }
  manifest.sections = sections;
  manifest.sampleChecksum = crypto.createHash("sha256").update(JSON.stringify(sections)).digest("hex");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log("Published locally: " + end + " sections");
}
complete().catch((error) => { console.error(error); process.exitCode = 1; });
