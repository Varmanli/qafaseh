import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

interface EditorialSectionProps {
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  borderTop?: boolean;
  mutedSurface?: boolean;
  children: ReactNode;
  className?: string;
}

export function EditorialSection({
  id,
  eyebrow,
  title,
  description,
  actionLabel,
  actionHref,
  borderTop = true,
  mutedSurface = false,
  children,
  className = "",
}: EditorialSectionProps) {
  return (
    <section
      id={id}
      className={`kohan-section ${
        borderTop ? "border-t border-[var(--kohan-border)]" : ""
      } ${mutedSurface ? "bg-[var(--kohan-bg-elevated)]" : ""} ${className}`}
    >
      <div className="kohan-container">
        <header className="mb-8 flex flex-col gap-4 sm:mb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            {eyebrow ? (
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--kohan-gold)]">
                <span
                  aria-hidden="true"
                  className="inline-block h-px w-6 bg-[var(--kohan-gold)]"
                />
                <span>{eyebrow}</span>
              </p>
            ) : null}
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--kohan-ink)] sm:text-3xl">
              {title}
            </h2>
            {description ? (
              <p className="mt-3 text-sm leading-8 text-[var(--kohan-ink-secondary)] sm:text-base">
                {description}
              </p>
            ) : null}
          </div>

          {actionLabel && actionHref ? (
            <Link
              href={actionHref}
              className="group inline-flex shrink-0 items-center gap-2 self-start border-b border-[var(--kohan-border-ornament)] pb-1 text-sm font-semibold text-[var(--kohan-ink)] transition-colors hover:border-[var(--kohan-gold)] hover:text-[var(--kohan-gold)] lg:self-end"
            >
              <span>{actionLabel}</span>
              <ArrowLeft
                aria-hidden="true"
                className="size-4 transition-transform group-hover:-translate-x-0.5"
              />
            </Link>
          ) : null}
        </header>

        {children}
      </div>
    </section>
  );
}
