import "server-only";
import {readFile} from "node:fs/promises";
import {resolve,sep} from "node:path";
import {Readable} from "node:stream";
import {getConfiguredUploadDriver} from "@/lib/server/upload-storage";
import {readStoredObject} from "@/lib/server/s3";
import {getContentTypeForPath} from "@/lib/classics/ferdowsi/uploads";
export async function getArvanObject(key:string) {
 const objectKey=`classics/ferdowsi/source/${key}`;
 if(getConfiguredUploadDriver()==="s3") return readStoredObject(objectKey);
 const root=resolve(process.cwd(),"public/uploads/classics/ferdowsi/source");
 const file=resolve(root,key);
 if(!file.startsWith(root+sep)) throw new Error("Invalid media path");
 let bytes:Buffer;
 try{bytes=await readFile(file)}catch(error){if(error instanceof Error && "code" in error && error.code==="ENOENT")throw Object.assign(new Error("Not found"),{name:"NoSuchKey"});throw error;}
 return {Body:Readable.from(bytes),ContentLength:bytes.length,ContentType:getContentTypeForPath(file)};
}
export async function headArvanObject(key:string) {const object=await getArvanObject(key); if(object.Body instanceof Readable)object.Body.destroy();return object;}
