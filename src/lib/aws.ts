import fs from "node:fs";
import path from "node:path";

export interface AwsMeta {
  dek: string;
  chapters: { id: string; short: string; title: string; min: number; intro: string; learn: string; takeaway: string }[];
}

export function readAws(slug: string): AwsMeta {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), `content/aws/${slug}.json`), "utf8"));
}
