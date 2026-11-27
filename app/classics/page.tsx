import {db} from "@/db";
import {literaryWorlds} from "@/db/classics";
import Link from "next/link";
import PublicShell from "@/components/PublicShell";
export const metadata={title:"قفسه کهن",robots:{index:false,follow:false},alternates:{canonical:"/classics"}};
export const dynamic="force-dynamic";
export default async function Page(){const worlds=await db.select().from(literaryWorlds);return <PublicShell><section className="mx-auto max-w-5xl px-6 py-20"><h1 className="text-3xl font-bold">قفسه کهن</h1>{worlds.map(world=><Link key={world.id} className="mt-8 block underline" href={`/classics/${world.slug}`}>{world.title}</Link>)}</section></PublicShell>;}
