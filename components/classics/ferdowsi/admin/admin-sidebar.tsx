"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FiBookOpen,
  FiGitBranch,
  FiHome,
  FiMail,
  FiSettings,
  FiUsers,
} from "react-icons/fi";



const menuItems = [
  { label: "داشبورد", href: "/admin/classics/ferdowsi", icon: FiHome, hint: "نمای کلی" },
  {
    label: "شخصیت‌ها",
    href: "/admin/classics/ferdowsi/characters",
    icon: FiUsers,
    hint: "ناموران",
  },
  {
    label: "تبارنامه‌ها",
    href: "/admin/classics/ferdowsi/lineages",
    icon: FiGitBranch,
    hint: "خاندان‌ها",
  },
  {
    label: "روایت‌ها",
    href: "/admin/classics/ferdowsi/stories",
    icon: FiBookOpen,
    hint: "روایت‌ها",
  },
  {
    label: "پیام‌های قدیمی",
    href: "/admin/classics/ferdowsi/contact-messages",
    icon: FiMail,
    hint: "ارتباطات",
  },
  { label: "تنظیمات", href: "/admin/classics/ferdowsi/settings", icon: FiSettings, hint: "سایت" },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin/classics/ferdowsi") {
    return pathname === "/admin/classics/ferdowsi";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminMobileNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-shah-gold-500/10 bg-white/82 px-3 py-3 shadow-lg shadow-shah-black-900/5 backdrop-blur-2xl dark:border-white/10 dark:bg-[#0f0f10]/90">
      <div className="mb-3 flex items-center justify-between gap-3">
        <Link
          href="/admin/classics/ferdowsi"
          className="flex min-w-0 items-center gap-2 rounded-2xl text-foreground dark:text-white"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-shah-lapis-900 text-sm font-black text-shah-gold-200 dark:bg-shah-gold-500 dark:text-shah-black-950">
            ش
          </span>

          <span className="min-w-0">
            <span className="block truncate text-base font-black">
              پنل مدیریت
            </span>
            <span className="block truncate text-[11px] font-bold text-muted-foreground">
              قفسه کهن · جهان فردوسی
            </span>
          </span>
        </Link>

        <Link href="/admin" className="text-xs font-bold hover:underline">مدیریت قفسه</Link>
      </div>

      <nav className="flex gap-2 overflow-x-auto pb-0.5 no-scrollbar">
        {menuItems.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-black transition-all duration-200 ${
                active
                  ? "bg-shah-lapis-900 text-shah-gold-100 shadow-md shadow-shah-lapis-900/15 dark:bg-shah-gold-500 dark:text-shah-black-950"
                  : "border border-shah-gold-500/10 bg-white/58 text-foreground/78 hover:bg-shah-gold-500/8 hover:text-foreground dark:border-white/8 dark:bg-white/4.5 dark:text-zinc-300 dark:hover:bg-white/7.5 dark:hover:text-white"
              }`}
            >
              <Icon className="size-4" aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
