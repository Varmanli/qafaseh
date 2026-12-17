import Link from "next/link";
import { BookOpen } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  className?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`border border-[var(--kohan-border)] bg-[var(--kohan-surface)] px-6 py-10 text-center sm:px-10 sm:py-12 ${className}`}
    >
      <div className="mx-auto mb-4 flex size-11 items-center justify-center border border-[var(--kohan-border-ornament)] bg-[var(--kohan-surface-subtle)] text-[var(--kohan-gold)]">
        <BookOpen className="size-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-[var(--kohan-ink)] sm:text-lg">
        {title}
      </h3>
      <p className="mx-auto mt-2.5 max-w-xl text-sm leading-7 text-[var(--kohan-ink-secondary)]">
        {description}
      </p>
      {actionLabel && actionHref ? (
        <div className="mt-6">
          <Link
            href={actionHref}
            className="inline-flex min-h-10 items-center justify-center border border-[var(--kohan-border-strong)] bg-[var(--kohan-bg-elevated)] px-5 py-2 text-sm font-semibold text-[var(--kohan-ink)] transition-colors hover:border-[var(--kohan-gold)] hover:text-[var(--kohan-gold)]"
          >
            {actionLabel}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
