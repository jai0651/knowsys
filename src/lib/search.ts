import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { allPages, groups, isAws, isChip, ownRoute } from "./manifest";
import { allPosts } from "./posts";
import { allProjects } from "./projects";

export interface Hit {
  /** page slug */
  s: string;
  /** page title */
  t: string;
  /** group name */
  g: string;
  /** kind: chapter or section */
  k: "page" | "section";
  /** section heading, when k === "section" */
  h?: string;
  /** anchor id */
  a?: string;
  /** searchable text */
  x: string;
  /** chapter number */
  n: string;
  status: string;
  /** explicit destination, for hits that are not chapters */
  u?: string;
}

const strip = (s: string) =>
  s
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[A-Z][A-Za-z]*[\s\S]*?\/>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`>#|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Built at build time and served as a static JSON file. Sections are indexed
 *  separately from chapters so a search for "false sharing" lands on the
 *  section that covers it, not just on the chapter that mentions it. */
export function buildIndex(): Hit[] {
  const dir = path.join(process.cwd(), "content/chapters");
  const out: Hit[] = [];

  for (const p of allPages) {
    const g = groups.find((x) => x.slug === p.groupSlug)!;
    let body = "";
    const file = path.join(dir, isChip(p) ? `../chips/${p.slug}.mdx` : `${p.slug}.mdx`);
    if (fs.existsSync(file)) body = matter(fs.readFileSync(file, "utf8")).content;

    out.push({
      s: p.slug, t: p.title, g: g.name, k: "page", n: p.num,
      status: p.status, ...(ownRoute(p) && { u: p.href }),
      x: `${p.title} ${p.short} ${p.hook} ${strip(body).slice(0, 400)}`.toLowerCase(),
    });

    if (isAws(p)) {
      const meta = JSON.parse(fs.readFileSync(path.join(process.cwd(), `content/aws/${p.slug}.json`), "utf8"));
      for (const c of meta.chapters) {
        out.push({
          s: p.slug, t: p.title, g: g.name, k: "section", n: p.num, status: p.status, u: p.href,
          h: c.title, a: c.id, x: `${c.title} ${c.intro} ${c.learn} ${c.takeaway}`.toLowerCase(),
        });
      }
    }

    if (!body) continue;
    const re =
      /<SectionHeading\s+n="([^"]+)"(?:\s+cmd="[^"]*")?\s+id="([^"]+)"\s*>([\s\S]*?)<\/SectionHeading>|<Sub\s+n="([^"]+)"\s+title="([^"]+)"/g;
    const marks = [...body.matchAll(re)];
    marks.forEach((m, i) => {
      const heading = (m[3] ?? m[5] ?? "").replace(/<[^>]+>/g, "").trim();
      const anchor = m[2] ?? `s${(m[4] ?? "").replace(/\./g, "-")}`;
      const from = m.index! + m[0].length;
      const to = i + 1 < marks.length ? marks[i + 1].index! : body.length;
      out.push({
        s: p.slug, t: p.title, g: g.name, k: "section", n: p.num,
        status: p.status, h: heading, a: anchor, ...(ownRoute(p) && { u: p.href }),
        x: `${heading} ${strip(body.slice(from, to)).slice(0, 700)}`.toLowerCase(),
      });
    });
  }

  for (const p of allPosts()) {
    out.push({
      s: p.slug, t: p.title, g: "Field notes", k: "page", n: "✎",
      status: "live", u: `/blog/${p.slug}`,
      x: `${p.title} ${p.dek} ${p.tags.join(" ")} ${strip(p.body).slice(0, 1200)}`.toLowerCase(),
    });
  }
  for (const p of allProjects()) {
    out.push({
      s: p.slug, t: `Build ${p.title}`, g: "Projects", k: "page", n: "⚒",
      status: "live", u: `/projects/${p.slug}`,
      x: `${p.title} ${p.tagline} ${p.languages.join(" ")} ${strip(p.body).slice(0, 1200)}`.toLowerCase(),
    });
  }
  return out;
}
