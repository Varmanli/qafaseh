"use client";

import Link from "next/link";
import type { HomeLink } from "@/lib/classics/home-customization";
import { usePathname } from "next/navigation";
import { ArrowRight, BookOpen, Feather, Home, Compass } from "lucide-react";

const items = [
  { href: "/classics", label: "خانه", icon: Home },
  { href: "/classics/works", label: "آثار", icon: BookOpen },
  { href: "/classics/authors", label: "شاعران", icon: Feather },
  { href: "/classics/categories", label: "جهان‌های ادبی", icon: Compass },
  { href: "/", label: "بازگشت به قفسه", icon: ArrowRight },
];

export function ClassicalMobileNav({ links }: { links?: HomeLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="ناوبری پایین قفسه کهن" className="classical-bottom-nav" dir="rtl">
      <div>
        {(links || items).map(({ href, label }, index) => {
          const Icon = items.find(item => item.href === href)?.icon ?? items[index % items.length].icon;
          const active = href === "/classics"
            ? pathname === href
            : href === "/classics/categories"
              ? pathname === href || pathname.startsWith("/classics/categories/")
              : href !== "/" && (pathname === href || pathname.startsWith(`${href}/`));
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}>
              <span className="classical-bottom-icon"><Icon aria-hidden="true" size={21} strokeWidth={active ? 2.2 : 1.7} /></span>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
