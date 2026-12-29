#!/usr/bin/env node
/* Every chip chapter has its .json, compiles, and only uses components it provides. */
import fs from "node:fs";
import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";

const shared = ["Guess", "Recall", "Crux", "DigitSum", "HalfAdderToy", "RippleStepper", "ColumnSum", "HalfAdderDiagram", "FullAdderDiagram", "ChainDiagram"];
const files = fs.readdirSync("content/chips").filter((f) => f.endsWith(".mdx"));
let bad = 0;
for (const f of files) {
  const slug = f.replace(/\.mdx$/, "");
  try {
    const src = fs.readFileSync(`content/chips/${f}`, "utf8");
    const meta = JSON.parse(fs.readFileSync(`content/chips/${slug}.json`, "utf8"));
    for (const k of ["number", "title", "minutes", "words"]) if (!(k in meta)) throw new Error(`json is missing ${k}`);
    await compile(src, { remarkPlugins: [remarkGfm] });
    const parts = fs.readFileSync(`src/components/chips/parts/${slug}/index.tsx`, "utf8");
    const prose = src.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
    for (const [, tag] of prose.matchAll(/<([A-Z]\w*)/g))
      if (!shared.includes(tag) && !new RegExp(`\\b${tag}\\b`).test(parts)) throw new Error(`<${tag}> is not provided`);
  } catch (e) {
    bad++;
    console.log(`  ${slug}: ${e.message}`);
  }
}
const listed = JSON.parse(fs.readFileSync("content/manifest.json", "utf8")).groups.find((g) => g.slug === "chips").pages.map((p) => p.slug);
for (const s of listed) if (!files.includes(`${s}.mdx`)) { bad++; console.log(`  ${s}: in the manifest but has no .mdx`); }
for (const f of files) if (!listed.includes(f.replace(/\.mdx$/, ""))) { bad++; console.log(`  ${f}: not in the manifest`); }
console.log(`${files.length} chip chapter(s) checked`);
if (bad) process.exit(1);
console.log("clean");
