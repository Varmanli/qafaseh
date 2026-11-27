import type {ReactNode} from "react";
import {notFound} from "next/navigation";
export default function Layout({children}:{children:ReactNode}){if(process.env.CLASSICS_ENABLED!=="true")notFound();return children;}
