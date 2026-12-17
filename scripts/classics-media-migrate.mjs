import { createHash, randomUUID } from "node:crypto";
import { link, mkdir, readFile, readdir, realpath, rename, rm, rmdir, stat, writeFile } from "node:fs/promises";
import { hostname } from "node:os";
import { extname, dirname, resolve, sep } from "node:path";
import { parseArgs } from "node:util";

const extensions = "avif|webp|png|jpe?g|svg|gif|ico|glb|mp3|pdf|zip";
const mime = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".avif": "image/avif", ".svg": "image/svg+xml", ".gif": "image/gif", ".ico": "image/x-icon",
  ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".pdf": "application/pdf", ".zip": "application/zip" };
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const pathPattern = new RegExp(`^[a-zA-Z0-9_.-]+(?:/[a-zA-Z0-9_.-]+)*\\.(?:${extensions})$`, "i");

function safePath(path) {
  if (typeof path !== "string" || !pathPattern.test(path) || path.split("/").some(part => part === "." || part === "..")) {
    throw new Error("Invalid asset path: " + path);
  }
  return path;
}

async function filesBelow(base, path) {
  const files = [];
  for (const entry of await readdir(resolve(base, path), { withFileTypes: true })) {
    const child = (path ? path + "/" : "") + entry.name;
    if (entry.isDirectory()) files.push(...await filesBelow(base, child));
    if (entry.isFile()) files.push(child);
  }
  return files;
}

