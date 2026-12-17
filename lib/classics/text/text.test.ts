import test from "node:test";
import assert from "node:assert/strict";
import { normalizeLiteraryText, pageNumber } from "./normalize";
import { validateSource, sourceReport } from "./source";
import { ganjoorBlocks } from "./ganjoor";
const fixture = {provider:"fixture",revision:"1",workId:"test",editionId:"test",title:"fixture",sourceUrl:"https://example.org",attribution:"test fixture",sections:[{sourceId:"1",parentId:null,path:"one",title:"one",blocks:[{sourceId:"v1",kind:"couplet",first:"الف",second:"ب"}]}]};
test("Persian search variants preserve source and normalize consistently",()=>{
  const original="كِتاب ي\u200cك  \n آوا";
  assert.equal(normalizeLiteraryText(original),"کتابیکآوا");
  assert.equal(original,"كِتاب ي\u200cك  \n آوا");
  assert.equal(normalizeLiteraryText("ﻛتاب"),"کتاب");
  assert.equal(normalizeLiteraryText("می‌رود"),normalizeLiteraryText("می رود"));
  assert.equal(normalizeLiteraryText("می‌رود"),normalizeLiteraryText("میرود"));
});
test("page input is bounded",()=>{for(const bad of [undefined,"no",-1,Infinity,1.5])assert.equal(pageNumber(bad),1);assert.equal(pageNumber("200000"),10000);});
test("source validation rejects duplicates, broken hierarchy and incomplete text",()=>{
  assert.equal(sourceReport(validateSource(fixture)).hemistichs,2);
  assert.throws(()=>validateSource({...fixture,sections:[...fixture.sections,...fixture.sections]}));
  assert.throws(()=>validateSource({...fixture,sections:[{...fixture.sections[0],parentId:"missing"}]}));
  assert.throws(()=>validateSource({...fixture,sections:[{...fixture.sections[0],parentId:"1"}]}));
  assert.throws(()=>validateSource({...fixture,sections:[{...fixture.sections[0],blocks:[{sourceId:"x",kind:"couplet",first:"a"}]}]}));
});
test("Ganjoor pairs only adjacent matching right/left hemistichs",()=>{
  const poem={Id:10,CatId:1,Title:"test",FullUrl:"/test",Verses:[{VOrder:1,Position:"Right",Text:"الف",CoupletIndex:0},{VOrder:2,Position:"Left",Text:"ب",CoupletIndex:0},{VOrder:3,Position:"Right",Text:"ج",CoupletIndex:1}]};
  const blocks=ganjoorBlocks(poem);assert.equal(blocks.length,2);assert.equal(blocks[0].kind,"couplet");assert.deepEqual(blocks[0].verseIds,[1,2]);assert.equal(blocks[1].kind,"hemistich");
  assert.throws(()=>ganjoorBlocks({...poem,Verses:[poem.Verses[1],poem.Verses[0]]}));
  assert.throws(()=>ganjoorBlocks({...poem,Verses:[{...poem.Verses[0],Position:"unknown"}]}));
});

test("Ganjoor prose preserves editorial comments and never pairs absent indexes",()=>{
  const blocks=ganjoorBlocks({Id:12,CatId:2,Title:"prose",FullUrl:"/test",Verses:[
    {VOrder:1,Position:"Comment",Text:"یادداشت منبع"},
    {VOrder:2,Position:"Paragraph",Text:"متن اصلی"},
    {VOrder:3,Position:"Right",Text:"الف"},
    {VOrder:4,Position:"Left",Text:"ب"},
  ]});
  assert.deepEqual(blocks.map(b=>b.kind),["paragraph","paragraph","hemistich","hemistich"]);
  assert.equal(blocks[0].position,"Comment");
  assert.equal(blocks[1].body,"متن اصلی");
});

test("Ganjoor ignores blank prose separators but rejects blank poetry",()=>{
 const poem={Id:13,CatId:2,Title:"prose",FullUrl:"/test",Verses:[{VOrder:1,Position:"Paragraph",Text:""},{VOrder:2,Position:"Paragraph",Text:"متن"}]};
 assert.equal(ganjoorBlocks(poem).length,1);
 assert.throws(()=>ganjoorBlocks({...poem,Verses:[{VOrder:1,Position:"Right",Text:""}]}));
});
