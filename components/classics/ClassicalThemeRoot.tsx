"use client";

import type { ReactNode } from "react";
import { useTheme } from "@/components/ThemeProvider";
import type { LiteraryCategorySlug } from "@/lib/classics/catalog";

interface ClassicalThemeRootProps {
  children: ReactNode;
  activeCategorySlug?: LiteraryCategorySlug;
  homepage?: boolean;
  directory?: boolean;
}

export function ClassicalThemeRoot({
  children,
  activeCategorySlug,
  homepage = false,
  directory = false,
}: ClassicalThemeRootProps) {
  const { resolvedTheme } = useTheme();

  return (
    <div
      dir="rtl"
      data-theme={resolvedTheme}
      data-category={activeCategorySlug}
      className={`classical-root flex min-h-screen flex-col overflow-x-clip${homepage ? " classical-home" : ""}${directory ? " classical-directory" : ""}`}
    >
      {children}
    </div>
  );
}
