import fs from "node:fs";
import path from "node:path";

export const seasons = [
  { name: "Bits to logic", chapters: ["What a chip does when it multiplies", "Numbers in bits", "Transistors and gates", "Building an adder"] },
  { name: "Time and hardware code", chapters: ["Clocks and flip-flops", "Verilog", "State machines", "Multipliers and memory blocks"] },
  { name: "Your own processor", chapters: ["RISC-V instructions", "A one-cycle CPU", "Pipelining", "Hazards and branch prediction"] },
  { name: "The memory wall", chapters: ["Caches", "DRAM, bandwidth and energy", "The roofline model", "Vector instructions"] },
  { name: "Parallel machines", chapters: ["How a GPU thinks", "A tiny GPU", "Systolic arrays", "TPUs and other accelerators"] },
  { name: "Fitting models into chips", chapters: ["What a model asks of hardware", "Quantization and sparsity", "Your accelerator", "From Verilog to silicon"] },
];

export type Meta = { slug: string; number: number; title: string; minutes: number; words: [string, string][] };

/* A chapter exists when content/<slug>.json and content/<slug>.mdx both do. */
export function allChapters(): Meta[] {
  const dir = path.join(process.cwd(), "content/chips");
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith(".json") && fs.existsSync(path.join(dir, f.replace(/json$/, "mdx"))))
    .map((f) => ({ slug: f.replace(/\.json$/, ""), ...JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) }))
    .sort((a, b) => a.number - b.number);
}
