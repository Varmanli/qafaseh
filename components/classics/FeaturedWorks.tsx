import type {
  ClassicalWork,
  LiteraryCategorySlug,
} from "@/lib/classics/catalog";
import { EditorialSection } from "./EditorialSection";
import { WorkCard } from "./WorkCard";

interface FeaturedWorksProps {
  title?: string;
  eyebrow?: string;
  description?: string;
  works: ClassicalWork[];
  categoryContext?: LiteraryCategorySlug;
  actionLabel?: string;
  actionHref?: string;
  borderTop?: boolean;
  mutedSurface?: boolean;
}

export function FeaturedWorks({
  title = "آثار برجسته",
  eyebrow = "گزیدهٔ گنجینه",
  description = "آثار بنیادین نظم و نثر پارسی که شالودهٔ قفسه کهن را می‌سازند؛ با نمایش روشن وضعیت انتشار هر اثر.",
  works,
  categoryContext,
  actionLabel = "مشاهدهٔ همه آثار",
  actionHref = "/classics/works",
  borderTop = true,
  mutedSurface = false,
}: FeaturedWorksProps) {
  if (!works.length) return null;

  return (
    <EditorialSection
      id="featured-works"
      eyebrow={eyebrow}
      title={title}
      description={description}
      actionLabel={actionLabel}
      actionHref={actionHref}
      borderTop={borderTop}
      mutedSurface={mutedSurface}
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {works.map((work) => (
          <WorkCard
            key={work.id}
            work={work}
            categoryContext={categoryContext}
          />
        ))}
      </div>
    </EditorialSection>
  );
}
