import fs from "node:fs";
import {spawn} from "node:child_process";
import {parse} from "dotenv";
import {assertIsolated} from "./classics-migrate.mjs";
const env=parse(fs.readFileSync(".env.classics.local"));assertIsolated(env.DATABASE_URL);
const child=spawn(process.execPath,["node_modules/next/dist/bin/next","dev","--port","3100","--hostname","127.0.0.1"],{env:{...process.env,...env},stdio:"inherit"});
child.on("exit",code=>process.exitCode=code??1);
