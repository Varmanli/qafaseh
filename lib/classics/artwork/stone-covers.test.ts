import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import sharp from "sharp";
import { getStoneBookCoverSrc } from "./book-covers";
import { CLASSICAL_WORKS } from "@/lib/classics/catalog";

test("every catalog work has a distinct, valid portrait stone cover", async () => {
  const hashes = new Set<string>();
  for (const work of CLASSICAL_WORKS) {
    const buffer = await readFile(path.join(process.cwd(),"public",getStoneBookCoverSrc(work.slug)));
    const metadata = await sharp(buffer).metadata();
    assert.equal(metadata.format,"webp",work.slug);
    assert.ok((metadata.width ?? 0) >= 640,work.slug);
    assert.ok(Math.abs((metadata.width ?? 0) / (metadata.height ?? 1) - 2/3) < 0.02,work.slug);
    const hash = createHash("sha256").update(buffer).digest("hex");
    assert.equal(hashes.has(hash),false,`Duplicate cover: ${work.slug}`);
    hashes.add(hash);
  }
  assert.equal(hashes.size,CLASSICAL_WORKS.length);
});
