import fs from "node:fs";
import {spawnSync} from "node:child_process";
import {parse} from "dotenv";
import {assertIsolated} from "./classics-migrate.mjs";
const env={...process.env,...parse(fs.readFileSync(".env.classics.local"))};
assertIsolated(env.DATABASE_URL);
delete env.SMS_DEV_MODE;delete env.EMAIL_DEV_MODE;
const commands={
 typecheck:["node_modules/typescript/bin/tsc","--noEmit","--incremental","false"],
 lint:["node_modules/eslint/bin/eslint.js","."],
 build:["node_modules/next/dist/bin/next","build"],
 test:["node_modules/tsx/dist/cli.mjs","--test","--test-concurrency=1","lib/**/*.test.ts"],
};
for(const name of process.argv.slice(2).length?process.argv.slice(2):Object.keys(commands)){
 if(!commands[name])throw Error("Unknown check");
 const result=spawnSync(process.execPath,commands[name],{env,encoding:"utf8",maxBuffer:30000000});
 if(name==='build'&&result.status===0){const cleanup=spawnSync(process.execPath,['scripts/prune-local-build-artifacts.mjs'],{encoding:'utf8'});if(cleanup.status!==0)throw Error('Build privacy verification failed: '+cleanup.stderr);}
 fs.writeFileSync(`qafaseh-classics-implementation/final-${name}.log`,(result.stdout??"")+(result.stderr??""));
 console.log(JSON.stringify({check:name,status:result.status,tail:((result.stdout??"")+(result.stderr??"")).slice(-700)}));
 if(result.status!==0){process.exitCode=result.status??1;break;}
}
