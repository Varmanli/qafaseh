import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { SITE_FONT_IDS, siteFontStack } from "./fonts";
import { siteSettingsSchema } from "./types";

test("main and classics font settings are independent and accept only installed fonts", () => {
  for (const font of SITE_FONT_IDS) {
    const result = siteSettingsSchema.parse({siteName:"قفسه",fontFamily:font,classicsFontFamily:"Vazir"});
    assert.equal(result.fontFamily,font);
    assert.equal(result.classicsFontFamily,"Vazir");
    assert.equal(siteSettingsSchema.parse({siteName:"قفسه",classicsFontFamily:font}).classicsFontFamily,font);
  }
  assert.equal(siteSettingsSchema.parse({siteName:"قفسه"}).classicsFontFamily,"");
  assert.equal(siteSettingsSchema.safeParse({siteName:"قفسه",fontFamily:"arbitrary-font"}).success,false);
  assert.equal(siteSettingsSchema.safeParse({siteName:"قفسه",classicsFontFamily:"url(https://bad.test)"}).success,false);
  assert.ok(siteFontStack("Dastkhat").startsWith('"Dastkhat"'));
  assert.ok(siteFontStack("unknown").startsWith('"Vazir"'));
});

test("every selectable family has a local font face and valid WOFF2 files", () => {
  const css = readFileSync(join(process.cwd(),"app/fonts.css"),"utf8");
  for (const font of SITE_FONT_IDS.filter(id=>id!=="Vazir")) assert.ok(css.includes(`font-family: "${font}"`),font);
  for (const match of css.matchAll(/url\("(\/fonts\/[^"\n]+)"\)/g)) {
    const buffer = readFileSync(join(process.cwd(),"public",match[1]));
    assert.equal(buffer.subarray(0,4).toString(),"wOF2",match[1]);
    assert.equal(buffer.readUInt32BE(8),buffer.length,match[1]);
  }
});
