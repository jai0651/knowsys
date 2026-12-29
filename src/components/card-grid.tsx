import type { Page } from "@/lib/manifest";
import { PageCard } from "./page-card";

/* Cards for one part of the course, under season headings where it has them. */
export function CardGrid({ pages, colour }: { pages: Page[]; colour: string }) {
  const seasons = [...new Set(pages.map((p) => p.season ?? ""))];
  return (
    <>
      {seasons.map((season) => (
        <div key={season} className="mb-6 last:mb-0">
          {season && <h3 className="mb-2.5 text-[14px] font-semibold text-ink">{season}</h3>}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {pages.filter((p) => (p.season ?? "") === season).map((p) => (
              <PageCard key={p.slug} page={p} colour={colour} />
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
