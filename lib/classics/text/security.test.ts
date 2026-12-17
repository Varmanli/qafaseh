import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { publicClassicsError, RequestError } from "@/lib/classics/request";
import { validateSource } from "./source";

test("reader and RSC responses are private regardless of preview parameter", () => {
  for (const path of ["read", "read/one?preview=forged", "text-search?q=کتاب"]) {
    const response = proxy(new NextRequest(`http://localhost/classics/works/shahnameh/${path}`));
    assert.equal(response.headers.get("cache-control"), "private, no-store");
  }
});
test("search rejects excessive query/page and throttles repeated requests", () => {
  const url = "http://localhost/classics/works/shahnameh/text-search";
  assert.equal(proxy(new NextRequest(url + "?q=" + "x".repeat(201))).status, 400);
  assert.equal(proxy(new NextRequest(url + "?page=501")).status, 400);
  let response;
  for (let i = 0; i < 121; i++) response = proxy(new NextRequest(url + "?q=test"));
  assert.equal(response!.status, 429);
  assert.ok(Number(response!.headers.get("retry-after")) > 0);
});
test("unexpected storage and SQL error details never enter public messages", () => {
  assert.equal(publicClassicsError(new RequestError("درخواست نامعتبر است", 400)), "درخواست نامعتبر است");
  const message = publicClassicsError(Object.assign(new Error("postgres://user:password@host/private SQL SELECT secret"), { code: "ECONNREFUSED" }));
  assert.ok(!/postgres|password|secret|SELECT/.test(message));
});
test("import boundaries reject executable URLs, oversized identifiers, and deep trees", () => {
  const fixture = { provider: "fixture", revision: "1", workId: "test", editionId: "test", title: "test", sourceUrl: "https://example.org", attribution: "test", sections: [{ sourceId: "one", parentId: null, path: "one", title: "one", blocks: [] }] };
  assert.throws(() => validateSource({ ...fixture, sourceUrl: "javascript:alert(1)" }));
  assert.throws(() => validateSource({ ...fixture, sourceUrl: "https://user:private@example.org/source" }));
  assert.throws(() => validateSource({ ...fixture, sections: [{ ...fixture.sections[0], sourceId: "x".repeat(201) }] }));
  assert.throws(() => validateSource({ ...fixture, sections: Array.from({ length: 66 }, (_, i) => ({ ...fixture.sections[0], sourceId: String(i), path: `section-${i}`, parentId: i ? String(i - 1) : null })) }));
});
