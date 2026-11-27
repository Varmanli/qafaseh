"use client";
import {useClassicsPlatform} from "@/components/classics/PlatformContext";
import Link from "next/link";

const footerLinks = [
  { label: "خانه", href: "/classics/ferdowsi" },
  { label: "شخصیت‌ها", href: "/classics/ferdowsi/characters" },
  { label: "روایت‌ها", href: "/classics/ferdowsi/stories" },
  { label: "درباره شاهنامه", href: "/classics/ferdowsi/about" },
];

export function Footer() {
  const {footerLinks}=useClassicsPlatform();
  return (
    <footer className="relative border-t border-zinc-200 bg-white px-8 py-16 dark:border-white/5 dark:bg-shah-black-950">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-12">
        {/* بخش برندینگ مرکزی */}
        <div className="flex flex-col items-center text-center">
          <p className="text-[10px] font-black tracking-[0.6em] text-shah-gold-600 uppercase opacity-70">
            Ancient Wisdom
          </p>
          <h2 className="mt-3 text-5xl font-black tracking-tighter text-zinc-950 dark:text-white">
            شاهـ<span className="text-shah-gold-500">نامه</span>
          </h2>
          <p className="mt-6 max-w-md text-sm leading-7 text-zinc-500 dark:text-zinc-400">
            شاهنامه‌سرا، جهان فردوسی در قفسه کهن؛ بخشی از پلتفرم فرهنگی قفسه.
          </p>
        </div>

        {/* ناوبری ساده و افقی */}
        <nav className="flex flex-wrap justify-center gap-x-10 gap-y-4">
          {footerLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[11px] md:text-base font-black text-zinc-600 transition-colors hover:text-shah-gold-600 dark:text-zinc-400 dark:hover:text-shah-gold-500"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <nav aria-label="خدمات مرکزی قفسه" className="flex flex-wrap justify-center gap-5 text-sm"><Link href="/">بازگشت به قفسه</Link><Link href="/classics">قفسه کهن</Link>{footerLinks.filter(item=>['/terms','/privacy','/contact'].includes(item.href)).map(item=><Link key={item.href} href={item.href}>{item.href==='/contact'?'پشتیبانی قفسه':item.label}</Link>)}</nav>
        {/* خط تزیینی جداکننده */}
        <div className="flex items-center gap-4 w-full max-w-xs opacity-20">
          <div className="h-px flex-1 bg-linear-to-r from-transparent to-shah-gold-500"></div>
          <div className="h-1.5 w-1.5 rotate-45 bg-shah-gold-500"></div>
          <div className="h-px flex-1 bg-linear-to-l from-transparent to-shah-gold-500"></div>
        </div>

        {/* بخش نهایی - کپی‌رایت */}
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
            © قفسه • شاهنامه‌سرا، جهان فردوسی در قفسه کهن
          </p>
        </div>
      </div>
    </footer>
  );
}
