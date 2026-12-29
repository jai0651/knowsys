import { TopNav } from "@/components/top-nav";
import { Sidebar } from "@/components/sidebar";
import { CardGrid } from "@/components/card-grid";
import { groups } from "@/lib/manifest";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta("/aws-cloud", "AWS-Cloud: see how AWS works", "AWS taught with diagrams you step through and settings you can change and break.");

export default function AwsCloudPage() {
  const aws = groups.find((g) => g.slug === "aws-cloud")!;
  return (
    <>
      <TopNav />
      <div className="mx-auto flex max-w-[1560px] gap-2 px-4 pt-8 sm:px-6">
        <Sidebar currentSlug={aws.pages[0].slug} />
        <main className="min-w-0 flex-1 pb-24 sm:px-6">
          <h1 className="mb-3 text-[42px] font-extrabold tracking-[-0.035em] text-ink sm:text-[52px]">
            <span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">AWS-Cloud</span>
          </h1>
          <p className="mb-12 max-w-2xl text-[16.5px] leading-relaxed text-muted">
            AWS taught with diagrams you step through and settings you can change and break.
          </p>
          <CardGrid pages={aws.pages} colour={aws.colour} />
        </main>
      </div>
    </>
  );
}
