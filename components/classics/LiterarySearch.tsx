"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

interface LiterarySearchProps {
  initialQuery?: string;
  placeholder?: string;
  /** When provided, filters inline instead of navigating to /classics/search */
  onQueryChange?: (value: string) => void;
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function LiterarySearch({
  initialQuery = "",
  placeholder = "جست‌وجوی اثر، شاعر، نویسنده یا تالار ادبی...",
  onQueryChange,
  compact = false,
  className = "",
  ariaLabel = "جست‌وجو در قفسه کهن",
}: LiterarySearchProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);

  function handleChange(next: string) {
    setValue(next);
    if (onQueryChange) {
      onQueryChange(next);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (onQueryChange) {
      onQueryChange(value);
      return;
    }
    const trimmed = value.trim();
    router.push(
      trimmed
        ? `/classics/search?q=${encodeURIComponent(trimmed)}`
        : "/classics/search",
    );
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={`relative flex w-full items-center ${className}`}
    >
      <Search
        aria-hidden="true"
        className={`pointer-events-none absolute right-3.5 text-[var(--kohan-ink-muted)] ${
          compact ? "size-4" : "size-4.5"
        }`}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`w-full border border-[var(--kohan-border-strong)] bg-[var(--kohan-surface)] text-[var(--kohan-ink)] placeholder:text-[var(--kohan-ink-muted)] transition-colors focus:border-[var(--kohan-gold)] focus:outline-none ${
          compact
            ? "h-9 pr-10 pl-9 text-xs sm:text-sm"
            : "h-11 pr-11 pl-24 text-sm sm:h-12"
        }`}
      />
      {value ? (
        <button
          type="button"
          onClick={() => handleChange("")}
          aria-label="پاک کردن عبارت جست‌وجو"
          className={`absolute flex size-7 items-center justify-center text-[var(--kohan-ink-muted)] transition-colors hover:text-[var(--kohan-ink)] ${
            compact ? "left-1.5" : "left-20"
          }`}
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : null}
      {!compact && !onQueryChange ? (
        <button
          type="submit"
          className="absolute left-1.5 h-8 bg-[var(--kohan-ink)] px-3.5 text-xs font-semibold text-[var(--kohan-bg)] transition-opacity hover:opacity-90 sm:h-9"
        >
          جست‌وجو
        </button>
      ) : null}
    </form>
  );
}
