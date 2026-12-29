import type { Metadata } from "next";
import fs from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import Link from "next/link";
import { TopNav } from "@/components/top-nav";
import { Sidebar } from "@/components/sidebar";
import { SpineRail } from "@/components/spine-rail";
import { MobileToc } from "@/components/mobile-toc";
import { ChapterHeader } from "@/components/chapter-header";
import GithubSlugger from "github-slugger";
import rehypeSlug from "rehype-slug";
import { pageBySlug, neighbours, colourOf } from "@/lib/manifest";
import { ReadingProgress } from "@/components/reading-progress";
import { Notes } from "@/components/notes/notes";
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import remarkGfm from "remark-gfm";
import { allChapters } from "@/lib/chips";
import { pageMeta } from "@/lib/site";
import * as diagrams from "@/components/chips/diagrams";
import { Guess, DigitSum, HalfAdderToy, RippleStepper, Recall, Para, LostList } from "@/components/chips/widgets";
import "../chips.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return allChapters().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = allChapters().find((x) => x.slug === slug);
  return c ? pageMeta(`/chips/${slug}`, c.title, `Chapter ${c.number} of the chip course: ${c.title}.`) : {};
}

const components = {
  ...diagrams,
  Guess, DigitSum, HalfAdderToy, RippleStepper, Recall,
  p: Para,
  Crux: ({ children }: { children: React.ReactNode }) => (
    <div className="box crux"><div className="box-label">The question for this chapter</div>{children}</div>
  ),
  table: (props: React.ComponentProps<"table">) => <div className="table-scroll"><table {...props} /></div>,
  a: (props: React.ComponentProps<"a">) => <a {...props} target="_blank" rel="noreferrer" />,
};

export default async function ChipChapter({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = allChapters().find((c) => c.slug === slug);
  const page = pageBySlug(slug);
  if (!meta || !page) notFound();
  /* Diagrams and widgets that belong to this chapter only. */
  const parts = { ...(await import(`@/components/chips/parts/${slug}`)) };
  const source = await fs.readFile(path.join(process.cwd(), "content/chips", `${slug}.mdx`), "utf8");
  const { default: Body } = await evaluate(source, { ...runtime, remarkPlugins: [remarkGfm], rehypePlugins: [rehypeSlug] });
  /* The same ids rehype-slug gives the headings, for the "On this page" rail. */
  const slugger = new GithubSlugger();
  const outline = [...source.replace(/```[\s\S]*?```/g, "").matchAll(/^## (.+)$/gm)].map((m, i) => ({
    id: slugger.slug(m[1]),
    n: String(i + 1).padStart(2, "0"),
    label: m[1].replace(/`/g, ""),
    subs: [],
  }));
  const { prev, next } = neighbours(slug);

  return (
    <>
      <TopNav />
      <ReadingProgress />
      <div className="mx-auto flex max-w-[1480px] gap-10 px-5 sm:px-6">
        <Sidebar currentSlug={slug} />

        <main className="min-w-0 flex-1 pb-28 pt-9">
          <div className="mx-auto max-w-[740px]">
            <ChapterHeader page={page} colour={colourOf(page)} fm={{ readingTime: `${meta.minutes} min` }} outline={outline} />

            <div className="chips pr-8">
              <details className="box">
                <summary className="box-label">Words in this chapter</summary>
                <dl>{meta.words.map(([w, m]) => <div key={w}><dt><b>{w}</b></dt><dd className="dim">{m}</dd></div>)}</dl>
              </details>
              <article id="chapter-body"><Body components={{ ...components, ...parts }} /></article>
              <LostList />
            </div>

            <nav className="mt-20 grid gap-3 border-t border-line pt-8 sm:grid-cols-2">
              {prev ? (
                <Link href={prev.href} className="rounded-xl border border-line bg-surface p-4 shadow-[var(--shadow)] transition hover:border-accent">
                  <div className="mb-1 text-[12.5px] text-faint">← Previous · {prev.num}</div>
                  <div className="text-[16.5px] font-bold leading-snug text-ink">{prev.title}</div>
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link href={next.href} className="rounded-xl border border-line bg-surface p-4 text-right shadow-[var(--shadow)] transition hover:border-accent sm:col-start-2">
                  <div className="mb-1 text-[12.5px] text-faint">Next · {next.num} →</div>
                  <div className="text-[16.5px] font-bold leading-snug text-ink">{next.title}</div>
                </Link>
              )}
            </nav>
          </div>
        </main>

        <SpineRail spine={outline} minutes={meta.minutes} />
      </div>
      <MobileToc items={outline} />
      <Notes title={meta.title} />
    </>
  );
}
