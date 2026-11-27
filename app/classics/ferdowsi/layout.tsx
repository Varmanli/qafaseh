import { Vazirmatn } from "next/font/google";
import type {ReactNode} from "react";
import type {Metadata} from "next";
import {ClassicsWorld} from "@/components/classics/World";
import "../classics.css";
const vazir=Vazirmatn({variable:"--font-vazir",subsets:["arabic","latin"],display:"swap"});
export const metadata:Metadata={title:{default:"شاهنامه‌سرا | قفسه کهن",template:"%s | شاهنامه‌سرا"},robots:{index:false,follow:false},alternates:{canonical:"/classics/ferdowsi"}};
export default function Layout({children}:{children:ReactNode}) { return <div className={vazir.variable}><ClassicsWorld>{children}</ClassicsWorld></div>; }
