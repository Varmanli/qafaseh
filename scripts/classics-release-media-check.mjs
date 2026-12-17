import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { hostname } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";

const env = { ...process.env };
const run = promisify(execFile);
const parent = resolve(".local-upload-metadata/classics-release");
await mkdir(parent, { recursive: true });
const area = await mkdtemp(join(parent, "media-fixture-"));
const source = join(area, "source");
const dest = join(area, "dest");
await mkdir(join(source, "classics"), { recursive: true });
await mkdir(join(source, "uploads"));
const planFile = join(area, "plan.json");
const manifest = join(area, "media.json");
const nextManifest = join(area, "media-v2.json");
await writeFile(join(source, "classics/fixture.webp"), "public-fixture");
await writeFile(join(source, "uploads/fixture.webp"), "first-version");
await writeFile(planFile, JSON.stringify({
  references: { "/classics/fixture.webp": "fixture/1", "/uploads/fixture.webp": "fixture/1" },
  inventoryRoots: ["classics", "uploads"], uploadSourceRoot: source,
}));

const key = "/qa-bucket/classics/ferdowsi/source/uploads/fixture.webp";
let object;
let puts = 0;
const endpoint = createServer(async (req, res) => {
  if (new URL(req.url, "http://127.0.0.1").pathname !== key) {
    return res.writeHead(404).end();
  }
  const etag = object && '"' + createHash("md5").update(object).digest("hex") + '"';
  if (req.method === "GET") {
    if (!object) return res.writeHead(404).end();
    return res.writeHead(200, { "Content-Length": object.length, ETag: etag }).end(object);
  }
  if (req.method !== "PUT") return res.writeHead(405).end();
  if (object ? req.headers["if-match"] !== etag : req.headers["if-none-match"] !== "*") {
    return res.writeHead(412).end();
  }
  const buffers = [];
  for await (const buffer of req) buffers.push(buffer);
  object = Buffer.concat(buffers);
  puts++;
  res.writeHead(200).end();
});
await new Promise(resolve => endpoint.listen(0, "127.0.0.1", resolve));
const port = endpoint.address().port;
Object.assign(env, { S3_ENDPOINT: `http://127.0.0.1:${port}`, S3_REGION: "us-east-1", S3_BUCKET: "qa-bucket",
  S3_ACCESS_KEY_ID: "fixture", S3_SECRET_ACCESS_KEY: "fixture", CLASSICS_EXPECT_BUCKET: `127.0.0.1:${port}/qa-bucket` });
const execute = async args => JSON.parse((await run(process.execPath, ["scripts/classics-media-migrate.mjs", ...args], { env })).stdout);
const transfer = (file, ...flags) => execute(["transfer", file, source, dest, "--s3", "--require-complete", ...flags]);
try {
  const first = await execute(["manifest", planFile, source, manifest]);
  assert.equal(first.files, 2);
  assert.equal((await transfer(manifest, "--dry-run")).insert, 2);
  assert.equal(puts, 0);
  assert.equal((await transfer(manifest, "--apply")).insert, 2);
  assert.equal(puts, 1);
  assert.equal((await transfer(manifest, "--apply", "--resume")).skip, 2);
  assert.equal((await transfer(manifest, "--verify")).skip, 2);
  assert.equal(puts, 1);

  await writeFile(join(source, "uploads/fixture.webp"), "second-version");
  await execute(["manifest", planFile, source, nextManifest]);
  await assert.rejects(transfer(nextManifest, "--apply"), error => /destination checksum differs/.test(error.stdout));
  assert.equal(String(object), "first-version");
  assert.equal((await transfer(nextManifest, "--apply", "--baseline", manifest)).update, 1);
  assert.equal(String(object), "second-version");
  assert.equal(puts, 2);

  const state = JSON.parse(await readFile(nextManifest, "utf8"));
  state.missing.push({ path: "fixture" });
  const corrupt = join(area, "corrupt.json");
  await writeFile(corrupt, JSON.stringify(state));
  await assert.rejects(transfer(corrupt, "--verify"), error => /Invalid media manifest/.test(error.stderr));
  await writeFile(join(dest, ".classics-media-lock"), JSON.stringify({ pid: 2147483647, hostname: hostname() }));
  assert.equal((await transfer(nextManifest, "--apply", "--resume")).skip, 2);
  console.log(JSON.stringify({ passed: ["dry run", "filesystem and S3 key", "resume", "SHA-256", "conflict", "conditional replace", "tamper rejection", "stale lease"] }));
} finally {
  endpoint.close();
}
