import { ogImage, OG_SIZE } from "@/lib/og";
import { pageBySlug } from "@/lib/manifest";
import { allChapters } from "@/lib/chips";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "KnowSys chip chapter";

export function generateStaticParams() {
  return allChapters().map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const p = pageBySlug((await params).slug);
  return ogImage({ kicker: `Chips · Chapter ${p?.num ?? ""}`, title: p?.title ?? "KnowSys", dek: p?.hook });
}
