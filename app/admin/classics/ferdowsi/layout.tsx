import "@/app/classics/classics.css";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/admin/permissions";
import { AdminShell } from "@/components/classics/ferdowsi/admin/admin-shell";
import { ClassicsWorld } from "@/components/classics/World";
export default async function Layout({children}:{children:ReactNode}) { await requireAdmin(); return <ClassicsWorld><AdminShell>{children}</AdminShell></ClassicsWorld>; }
