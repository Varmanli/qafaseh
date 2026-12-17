import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import sourceManifest from "./sample-source.json";
import { GOLESTAN_FIRST_BAB_SAMPLE, GOLESTAN_READING_ORDER } from "./sample";

test("the Golestan reading order preserves the complete pinned edition and editorial fields", async () => {
  assert.equal(sourceManifest.revision, "d275703c5b535a39ccc5e62718d5b560ad3d7ad4");
  assert.equal(
    sourceManifest.sampleChecksum,
    createHash("sha256").update(JSON.stringify(sourceManifest.sections)).digest("hex"),
  );
  assert.equal(sourceManifest.fullSectionCount, 300);
  assert.equal(sourceManifest.fullBlockCount, 1992);
  assert.equal(
    sourceManifest.fullEditionChecksum,
    "5ecdcda58d05df5725056ae6e680c58ad7bbc97df057dc9f969af7cb8c6f4daf",
  );
  assert.deepEqual(
    GOLESTAN_FIRST_BAB_SAMPLE.map((story) => story.source.sourceId),
    sourceManifest.sections.map((section) => section.sourceId),
  );
  assert.deepEqual(
    GOLESTAN_FIRST_BAB_SAMPLE.map((story) => story.source.blocks.length),
    sourceManifest.sections.map((section) => section.blocks.length),
  );

  const allBlocks = GOLESTAN_FIRST_BAB_SAMPLE.flatMap((story) => story.source.blocks);
  assert.equal(allBlocks.length, sourceManifest.sections.reduce((sum, section) => sum + section.blocks.length, 0));
  assert.equal(new Set(allBlocks.map((block) => block.sourceId)).size, 1872);
  assert.equal(GOLESTAN_READING_ORDER.length, 291);
  const completeBlocks = GOLESTAN_READING_ORDER.flatMap((story) => story.source.blocks);
  assert.equal(completeBlocks.length, sourceManifest.fullBlockCount);
  assert.equal(new Set(completeBlocks.map((block) => block.sourceId)).size, sourceManifest.fullBlockCount);

  for (const story of GOLESTAN_READING_ORDER) {
    assert.ok(story.title.length > 0);
    assert.ok(story.summary.length > 0);
    assert.ok(story.narrative.length >= 1);
    assert.ok(story.glossary.length >= 4, story.slug + ": missing glossary");
    assert.ok(story.imageCaption.length > 15);

    const sourceIds = new Set(story.source.blocks.map((block) => block.sourceId));
    const explained = new Set(story.explanations.flatMap((entry) => entry.sourceIds));
    for (const block of story.source.blocks.filter((item) => item.kind === "couplet")) {
      assert.ok(explained.has(block.sourceId), story.slug + ": missing meaning for " + block.sourceId);
    }
    for (const note of story.arabicNotes) {
      assert.ok(sourceIds.has(note.sourceId), story.slug + ": missing Arabic source block");
      const block = story.source.blocks.find((item) => item.sourceId === note.sourceId)!;
      const original = [block.first, block.second, block.body].filter(Boolean).join(" ");
      assert.ok(original.includes(note.phrase), story.slug + ": Arabic phrase differs from source");
    }

    const imagePath = path.join(process.cwd(), "public", story.image.slice(1));
    const image = await readFile(imagePath);
    const metadata = await sharp(image).metadata();
    assert.equal(metadata.format, "webp", story.slug);
    assert.equal(metadata.width, 1920, story.slug);
    assert.equal(metadata.height, 960, story.slug);
    assert.ok(image.byteLength < 600_000, story.slug + ": image exceeds target size");
  }

  const imageHashes = await Promise.all(
    GOLESTAN_READING_ORDER.map(async (story) =>
      createHash("sha256")
        .update(await readFile(path.join(process.cwd(), "public", story.image.slice(1))))
        .digest("hex"),
    ),
  );
  assert.equal(new Set(imageHashes).size, 291);
});
