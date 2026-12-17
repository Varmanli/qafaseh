import type { ReactNode } from "react";
import "@/app/classics/classical.css";
import "@/app/classics/homepage.css";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/auth/roles";
import { getSiteSettings } from "@/lib/settings/service";
import type { LiteraryCategorySlug } from "@/lib/classics/catalog";
import { HOME_REGIONS, homeLinks } from "@/lib/classics/home-customization";
import { getHomeCustomization } from "@/lib/classics/home-customization-service";
import { HomeCustomizationProvider } from "./HomeCustomization";
import { ClassicalHomeFooter } from "./ClassicalHomeFooter";
import { ClassicalMobileNav } from "./ClassicalMobileNav";
import { ClassicalHeader } from "./ClassicalHeader";
import { ClassicalThemeRoot } from "./ClassicalThemeRoot";

interface ClassicalShellProps {
  children: ReactNode;
  activeCategorySlug?: LiteraryCategorySlug;
  homepage?: boolean;
  directory?: boolean;
}

export async function ClassicalShell({
  children,
  activeCategorySlug,
  homepage = false,
  directory = false,
}: ClassicalShellProps) {
  const [user, settings, homeConfig] = await Promise.all([
    getCurrentUser(),
    getSiteSettings(),
    getHomeCustomization(),
  ]);

  const canCustomize = !!user && isAdmin(user);
  const definitions = homepage ? HOME_REGIONS : { header: HOME_REGIONS.header, footer: HOME_REGIONS.footer };

  const account = user
    ? {
        name: user.name,
        email: user.email,
        image: user.image,
        username: user.username,
      }
    : null;

  const branding = {
    logoUrl: settings.logoUrl,
    logoLightUrl: settings.logoLightUrl,
    logoDarkUrl: settings.logoDarkUrl,
    siteName: settings.siteName,
  };

  return (
    <HomeCustomizationProvider isAdmin={canCustomize} config={homeConfig} definitions={canCustomize ? definitions : {}}>
    <ClassicalThemeRoot activeCategorySlug={activeCategorySlug} homepage={homepage || directory} directory={directory}>
      <ClassicalHeader
        customization={homeConfig}
        branding={branding}
        user={account}
        isAdmin={user ? isAdmin(user) : false}
        activeCategorySlug={activeCategorySlug}
        homepage
      />
      <main className="flex-1">{children}</main>
      <ClassicalHomeFooter customization={homeConfig} />
      <ClassicalMobileNav links={homeLinks(homeConfig, "header", "bottomMenu")} />
    </ClassicalThemeRoot>
    </HomeCustomizationProvider>
  );
}
