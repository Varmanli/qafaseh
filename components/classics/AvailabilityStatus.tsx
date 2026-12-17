import {
  PUBLICATION_STATUS_META,
  type PublicationStatus,
} from "@/lib/classics/catalog";

interface AvailabilityStatusProps {
  status: PublicationStatus;
  compact?: boolean;
  className?: string;
}

const statusStyles: Record<PublicationStatus, React.CSSProperties> = {
  available: {
    backgroundColor: "var(--kohan-status-available-bg)",
    color: "var(--kohan-status-available-fg)",
    borderColor: "var(--kohan-status-available-border)",
  },
  in_progress: {
    backgroundColor: "var(--kohan-status-progress-bg)",
    color: "var(--kohan-status-progress-fg)",
    borderColor: "var(--kohan-status-progress-border)",
  },
  upcoming: {
    backgroundColor: "var(--kohan-status-upcoming-bg)",
    color: "var(--kohan-status-upcoming-fg)",
    borderColor: "var(--kohan-status-upcoming-border)",
  },
  planned: {
    backgroundColor: "var(--kohan-status-planned-bg)",
    color: "var(--kohan-status-planned-fg)",
    borderColor: "var(--kohan-status-planned-border)",
  },
};

export function AvailabilityStatus({
  status,
  compact = false,
  className = "",
}: AvailabilityStatusProps) {
  const meta = PUBLICATION_STATUS_META[status];

  return (
    <span
      style={statusStyles[status]}
      title={meta.description}
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-0.5 text-[11px] font-semibold leading-5 ${className}`}
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-current opacity-80"
      />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
