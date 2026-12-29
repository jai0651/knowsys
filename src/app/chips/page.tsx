import Link from "next/link";
import { TopNav } from "@/components/top-nav";
import { Sidebar } from "@/components/sidebar";
import { CardGrid } from "@/components/card-grid";
import { groups } from "@/lib/manifest";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "/chips",
  "Chips: from adding two bits to running a model",
  "24 chapters on digital design, computer architecture, GPUs and AI accelerators, with diagrams, things to click and Verilog and Python labs.",
);

export default function ChipsPage() {
  const chips = groups.find((g) => g.slug === "chips")!;
  return (
    <>
      <TopNav />
      <div className="mx-auto flex max-w-[1560px] gap-2 px-4 pt-8 sm:px-6">
        <Sidebar currentSlug={chips.pages[0].slug} />
        <main className="min-w-0 flex-1 pb-24 sm:px-6">
          <h1 className="mb-3 text-[42px] font-extrabold tracking-[-0.035em] text-ink sm:text-[52px]">
            <span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">Chips</span>
          </h1>
          <p className="mb-6 max-w-2xl text-[16.5px] leading-relaxed text-muted">
            From adding two bits to running a model on your own design. {chips.pages.length} chapters in six
            seasons; read them in order the first time.
          </p>
          <div className="mb-12 flex flex-wrap gap-3">
            <Link href={chips.pages[0].href} className="rounded-[10px] bg-accent px-4 py-2.5 text-[14px] font-semibold text-on-accent">
              Start with chapter 1
            </Link>
            <Link href="/roadmaps#chip" className="rounded-[10px] border border-line-2 bg-surface px-4 py-2.5 text-[14px] font-semibold text-ink hover:border-accent">
              See the build path
            </Link>
            <a href="/chips/chips-labs.zip" className="rounded-[10px] border border-line-2 bg-surface px-4 py-2.5 text-[14px] font-semibold text-ink hover:border-accent">
              Download the labs (zip)
            </a>
          </div>
          <CardGrid pages={chips.pages} colour={chips.colour} />
        </main>
      </div>
    </>
  );
}
