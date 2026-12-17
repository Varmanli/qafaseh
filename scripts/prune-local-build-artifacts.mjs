import fs from "node:fs";
import path from "node:path";

  const beforeStandalone=process.argv.includes('--before-standalone');
  const privateNames=['.local-upload-metadata','qafaseh-classics-implementation','qafaseh-classics-audit','artifacts'];
  const walk=dir=>fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]):[];
  let removed=0;
  for(const file of walk(beforeStandalone?'.next/server':'.next').filter(file=>file.endsWith('.nft.json'))){const trace=JSON.parse(fs.readFileSync(file,'utf8'));if(!Array.isArray(trace.files))continue;trace.files=trace.files.filter(entry=>{const parts=path.resolve(path.dirname(file),entry).split(path.sep);const secret=privateNames.some(name=>parts.includes(name));if(secret)removed++;return !secret;});fs.writeFileSync(file,JSON.stringify(trace));}
  const standalone=path.resolve('.next/standalone');
  for(const name of privateNames){const target=path.resolve(standalone,name);if(path.dirname(target)!==standalone)throw Error('Invalid generated artifact path');if(fs.existsSync(target))fs.rmSync(target,{recursive:true,force:true});}
  const reportDir = path.join(".local-upload-metadata", "build-privacy");
  fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(path.join(reportDir, beforeStandalone ? "build-trace-privacy.json" : "build-artifact-privacy.json"), JSON.stringify({removedPrivateTraceEntries:removed,standalonePrivateDirectoriesAbsent:privateNames.every(name=>!fs.existsSync(path.join(standalone,name)))},null,2));