async function localBytes(root, path) {
  const file = resolve(root, safePath(path));
  try {
    const actual = await realpath(file);
    if (!actual.startsWith(await realpath(root) + sep)) throw new Error("Path leaves asset root: " + path);
    return await readFile(actual);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

function identity(url, legacyHosts) {
  if (/^https?:/i.test(url) && !legacyHosts.includes(new URL(url).hostname)) return null;
  const upload = url.match(/(?:^|\/)(?:uploads)\/([\w./-]+)$/i);
  if (url.includes("/uploads/classics/")) return { store: "public", path: safePath(url.slice(1)) };
  if (upload) return { store: "s3", path: safePath("uploads/" + upload[1]) };
  if (url.startsWith("/") && !url.startsWith("//")) return { store: "public", path: safePath(url.slice(1)) };
  return null;
}

async function inventory(planFile, publicRoot, output) {
  const plan = JSON.parse(await readFile(planFile, "utf8"));
  const refs = new Map();
  const external = new Map();
  function add(url, reference) {
    const asset = identity(url, plan.legacyHosts ?? []);
    if (!asset) {
      external.set(url, [...(external.get(url) ?? []), reference]);
      return;
    }
    const id = asset.store + ":" + asset.path;
    if (!refs.has(id)) refs.set(id, { ...asset, references: [] });
    const item = refs.get(id);
    if (!item.references.includes(reference)) item.references.push(reference);
  }
  const pattern = new RegExp(`(?:https?://[a-zA-Z0-9.-]+/|/(?:classics/|uploads/))[a-zA-Z0-9_./-]+\\.(?:${extensions})(?![a-zA-Z0-9])`, "gi");
  function scan(value, reference) {
    if (typeof value === "string") {
      for (const match of value.matchAll(pattern)) add(match[0], reference);
    } else if (Array.isArray(value)) {
      for (const item of value) scan(item, reference);
    } else if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) scan(item, reference + "#" + key);
    }
  }
  for (const file of plan.bundles ?? []) {
    const bundle = JSON.parse(await readFile(file, "utf8"));
    for (const [table, rows] of Object.entries(bundle.tables)) {
      if (table === "original_text_blocks" || table === "text_block_annotations") continue;
      for (const row of rows) scan(row, `${bundle.workId}/${table}/${row.id}`);
    }
  }
  for (const file of plan.sources ?? []) {
    const content = await readFile(file, "utf8");
    if (file.endsWith(".json")) scan(JSON.parse(content), file);
    else scan(content, file);
  }
  for (const [url, reference] of Object.entries(plan.references ?? {})) add(url, reference);
  const files = [];
  const missing = [];
  const fallbacks = [];
  for (const asset of refs.values()) {
    const bytes = await localBytes(asset.store === "public" ? publicRoot : plan.uploadSourceRoot ?? publicRoot, asset.path);
    if (!bytes && asset.store === "s3" && plan.fallbackPaths?.includes(asset.path)) {
      fallbacks.push(asset);
      continue;
    }
    if (!bytes) { missing.push(asset); continue; }
    const type = mime[extname(asset.path).toLowerCase()];
    files.push({ ...asset, bytes: bytes.length, sha256: hash(bytes), type });
  }
  files.sort((a, b) => (a.store + a.path).localeCompare(b.store + b.path));
  const publicPaths = new Set(files.filter(asset => asset.store === "public").map(asset => asset.path));
  const unreferenced = [];
  for (const dir of plan.inventoryRoots ?? []) {
    unreferenced.push(...(await filesBelow(publicRoot, dir)).filter(path => pathPattern.test(path) && !publicPaths.has(path)));
  }
  const contents = { version: 1, files, missing, fallbacks, external: [...external], unreferenced };
  const manifest = { ...contents, sha256: hash(JSON.stringify(contents)) };
  await writeFile(output, JSON.stringify(manifest, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  console.log(JSON.stringify({ files: files.length, bytes: files.reduce((sum, file) => sum + file.bytes, 0),
    missing: missing.length, fallbacks: fallbacks.length, external: external.size, unreferenced: unreferenced.length, sha256: manifest.sha256 }));
}

async function readManifest(file) {
  const manifest = JSON.parse(await readFile(file, "utf8"));
  const { sha256, ...contents } = manifest;
  if (manifest.version !== 1 || hash(JSON.stringify(contents)) !== sha256) throw new Error("Invalid media manifest");
  const keys = new Set();
  for (const item of manifest.files) {
    safePath(item.path);
    const key = item.store + ":" + item.path;
    if (!["public", "s3"].includes(item.store) || keys.has(key) || !/^[0-9a-f]{64}$/.test(item.sha256) ||
        !Number.isSafeInteger(item.bytes) || item.bytes < 0 || item.type !== mime[extname(item.path).toLowerCase()]) {
      throw new Error("Invalid media entry: " + key);
    }
    keys.add(key);
  }
  return manifest;
}

async function s3Destination() {
  const env = process.env;
  const endpoint = new URL(env.S3_ENDPOINT);
  if (!env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY ||
      env.CLASSICS_EXPECT_BUCKET !== endpoint.host + "/" + env.S3_BUCKET) {
    throw new Error("S3 target or credentials not confirmed");
  }
  const { S3Client, GetObjectCommand, PutObjectCommand } = await import("@aws-sdk/client-s3");
  const client = new S3Client({ endpoint: endpoint.origin, region: env.S3_REGION || "auto", forcePathStyle: true,
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY } });
  return { client, GetObjectCommand, PutObjectCommand };
}

async function transfer(manifest, source, destination, options) {
  const dirs = options["upload-source"] ?? source;
  const s3 = options.s3 ? await s3Destination() : null;
  const bucket = process.env.S3_BUCKET;
  const baseline = options.baseline ? await readManifest(options.baseline) : null;
  const oldHashes = new Map(baseline?.files.map(item => [item.store + ":" + item.path, item.sha256]));
  const summary = { insert: 0, update: 0, skip: 0, conflict: 0, failed: 0, deferred: 0 };
  const issues = [];
  const changes = [];
  const mode = options.verify ? "verify" : options.apply ? "apply" : "dry-run";
  const objectKey = path => "classics/ferdowsi/source/" + path;
  const readRemote = async path => {
    try {
      const object = await s3.client.send(new s3.GetObjectCommand({ Bucket: bucket, Key: objectKey(path) }), { abortSignal: AbortSignal.timeout(30000) });
      return { bytes: await object.Body.transformToByteArray(), etag: object.ETag };
    } catch (error) {
      if (error.$metadata?.httpStatusCode === 404) return { bytes: null };
      throw error;
    }
  };
  try {
    for (const item of manifest.files) {
      const remote = item.store === "s3" && s3;
      if (item.store === "s3" && !s3 && !options["stage-uploads"]) { summary.deferred++; continue; }
      const readDest = remote ? () => readRemote(item.path) : async () => ({ bytes: await localBytes(destination, item.path) });
      try {
        const present = await readDest();
        const existing = present.bytes && hash(present.bytes);
        if (existing === item.sha256 && present.bytes.length === item.bytes) { summary.skip++; continue; }
        if (mode === "verify" || (existing && (!oldHashes || oldHashes.get(item.store + ":" + item.path) !== existing))) {
          summary.conflict++;
          issues.push({ path: item.path, reason: existing ? "destination checksum differs" : "destination missing" });
          continue;
        }
        const input = await localBytes(item.store === "s3" ? dirs : source, item.path);
        if (!input || input.length !== item.bytes || hash(input) !== item.sha256) throw new Error("Source differs from manifest");
        const action = existing ? "update" : "insert";
        summary[action]++;
        changes.push({ item, etag: present.etag, existing, readDest });
      } catch (error) {
        summary.failed++;
        issues.push({ path: item.path, reason: error.code || error.message });
      }
    }
    if (mode === "apply" && !issues.length) {
      for (const { item, etag, existing, readDest } of changes) {
        const bytes = await localBytes(item.store === "s3" ? dirs : source, item.path);
        if (!bytes || bytes.length !== item.bytes || hash(bytes) !== item.sha256) throw new Error("Source changed: " + item.path);
        if (item.store === "s3" && s3) {
          if (existing && !etag) throw new Error("Destination ETag unavailable: " + item.path);
          const condition = existing ? { IfMatch: etag } : { IfNoneMatch: "*" };
          await s3.client.send(new s3.PutObjectCommand({ Bucket: bucket, Key: objectKey(item.path), Body: bytes,
            ContentType: item.type, Metadata: { sha256: item.sha256 }, ...condition }), { abortSignal: AbortSignal.timeout(30000) });
        } else {
          const target = resolve(destination, item.path);
          await mkdir(dirname(target), { recursive: true });
          if ((await realpath(dirname(target))) !== dirname(target)) throw new Error("Destination must use an ordinary release directory");
          const temp = target + ".partial-" + randomUUID();
          try {
            await writeFile(temp, bytes, { flag: "wx" });
            if (existing) {
              if (hash((await readDest()).bytes) !== existing) throw new Error("Destination changed: " + item.path);
              await rename(temp, target);
            } else {
              await link(temp, target);
            }
          } finally {
            await rm(temp, { force: true });
          }
        }
        const verified = (await readDest()).bytes;
        if (!verified || verified.length !== item.bytes || hash(verified) !== item.sha256) throw new Error("Destination verification failed: " + item.path);
      }
    }
    console.log(JSON.stringify({ mode, ...summary, sourceMissing: manifest.missing.length, issues }));
    if (issues.length) process.exitCode = 1;
  } finally {
    s3?.client.destroy();
  }
}

async function acquireDestinationLock(destination, resume) {
  const lock = resolve(destination, ".classics-media-lock");
  const candidate = lock + "." + randomUUID();
  await writeFile(candidate, JSON.stringify({ hostname: hostname(), pid: process.pid }), { flag: "wx" });
  try {
    try {
      await link(candidate, lock);
    } catch (error) {
      if (error.code !== "EEXIST" || !resume) throw error;
      const previous = JSON.parse(await readFile(lock, "utf8"));
      if (previous.hostname !== hostname() || !Number.isSafeInteger(previous.pid) || previous.pid <= 0) throw error;
      try {
        process.kill(previous.pid, 0);
        throw error;
      } catch (check) {
        if (check.code !== "ESRCH") throw check;
      }
      // The lease owner has exited. Claim recovery exclusively before opening the destination.
      const recovery = lock + ".recover";
      await mkdir(recovery);
      try {
        const current = JSON.parse(await readFile(lock, "utf8"));
        if (current.pid !== previous.pid || current.hostname !== previous.hostname) throw error;
        await rm(lock);
        await link(candidate, lock);
      } finally {
        await rmdir(recovery);
      }
    }
  } finally {
    await rm(candidate, { force: true });
  }
  return () => rm(lock);
}

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  apply: { type: "boolean" }, "dry-run": { type: "boolean" }, verify: { type: "boolean" },
  "upload-source": { type: "string" }, "stage-uploads": { type: "boolean" },
  s3: { type: "boolean" }, baseline: { type: "string" }, "require-complete": { type: "boolean" },
  resume: { type: "boolean" },
} });
try {
  const [command, first, second, third, extra] = positionals;
  if (!first || !second || !third || extra) throw new Error("Usage: manifest <plan> <public-root> <output> | transfer <manifest> <source-root> <destination-root> --dry-run|--apply|--verify");
  if (command === "manifest" && !Object.keys(values).length) await inventory(first, second, third);
  else if (command === "transfer" && [values.apply, values["dry-run"], values.verify].filter(Boolean).length === 1) {
    const source = resolve(second);
    const destination = resolve(third);
    if (source === destination) throw new Error("Destination cannot be the source directory");
    const manifest = await readManifest(first);
    if (values["require-complete"] && manifest.missing.length) {
      throw new Error(`Release manifest has ${manifest.missing.length} missing source assets`);
    }
    if (values.apply) {
      await mkdir(destination, { recursive: true });
      if (!(await stat(destination)).isDirectory() || await realpath(destination) !== destination) throw new Error("Invalid destination");
      const unlock = await acquireDestinationLock(destination, values.resume);
      try { await transfer(manifest, source, destination, values); }
      finally { await unlock(); }
    } else await transfer(manifest, source, destination, values);
  } else throw new Error("Invalid mode");
} catch (error) {
  console.error(JSON.stringify({ error: error.message, code: error.code }));
  process.exitCode = 1;
}
