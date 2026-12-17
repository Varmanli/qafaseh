import assert from "node:assert/strict";
import test from "node:test";
import { getWorkBySlug } from "./index";
import {
  appendQueryParams,
  getWorkCapabilityHref,
  resolveWorkCapabilities,
  SHAHNAMEH_ROUTES,
} from "./capabilities";

test("Shahnameh public capability model hides unpublished original text", () => {
  const shahnameh = getWorkBySlug("shahnameh");
  assert.ok(shahnameh);

  const publicCaps = resolveWorkCapabilities(shahnameh, {
    hasAuthorizedOriginalText: false,
  });
  const visibleKeys = publicCaps.filter((c) => c.visible).map((c) => c.key);

  assert.ok(visibleKeys.includes("overview"));
  assert.ok(visibleKeys.includes("stories"));
  assert.ok(visibleKeys.includes("characters"));
  assert.ok(visibleKeys.includes("lineage"));
  assert.ok(visibleKeys.includes("dynasties"));
  assert.ok(visibleKeys.includes("search"));
  assert.ok(visibleKeys.includes("sources"));
  assert.ok(
    !visibleKeys.includes("original-text"),
    "unpublished original text must never be visible to public visitors",
  );
});

test("Shahnameh capability model exposes original text only when authorized", () => {
  const shahnameh = getWorkBySlug("shahnameh");
  assert.ok(shahnameh);

  const authorizedCaps = resolveWorkCapabilities(shahnameh, {
    hasAuthorizedOriginalText: true,
    preview: "dev-draft-id",
  });
  const textCap = authorizedCaps.find((c) => c.key === "original-text");
  assert.ok(textCap);
  assert.equal(textCap.visible, true);
  assert.equal(
    textCap.href,
    "/classics/works/shahnameh/read?preview=dev-draft-id",
  );
});

test("future literary works inherit extensible capability defaults without empty tabs", () => {
  const golestan = getWorkBySlug("golestan");
  assert.ok(golestan);

  const publicCaps = resolveWorkCapabilities(golestan, {
    hasAuthorizedOriginalText: false,
  }).filter((c) => c.visible);

  assert.deepEqual(
    publicCaps.map((c) => c.key),
    ["overview"],
  );
  assert.equal(
    getWorkCapabilityHref("golestan", "overview"),
    "/classics/works/golestan",
  );
});

test("canonical route builders and redirect query preservation behave safely", () => {
  assert.equal(SHAHNAMEH_ROUTES.hub, "/classics/works/shahnameh");
  assert.equal(
    SHAHNAMEH_ROUTES.story("رستم-و-سهراب"),
    "/classics/works/shahnameh/stories/%D8%B1%D8%B3%D8%AA%D9%85-%D9%88-%D8%B3%D9%87%D8%B1%D8%A7%D8%A8",
  );
  assert.equal(
    appendQueryParams(
      SHAHNAMEH_ROUTES.search,
      { q: "رستم", type: "characters", ignored: "x" },
      ["q", "type"],
    ),
    "/classics/works/shahnameh/search?q=%D8%B1%D8%B3%D8%AA%D9%85&type=characters",
  );
  assert.equal(
    appendQueryParams(SHAHNAMEH_ROUTES.lineage, {}),
    "/classics/works/shahnameh/lineage",
  );
});
