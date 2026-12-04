#!/usr/bin/env node
/* Compile each given .mdx file with @mdx-js/mdx. Catches what check-mdx.mjs
   misses, such as an unclosed <Sub> or mismatched tags, without a full build.
     node scripts/check-mdx-compile.mjs content/chapters/01-cpu-architecture.mdx */
import { readFileSync } from "node:fs";
import { compile } from "@mdx-js/mdx";

let bad = 0;
for (const file of process.argv.slice(2)) {
  try {
    await compile(readFileSync(file, "utf8"), { jsx: true });
    console.log(`ok   ${file}`);
  } catch (e) {
    bad++;
    console.log(`FAIL ${file}\n     ${e.reason ?? e.message} ${e.line ? `(line ${e.line})` : ""}`);
  }
}
process.exit(bad ? 1 : 0);
