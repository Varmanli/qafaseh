import assert from "node:assert/strict";
import test from "node:test";
import { HOME_REGIONS, homeRegionInputSchema, homeText, homeLinks, homeSlides, isSafeHomeUrl } from "./home-customization";

test("all homepage defaults are valid and fall back without overrides", () => {
  for (const [region, definition] of Object.entries(HOME_REGIONS)) {
    const values = Object.fromEntries(definition.fields.map(f => [f.key, f.value]));
    assert.equal(homeRegionInputSchema.safeParse({region, values, hidden:false, revision:null}).success,true,region);
  }
  assert.equal(homeText({},"hero","title"),"ادبیات ماندگار ایران");
  assert.ok(homeLinks({},"header","menu").length);
  assert.equal(homeText({hero:{values:{title:"عنوان تازه"},hidden:false,revision:null}},"hero","title"),"عنوان تازه");
});

test("customization rejects executable and ambiguous URLs, unknown fields and invalid types", () => {
  for (const value of ["javascript:alert(1)","data:image/svg+xml,test","//evil.test","/\\evil.test","https://safe.test/\nunsafe","http://unsafe.test"]) assert.equal(isSafeHomeUrl(value),false,value);
  for (const value of ["/classics/works","#literary-worlds","https://example.com/image.png"]) assert.equal(isSafeHomeUrl(value),true,value);
  for (const values of [{href:"javascript:alert(1)"},{unknown:"value"},{title:[]},{href:"//evil.test"}]) assert.equal(homeRegionInputSchema.safeParse({region:"featured",values,hidden:false,revision:null}).success,false);
  assert.equal(homeRegionInputSchema.safeParse({region:"header",values:{},hidden:true,revision:null}).success,false);
  assert.equal(homeRegionInputSchema.safeParse({region:"hero",values:{actions:[{label:"لینک",href:"javascript:alert(1)"}]},hidden:false,revision:null}).success,false);
});

test("slider keeps legacy content and rejects unsafe or invalid slide settings", () => {
  const legacy = {hero:{values:{title:"عنوان قبلی",image:"/old-image.png"},hidden:false,revision:null}};
  assert.equal(homeSlides(legacy,"hero")[0].title,"عنوان قبلی");
  assert.equal(homeSlides(legacy,"hero")[0].image,"/old-image.png");
  const slide = {title:"اسلاید",description:"",image:"/image.png",alt:"تصویر",eyebrow:"",actions:[{label:"آثار",href:"/classics/works"}]};
  const input = {region:"hero",revision:null,hidden:false,values:{slides:[slide],autoplay:"on",interval:"6"}};
  assert.equal(homeRegionInputSchema.safeParse(input).success,true);
  for (const values of [{slides:[]},{slides:[{...slide,image:"javascript:alert(1)"}]},{slides:[{...slide,actions:[{label:"خطر",href:"//evil.test"}]}]},{slides:Array(13).fill(slide)},{interval:"0"},{interval:"31"},{autoplay:"yes"}]) assert.equal(homeRegionInputSchema.safeParse({...input,values}).success,false);
});

test("saved navigation to the old worlds anchor reaches the dedicated page", () => {
  const config = {header:{values:{menu:[{label:"جهان‌ها",href:"/classics#literary-worlds"},{label:"آثار",href:"/classics/works"}]},hidden:false,revision:null}};
  assert.deepEqual(homeLinks(config,"header","menu"),[{label:"جهان‌ها",href:"/classics/categories"},{label:"آثار",href:"/classics/works"}]);
});
