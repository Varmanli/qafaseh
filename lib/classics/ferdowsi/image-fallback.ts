export const CLASSICS_IMAGE_FALLBACK = '/classics/ferdowsi-assets/image-unavailable.svg';
const missingKeys = [
  "uploads/1777545708860-f7621b5d-bc29-4d69-9a64-ae80a87b8ed8.png",
  "uploads/1777421453509-c2cafe79-c659-4ee3-bdc2-426fe1aa5f3f.png",
  "uploads/1777421735163-30c43a02-83cf-46d4-82b5-a96d880e0b00.png",
  "uploads/2026/05/d5113271-ceec-4de5-9457-5979d3e32790.png",
  "uploads/2026/05/2e24dcc0-37df-438e-8d68-52b21a955485.webp",
  "uploads/2026/09/ecbcd7c2-e986-4439-b08b-05e7f744e594.webp"
];
export function resolveClassicsImage(src: string) { return missingKeys.some(key => src.split(/[?#]/)[0].endsWith('/'+key)) ? CLASSICS_IMAGE_FALLBACK : src; }

export function resolveClassicsReaderImage(src: string): string {
  const legacyOrigin = "https://shahname.s3.ir-thr-at1.arvanstorage.ir";
  const path = src.startsWith(legacyOrigin + "/uploads/") ? src.slice(legacyOrigin.length) : src;
  const routed = path.startsWith("/uploads/") && !path.startsWith("/uploads/classics/")
    ? "/classics/ferdowsi" + path
    : path;
  return resolveClassicsImage(routed);
}
