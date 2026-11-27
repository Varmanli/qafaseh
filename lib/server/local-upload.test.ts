import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { test } from "node:test";

import { copyImageInLocal, headImageInLocal, deleteImageFromLocal, UPLOAD_ROOT, uploadImageToLocal } from "@/lib/server/local-upload";

test("local upload creates its nested directory and returns a Next.js public URL", async () => {
  const key = `blog/test-${crypto.randomUUID()}.png`;
  const copyKey=key.replace(".png","-copy.png");
  const result = await uploadImageToLocal({
    buffer: Buffer.from("test-image"),
    contentType: "image/png",
    filename: "ignored.png",
    folder: "blog",
    objectKey: key,
    metadata: { world: "ferdowsi" },
  });

  try {
    const original=await headImageInLocal(key);
    assert.deepEqual(original?.metadata,{world:"ferdowsi"});
    await copyImageInLocal(key,copyKey);
    const copied=await headImageInLocal(copyKey);
    assert.equal(copied?.sizeBytes,original?.sizeBytes);
    assert.deepEqual(copied?.metadata,original?.metadata);
    assert.equal(result.key, key);
    assert.equal(result.url, `/uploads/${key}`);
    await access(`${UPLOAD_ROOT}\\${key.replaceAll("/", "\\")}`);
  } finally {
    await deleteImageFromLocal(key);
    await deleteImageFromLocal(copyKey);
  }
});
