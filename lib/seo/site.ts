export function getSiteOrigin() {
  const fallbackOrigin =
    process.env.NODE_ENV === "production"
      ? "https://qafasehman.ir"
      : "http://localhost:3000";
  const raw =
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    fallbackOrigin;

  try {
    const url = new URL(raw);
    url.pathname = "";
    url.search = "";
    url.hash = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return fallbackOrigin;
  }
}

export function getSiteMetadataBase() {
  return new URL(getSiteOrigin());
}

export function normalizeCanonicalPath(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim();
  if (!trimmed || trimmed === "/") {
    return "/";
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      parsed.hash = "";
      if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
        parsed.pathname = parsed.pathname.replace(/\/+$/, "");
      }
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }

  const withoutHash = trimmed.split("#")[0] || "/";
  const [rawPath, query] = withoutHash.split("?");
  const withLeadingSlash = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  const cleanPath =
    withLeadingSlash.length > 1
      ? withLeadingSlash.replace(/\/+$/, "")
      : withLeadingSlash;
  return query ? `${cleanPath}?${query}` : cleanPath;
}

export function toAbsoluteUrl(pathOrUrl: string) {
  if (!pathOrUrl) {
    return getSiteOrigin();
  }

  const normalized = normalizeCanonicalPath(pathOrUrl);
  if (/^https?:\/\//i.test(normalized)) {
    return normalized;
  }

  return normalized === "/"
    ? `${getSiteOrigin()}/`
    : `${getSiteOrigin()}${normalized}`;
}
