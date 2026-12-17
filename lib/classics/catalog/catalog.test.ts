import assert from "node:assert/strict";
import test from "node:test";
import {
  getAuthorArtwork,
  getCategoryArtwork,
  getHeroArtwork,
} from "../artwork/registry";
import {
  getAllCategories,
  getAuthorBySlug,
  getAuthorsByCategory,
  getCategoriesForWork,
  getCategoryBySlug,
  getFeaturedAuthors,
  getFeaturedWorks,
  getHeritageWorks,
  getRelatedAuthors,
  getWorkBySlug,
  getWorkNavigationTabs,
  getWorksByCategory,
  searchClassicalCatalog,
} from "./index";

test("all 8 classical literary categories are defined and navigable", () => {
  const categories = getAllCategories();
  assert.equal(categories.length, 8);
  assert.equal(categories[0]?.slug, "epic-mythology");
  assert.equal(categories[0]?.isActiveSection, true);

  for (const cat of categories) {
    assert.ok(getCategoryBySlug(cat.slug), `missing category ${cat.slug}`);
    assert.ok(
      getWorksByCategory(cat.slug).length >= 3,
      `category ${cat.slug} should have initial works`,
    );
    assert.ok(
      getAuthorsByCategory(cat.slug).length >= 1,
      `category ${cat.slug} should have authors`,
    );
    const artwork = getCategoryArtwork(cat.slug);
    assert.ok(artwork.src, `category ${cat.slug} should have artwork src`);
  }
});

test("works support many-to-many category relationships", () => {
  const qabusCategories = getCategoriesForWork("qabusnameh").map((c) => c.slug);
  assert.ok(qabusCategories.includes("wisdom-ethics"));
  assert.ok(qabusCategories.includes("philosophy-politics"));

  const shahnamehCategories = getCategoriesForWork("shahnameh").map(
    (c) => c.slug,
  );
  assert.ok(shahnamehCategories.includes("epic-mythology"));
  assert.ok(shahnamehCategories.includes("history-travel"));
});

test("homepage featured works, heritage works, and featured authors are complete", () => {
  assert.equal(getFeaturedWorks().length, 8);
  assert.equal(getHeritageWorks().length, 8);
  assert.equal(getFeaturedAuthors().length, 8);

  const shahnameh = getWorkBySlug("shahnameh");
  assert.ok(shahnameh);
  assert.equal(shahnameh.encyclopediaHref, "/classics/ferdowsi");
  assert.ok((shahnameh.sections?.length ?? 0) >= 6);
});

test("author profiles and configurable work navigation tabs behave accurately", () => {
  const ferdowsi = getAuthorBySlug("ferdowsi");
  assert.ok(ferdowsi);
  assert.ok((ferdowsi.biographyParagraphs?.length ?? 0) >= 2);
  assert.ok((ferdowsi.literarySignificance?.length ?? 0) >= 3);
  assert.ok(getRelatedAuthors(ferdowsi).length >= 1);

  const shahnameh = getWorkBySlug("shahnameh")!;
  const shahnamehTabs = getWorkNavigationTabs(shahnameh);
  assert.ok(shahnamehTabs.includes("characters"));
  assert.ok(shahnamehTabs.includes("stories"));
  assert.ok(shahnamehTabs.includes("toc"));

  // A poetry divan should not display an irrelevant character encyclopedia tab
  const divanHafez = getWorkBySlug("divan-hafez")!;
  const hafezTabs = getWorkNavigationTabs(divanHafez);
  assert.ok(!hafezTabs.includes("characters"));
  assert.ok(hafezTabs.includes("overview"));
});

test("centralized artwork registry resolves hero and author portraits", () => {
  assert.ok(getHeroArtwork("home-hero").src);
  assert.ok(getAuthorArtwork("ferdowsi")?.src);
  assert.ok(getAuthorArtwork("saadi")?.src);
  assert.ok(getAuthorArtwork("attar")?.src);
});

test("Persian catalog search normalizes Arabic/Persian characters and half-spaces", () => {
  const byHalfSpace = searchClassicalCatalog("منطق الطیر");
  assert.ok(byHalfSpace.works.some((w) => w.id === "mantiq-al-tayr"));

  const byArabicYeh = searchClassicalCatalog("سعدي");
  assert.ok(byArabicYeh.authors.some((a) => a.id === "saadi"));
  assert.ok(byArabicYeh.works.some((w) => w.id === "golestan"));
});
