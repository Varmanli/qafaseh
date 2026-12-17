import type { IranKetabImportDraft } from "./draft";

type IranKetabReferenceProfile = NonNullable<
  IranKetabImportDraft["entities"][number]["profile"]
>;

/**
 * IranKetab's title metadata and boilerplate store descriptions are source
 * branding, not curated Qafaseh SEO. Keep them in the import draft for review,
 * but never persist bookstore boilerplate into Qafaseh metadata.
 */
export function referenceInputWithoutIranKetabSeoTitle(
  profile: IranKetabReferenceProfile | undefined,
): Omit<IranKetabReferenceProfile, "seoTitle"> {
  if (!profile) return {};
  const { seoTitle: _sourceSeoTitle, seoDescription, ...referenceInput } = profile;
  const cleanedSeoDescription =
    seoDescription && /^معرفی\s+و\s+خرید\s+کتاب/i.test(seoDescription.trim())
      ? undefined
      : seoDescription;
  return {
    ...referenceInput,
    ...(cleanedSeoDescription !== undefined
      ? { seoDescription: cleanedSeoDescription }
      : {}),
  };
}
