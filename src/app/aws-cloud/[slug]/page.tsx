import { notFound } from "next/navigation";
import { TopNav } from "@/components/top-nav";
import { Sidebar } from "@/components/sidebar";
import { SpineRail } from "@/components/spine-rail";
import { MobileToc } from "@/components/mobile-toc";
import { ReadingProgress } from "@/components/reading-progress";
import { ChapterHeader } from "@/components/chapter-header";
import { Notes } from "@/components/notes/notes";
import Link from "next/link";
import { allPages, isAws, neighbours, pageBySlug, colourOf } from "@/lib/manifest";
import { pageMeta } from "@/lib/site";
import { readAws } from "@/lib/aws";

/* Each module is loaded only on its own page, so the 3D libraries stay off the rest. */
const MODULES: Record<string, { load: () => Promise<{ default: React.ComponentType<{ after: { href: string; kicker: string; label: string } }> }>; chapter: string }> = {
  "request-journey": { load: () => import("@/components/aws/journey/Page"), chapter: "34-load-balancing" },
  "security-groups-vs-nacls": { load: () => import("@/components/aws/sg/Page"), chapter: "33-vpc-networking" },
  "route-tables": { load: () => import("@/components/aws/routes/Page"), chapter: "33-vpc-networking" },
  "iam-roles-and-policies": { load: () => import("@/components/aws/iam/Page"), chapter: "37-iam-security-boundary" },
  "ecs": { load: () => import("@/components/aws/ecs/Page"), chapter: "36-compute-abstractions" },
  "auto-scaling": { load: () => import("@/components/aws/asg/Page"), chapter: "36-compute-abstractions" },
  "cloudfront-and-route53": { load: () => import("@/components/aws/edge/Page"), chapter: "35-dns-tls-edge" },
  "s3": { load: () => import("@/components/aws/s3/Page"), chapter: "32-object-storage-s3" },
  "lambda": { load: () => import("@/components/aws/lambda/Page"), chapter: "36-compute-abstractions" },
};

export const dynamicParams = false;
export function generateStaticParams() {
  return allPages.filter(isAws).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = pageBySlug(slug);
  return page ? pageMeta(page.href, page.title, page.hook) : {};
}

export default async function AwsModulePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = pageBySlug(slug);
  const entry = MODULES[slug];
  if (!page || !entry) notFound();
  const { default: Body } = await entry.load();
  const meta = readAws(slug);
  const { next } = neighbours(slug);
  const chapter = pageBySlug(entry.chapter)!;
  const after = next
    ? { href: next.href, kicker: `Next module · ${next.num}`, label: next.title }
    : { href: "/aws-cloud", kicker: "Done", label: "Back to all modules" };
  /* the 3D walkthrough needs the width the section rail would take */
  const wide = slug === "request-journey";
  const minutes = meta.chapters.reduce((sum, c) => sum + c.min, 0);
  const outline = meta.chapters.map((c, i) => ({ id: c.id, n: String(i + 1).padStart(2, "0"), label: c.short, subs: [] }));

  return (
    <>
      <TopNav />
      <ReadingProgress />
      <div className="mx-auto flex max-w-[1620px] gap-8 px-5 sm:px-6">
        <Sidebar currentSlug={slug} />
        <main className="min-w-0 flex-1 pb-28 pt-9">
          <div className={wide ? "mx-auto max-w-[1280px]" : "mx-auto max-w-[1040px]"}>
            <ChapterHeader page={page} colour={colourOf(page)} fm={{ dek: meta.dek, readingTime: `${minutes} min` }} outline={outline} />
            <p className="mb-8 text-[14.5px] text-muted">
              Read alongside: <Link href={chapter.href} className="font-semibold text-accent underline underline-offset-2">{chapter.title}</Link>
            </p>
            <article id="chapter-body"><Body after={after} /></article>
          </div>
        </main>
        {!wide && <SpineRail spine={outline} minutes={minutes} />}
      </div>
      <MobileToc items={outline} />
      <Notes title={page.title} />
    </>
  );
}
