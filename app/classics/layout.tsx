import type { ReactNode } from "react";
import { notFound } from "next/navigation";

export default function ClassicsLayout({ children }: { children: ReactNode }) {
  if (process.env.CLASSICS_ENABLED === "false") {
    notFound();
  }
  return children;
}
