import {getCurrentUser} from '@/lib/auth/session';
import {isAdmin} from '@/lib/auth/roles';
import {getSiteNavigationMenus} from '@/lib/layout/navigation-settings';
import {ClassicsPlatformProvider} from '@/components/classics/PlatformContext';
import { Vazirmatn } from "next/font/google";
import type {ReactNode} from "react";
import type {Metadata} from "next";
import {ClassicsWorld} from "@/components/classics/World";
import "../classics.css";
const vazir=Vazirmatn({variable:"--font-vazir",subsets:["arabic","latin"],display:"swap"});
export const metadata:Metadata={title:{default:"شاهنامه‌سرا | قفسه کهن",template:"%s | شاهنامه‌سرا"},robots:{index:false,follow:false},alternates:{canonical:"/classics/ferdowsi"}};
export default async function Layout({children}:{children:ReactNode}) { const [user,navigation]=await Promise.all([getCurrentUser(),getSiteNavigationMenus()]); const account=user?{name:user.name,email:user.email,image:user.image,username:user.username}:null;return <ClassicsPlatformProvider user={account} isAdmin={isAdmin(user)} footerLinks={navigation.footer}><div className={vazir.variable}><ClassicsWorld>{children}</ClassicsWorld></div></ClassicsPlatformProvider>; }
