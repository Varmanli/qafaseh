import fs from "node:fs/promises";
import path from "node:path";
import { categorySchema, poemSchema, ganjoorBlocks, manifestSchema } from "../lib/classics/text/ganjoor";
import { validateSource, sourceReport, type LiterarySource } from "../lib/classics/text/source";

const revision="d275703c5b535a39ccc5e62718d5b560ad3d7ad4";
const targets = {
  "vis-va-ramin": { poetId: 38, root: "/asad/veysoramin", prefix: "/asad/", title: "ویس و رامین" },
  "safarnameh-naser-khosrow": { poetId: 13, root: "/naserkhosro/safarname", prefix: "/naserkhosro/", title: "سفرنامهٔ ناصرخسرو" },
  garshaspnameh: { poetId: 52, root: "/asadi/garshaspname", prefix: "/asadi/", title: "گرشاسب‌نامه" },
  "haft-peykar": { poetId: 6, root: "/nezami/5ganj/7peykar", prefix: "/nezami/", title: "هفت‌پیکر نظامی" },
  "khosrow-va-shirin": { poetId: 6, root: "/nezami/5ganj/khosro-shirin", prefix: "/nezami/", title: "خسرو و شیرین نظامی" },
  "kalileh-va-demneh": { poetId: 49, root: "/monshi/kelile-demni", prefix: "/monshi/", title: "کلیله و دمنه — نصرالله منشی" },
  "mantiq-al-tayr": { poetId: 9, root: "/attar/manteghotteyr", prefix: "/attar/", title: "منطق‌الطیر عطار" },
  "masnavi-manavi": { poetId: 5, root: "/moulavi/masnavi", prefix: "/moulavi/", title: "مثنوی معنوی مولانا" },
  bustan: { poetId: 7, root: "/saadi/boostan", prefix: "/saadi/", title: "بوستان سعدی" },
  "divan-hafez": { poetId: 2, root: "/hafez/ghazal", prefix: "/hafez/", title: "غزلیات حافظ" },
  "robaiyat-khayyam": { poetId: 3, root: "/khayyam/robaee", prefix: "/khayyam/", title: "رباعیات خیام" },
  shahnameh: { poetId: 4, root: "/ferdousi/shahname", prefix: "/ferdousi/", title: "شاهنامه" },
  borzunameh: { poetId: 159, root: "/koosaj/borzooname", prefix: "/koosaj/", title: "برزونامه" },
  "faramarznameh": { poetId: 126, root: "/nashenas/faramarz", prefix: "/nashenas/", title: "فرامرزنامه" },
  bahmannameh: { poetId: 127, root: "/iranshan/bahman", prefix: "/iranshan/", title: "بهمن‌نامه" },
  kushnameh: { poetId: 127, root: "/iranshan/koosh", prefix: "/iranshan/", title: "کوش‌نامه" },
  shahriyarnameh: { poetId: 109, root: "/mokhtari/shahriarname", prefix: "/mokhtari/", title: "شهریارنامه" },
  golestan: { poetId: 7, root: "/saadi/golestan", prefix: "/saadi/", title: "گلستان سعدی" },
  "tarikh-beyhaqi": { poetId: 194, root: "/beyhaghi/tarikh", prefix: "/beyhaghi/", title: "تاریخ بیهقی" },
};
const workId = process.argv[2] ?? "shahnameh";
if (!(workId in targets)) throw Error("Unknown work: " + workId);
const target = targets[workId as keyof typeof targets];
const directory=path.resolve(".local-upload-metadata/classics-text",revision, ...(workId === "shahnameh" ? [] : [workId]));
const base=`https://raw.githubusercontent.com/ganjoor/ganjoor-data/${revision}/`;
async function read(relative:string):Promise<unknown> {
  if(!/^[\w/.-]+$/.test(relative) || relative.includes("..")) throw Error("Invalid source path");
  const filename=path.join(directory,relative);
  try{return JSON.parse(await fs.readFile(filename,"utf8"));}catch(e){if((e as NodeJS.ErrnoException).code!=="ENOENT")throw e;}
  let last:unknown;
  for(let attempt=0;attempt<3;attempt++)try{
    const response=await fetch(base+relative,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error(`Source HTTP ${response.status}: ${relative}`);
    const text=await response.text();const parsed=JSON.parse(text);await fs.mkdir(path.dirname(filename),{recursive:true});await fs.writeFile(filename,text);return parsed;
  }catch(e){last=e;}
  throw last;
}
async function main(){
  const sections: LiterarySource["sections"]=[];
  const sources=new Set<string>();
  async function walk(url:string,parentId:string|null){
    const category=categorySchema.parse(await read(`poets${url}/_cat.json`));
    if(category.PoetId!==target.poetId)throw Error("Unexpected poet");
    const id=`cat:${category.Id}`;
    sections.push({sourceId:id,parentId,path:url.replace(target.prefix,""),title:category.Title,sourceUrl:`https://ganjoor.net${url}`,blocks:[]});
    if(category.ChildCats.length && category.Poems.length && category.MixedModeOrder !== 0) throw Error("Unsupported mixed category order");
    // Ganjoor's zero mixed-mode order places poems (e.g. Golestan's preface) before chapters.
    // Fetch a bounded number concurrently while preserving the source array order.
    for(let start=0;start<category.Poems.length;start+=8){
      const batch=await Promise.all(category.Poems.slice(start,start+8).map(async ref=>{
        const poem=poemSchema.parse(await read(`poets${ref.FullUrl}.json`));
        if(poem.Id!==ref.Id || poem.CatId!==category.Id)throw Error("Source reference mismatch");
        if(poem.SourceName)sources.add(poem.SourceName);
        return {sourceId:`poem:${poem.Id}`,parentId:id,path:ref.FullUrl.replace(target.prefix,""),title:poem.Title,sourceUrl:`https://ganjoor.net${ref.FullUrl}`,sourceName:poem.SourceName,blocks:ganjoorBlocks(poem)};
      }));sections.push(...batch);
    }
    for(const child of category.ChildCats)await walk(child.FullUrl,id);
    console.log(JSON.stringify({category:category.Id,sections:sections.length}));
  }
  const manifest=manifestSchema.parse(await read("manifest.json"));
  if(!manifest.Poets.some(p=>p.Id===target.poetId && p.FullUrl===target.prefix.slice(0,-1))) throw Error("Provider identity changed");
  await walk(target.root,null);
  const source=validateSource({provider:"ganjoor-static",revision,workId,editionId:`${workId}-ganjoor-${revision.slice(0,12)}`,title:`${target.title} — رونویسی گنجور`,sourceUrl:`https://ganjoor.net${target.root}`,attribution:"گنجور؛ منبع ثبت‌شده: "+[...sources].join("، "),sections});
  await fs.writeFile(path.join(directory,"source.json"),JSON.stringify(source));
  await fs.writeFile(path.join(directory,"validation.json"),JSON.stringify({...sourceReport(source),revision,sourceNames:[...sources],rights:"unresolved; private development draft only",editor:null},null,2));
  console.log(JSON.stringify({file:path.join(directory,"source.json"),...sourceReport(source)}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
