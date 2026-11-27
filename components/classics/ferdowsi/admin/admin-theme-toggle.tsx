"use client";
import { useTheme } from "@/components/ThemeProvider";
export function AdminThemeToggle(){ const {resolvedTheme:theme,setTheme}=useTheme();
  return (
    <div
      className="grid w-full grid-cols-2 rounded-2xl border border-zinc-200 bg-zinc-100 p-1 text-xs font-black shadow-inner dark:border-white/10 dark:bg-white/5"
      role="group"
      aria-label="انتخاب حالت نمایش"
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={`h-10 rounded-xl transition ${
          theme === "light"
            ? "bg-white text-zinc-950 shadow-sm"
            : "text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        }`}
        aria-pressed={theme === "light"}
      >
        روشن
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={`h-10 rounded-xl transition ${
          theme === "dark"
            ? "bg-shah-lapis-900 text-shah-gold-300 shadow-sm"
            : "text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        }`}
        aria-pressed={theme === "dark"}
      >
        تاریک
      </button>
    </div>
  );
}
