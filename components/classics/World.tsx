"use client";
import type {ReactNode} from "react";
import {useTheme} from "@/components/ThemeProvider";
export function ClassicsWorld({children}:{children:ReactNode}) { const {resolvedTheme}=useTheme(); return <div className="classics-world" data-world="ferdowsi" data-theme={resolvedTheme} dir="rtl">{children}</div>; }
