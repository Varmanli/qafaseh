import path from "node:path";

import { randomUUID } from "node:crypto";
import { saveImageUpload } from "@/lib/server/upload-storage";
import { sanitizeClassicsHtml, sanitizeClassicsSvg } from "@/lib/classics/html";

const DEFAULT_UPLOAD_BASE_URL = "/classics/ferdowsi/uploads";

type MaybeString = null | string | undefined;

export type UploadFileResult = {
  key: string;
  url: string;
};

function stripLeadingSlashes(value: string) {
  return value.replace(/^\/+/, "");
}

function extractPathname(value: string): string | null {
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) {
    try {
      return new URL(value).pathname;
    } catch {
      return null;
    }
  }

  return value;
}

function normalizeUploadKey(value: string) {
  const trimmed = value.split("?")[0]?.trim() ?? "";
  const withoutLeadingSlash = stripLeadingSlashes(trimmed);
  const withoutPublicPrefix = withoutLeadingSlash.replace(/^public\/+/i, "");
  const withoutUploadBase = withoutPublicPrefix.replace(/^uploads\/+/i, "");

  if (!withoutUploadBase) {
    throw new Error("Invalid upload key.");
  }

  return `uploads/${withoutUploadBase}`;
}

export function createRelativeUploadUrl(key: string) {
  const normalizedKey = normalizeUploadKey(key);
  return `${DEFAULT_UPLOAD_BASE_URL}/${normalizedKey.slice("uploads/".length)}`;
}

export function sanitizeFileName(fileName: string) {
  const justName = (fileName ?? "").split(/[\\/]/).pop() ?? "";
  const dot = justName.lastIndexOf(".");
  const rawExt = dot > 0 ? justName.slice(dot + 1) : "";

  const ext = rawExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 8);

  return ext ? `.${ext}` : "";
}

export function extractUploadKey(urlOrKey: MaybeString): string | null {
  if (!urlOrKey) return null;

  const pathname = extractPathname(urlOrKey);
  if (!pathname) return null;

  const withoutQuery = pathname.split("?")[0] ?? pathname;
  const publicUploadsMatch = withoutQuery.match(/^\/?public\/uploads\/(.+)$/i);
  if (publicUploadsMatch?.[1]) {
    return normalizeUploadKey(publicUploadsMatch[1]);
  }

  const uploadsMatch = withoutQuery.match(/^\/?uploads\/(.+)$/i);
  if (uploadsMatch?.[1]) {
    return normalizeUploadKey(uploadsMatch[1]);
  }

  const hostStyleMatch = withoutQuery.match(/^\/[^/]+\/uploads\/(.+)$/i);
  if (hostStyleMatch?.[1]) {
    return normalizeUploadKey(hostStyleMatch[1]);
  }

  if (!withoutQuery.startsWith("/") && withoutQuery.includes("/")) {
    return normalizeUploadKey(withoutQuery);
  }

  return null;
}

export function normalizeStoredAssetUrl(url: MaybeString): string | null {
  if (!url) return url ?? null;

  if(url.startsWith("/classics/ferdowsi/uploads/") || url.startsWith("/uploads/classics/")) return url;
  const key = extractUploadKey(url);
  if (!key) return typeof url === "string" ? url : null;

  return createRelativeUploadUrl(key);
}

export function normalizeHtmlAssetUrls(html: MaybeString): string {
  if (!html) return "";

  return sanitizeClassicsHtml(html).replace(/(src|href)="(\/(?:uploads|characters|stories|lineage)(?:[\/\?][^"<>]*)?)"/gi, (_m,attr:string,url:string)=>`${attr}="${url.startsWith("/uploads/classics/")?url:"/classics/ferdowsi"+url}"`).replace(
    /https?:\/\/[^"'\s)]+\/uploads\/([^"'?#\s)]+)/gi,
    (_match, key: string) => createRelativeUploadUrl(key),
  );
}

export async function saveUploadedFile(file: File): Promise<UploadFileResult> {
  if(file.size > 10*1024*1024) throw new Error("حجم فایل بیش از حد مجاز است");
  const extension=path.extname(file.name).toLowerCase();
  const types:Record<string,string>={"image/jpeg":".jpg","image/png":".png","image/webp":".webp","image/gif":".gif","image/svg+xml":".svg","audio/mpeg":".mp3","application/pdf":".pdf","application/zip":".zip"};
  if(!types[file.type] || types[file.type]!==extension && !(file.type==="image/jpeg" && extension===".jpeg")) throw new Error("نوع فایل معتبر نیست");
  const filename=randomUUID()+types[file.type];
  const buffer=file.type==="image/svg+xml" ? Buffer.from(sanitizeClassicsSvg(await file.text())) : Buffer.from(await file.arrayBuffer());
  return saveImageUpload({buffer,contentType:file.type,filename,folder:"references",objectKey:`classics/ferdowsi/new/${filename}`});
}

export function getContentTypeForPath(filePath: string) {
  switch (path.extname(filePath).toLowerCase()) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".ico":
      return "image/x-icon";
    case ".svg":
      return "image/svg+xml";
    case ".pdf":
      return "application/pdf";
    case ".zip":
      return "application/zip";
    case ".mp3":
      return "audio/mpeg";
    default:
      return "application/octet-stream";
  }
}
