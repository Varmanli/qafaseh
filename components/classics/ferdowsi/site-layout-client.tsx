"use client";

import { useLayoutEffect } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { AnalyticsTracker } from "@/components/classics/ferdowsi/analytics-tracker";
import { BackToTopButton } from "@/components/classics/ferdowsi/back-to-top-button";
import { Footer } from "@/components/classics/ferdowsi/footer";
import { Header } from "@/components/classics/ferdowsi/header";
import { useSiteChrome } from "@/components/classics/ferdowsi/site-chrome-context";

type SiteLayoutClientProps = {
  children: ReactNode;
  withHeaderOffset?: boolean;
  disableAnalytics?: boolean;
};

export function SiteLayoutClient({
  children,
  withHeaderOffset = false,
  disableAnalytics = false,
}: SiteLayoutClientProps) {
  const { isImmersiveMode } = useSiteChrome();
  const pathname = usePathname();

  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div
      data-reading-mode={isImmersiveMode ? "active" : "inactive"}
      className={`flex min-h-screen flex-col bg-background text-foreground font-sans ${
        isImmersiveMode ? "reading-mode-active" : ""
      }`}
    >
      {isImmersiveMode ? null : <Header />}
      <div className={withHeaderOffset && !isImmersiveMode ? "" : undefined}>
        {children}
      </div>
      <Footer />
      <BackToTopButton />
      {disableAnalytics ? null : <AnalyticsTracker />}
    </div>
  );
}
