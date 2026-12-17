import { z } from "zod";
import type { LiterarySource } from "./source";
const ref = z.object({ Id:z.number().int(),Title:z.string(),FullUrl:z.string() });
export const manifestSchema = z.object({SchemaVersion:z.literal(4),GeneratedAtUtc:z.string(),Poets:z.array(z.object({Id:z.number().int(),Nickname:z.string(),FullUrl:z.string()}))});
export const categorySchema = ref.extend({PoetId:z.number().int(),ParentId:z.number().int().nullable(),ChildCats:z.array(ref),Poems:z.array(ref),MixedModeOrder:z.number().optional()});
export const poemSchema = ref.extend({ CatId:z.number().int(),SourceName:z.string().optional(),SourceUrlSlug:z.string().optional(),
  Verses:z.array(z.object({VOrder:z.number().int().positive(),Position:z.string(),Text:z.string(),CoupletIndex:z.number().int().optional()})) });
export function ganjoorBlocks(input: unknown): LiterarySource["sections"][number]["blocks"] {
  const poem=poemSchema.parse(input); const verses=poem.Verses;
  if(new Set(verses.map(v=>v.VOrder)).size!==verses.length || verses.some((v,i)=>i>0 && v.VOrder<=verses[i-1].VOrder)) throw Error("Invalid source verse order");
  const blocks: LiterarySource["sections"][number]["blocks"]=[];
  for(let i=0;i<verses.length;i++) {
    const v=verses[i],next=verses[i+1];
    if (!v.Text.trim()) {
      if (["Paragraph", "Comment"].includes(v.Position)) continue;
      throw Error("Empty verse in source");
    }
    if(v.Position==="Right" && next?.Position==="Left" && v.CoupletIndex !== undefined && next.CoupletIndex===v.CoupletIndex) {
      blocks.push({sourceId:`${poem.Id}:${v.VOrder}-${next.VOrder}`,kind:"couplet",first:v.Text,second:next.Text,verseIds:[v.VOrder,next.VOrder]});i++;
    } else {
      if(!["Right","Left","CenteredVerse1","CenteredVerse2","Single","Paragraph","Comment"].includes(v.Position)) throw Error(`Unknown Ganjoor position: ${v.Position}`);
      blocks.push({sourceId:`${poem.Id}:${v.VOrder}`,kind:["Paragraph","Comment"].includes(v.Position)?"paragraph":"hemistich",body:v.Text,position:v.Position,verseIds:[v.VOrder]});
    }
  }
  return blocks;
}
