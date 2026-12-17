export function getStoneBookCoverSrc(slug: string): string {
  const file = slug === "ghazaliyat-saadi" ? "ghazaliyat-saadi-v2" : slug;
  return `/classics/artwork/book-covers/${file}.webp`;
}
