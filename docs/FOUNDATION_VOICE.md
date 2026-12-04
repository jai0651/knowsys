# Rewriting a foundation chapter so it reads like a person wrote it

Applies to every chapter that is not a "Designing X" case study. The reference is
`content/chapters/01-cpu-architecture.mdx`: read all of it before you start, and
`git diff HEAD -- content/chapters/01-cpu-architecture.mdx` to see what changed from the old
version. Match its voice, pacing and component use.

This builds on `.claude/skills/write-chapter/SKILL.md`, `~/.claude/skills/teach-writing/SKILL.md`
and `docs/CHAPTER_FORMAT.md`. Where they disagree with this file, this file wins. The owner read
the older chapters and said they "seem written by AI", while the case studies (Uber, ChatGPT, …)
read as human. Measured differences: older chapters open on an abstract example, use invented
analogies, repeat one template in every section, carry provenance footers, define five terms per
paragraph, and score low on contractions and high on sentences starting "The".

## What to change

1. **Open on something real.** A real incident, a real question people asked, a real bug report,
   a real outage, or a real person's problem, in two or three sentences, then the puzzle in it.
   Ch01 opens on a 2012 Stack Overflow question. The story must be true. If you are not certain
   of a date, number or name, verify it with WebSearch or leave it out. Never invent an anecdote.
   If a chapter has no good real story, open on a concrete thing the reader does (a command, a
   crash, a slow page) with real stakes, never on a lab setup.
2. **Anchor ideas in real systems and dates.** "Postgres does X since version N", "in 2016 Y
   shipped Z". Real names and real decisions are what make the case studies feel human. Only
   facts you are sure of.
3. **Break the template.** Do not give every section the same shape (definition, Predict, Why,
   Callout, "so how does X? That's next"). Let sections differ. Some end plainly. Use at most one
   `<Predict>`, a few `<Why>`/`<Callout>` where they earn their place, and no repeated
   "Design implication" callouts. Keep the `<Scene>` diagrams (two to four) and real `<Picture>`s.
4. **One new term at a time.** Never define three or more terms in one paragraph. Describe the
   thing, then name it in bold once. If a term isn't needed, drop it.
5. **Tighter.** Cut 15–25% of the words. Cut recap tables that repeat the prose, ten-item summaries
   (use five or six plain lines), and "rules that hold up" lists that restate the chapter.
6. **A person's voice.** Contractions ("it's", "that's", "don't"), "we" when working something out
   together, "you" for the reader, the odd dry aside, sentence lengths that vary (some very short).
   Honest hedges where a number varies by machine ("most likely", "probably", "roughly").
7. **No provenance.** No "measured on", "on this machine", "median of five runs", OS versions or
   chip names in prose. Keep `toolchain="…"` on `<TryIt>` to compiler/runtime only (no OS version
   or laptop). State numbers as facts about systems.
8. **Banned phrasing:** "which is the point", "rather than", "the reason is", "which is why",
   "worth noting", contrast frames ("It isn't A, it's B"), fragment runs ("Cheap. Fast."),
   one-line verdicts closing a paragraph, taglines in headings.
9. **No forced bridge.** Do not end every section with a question that hands off to the next
   one. Connect sections when the idea really follows; otherwise just start the next section.

## What must survive

Keep every real fact, every source and quote, every `<SourceRead>`, every `<QA>`, `<Quiz>` and
`<WildCard>`, every external link and `[blog post](/blog/...)` link, and every section `id` that
`src/lib/roadmaps.ts` or any other file links to (`grep -rn "<slug>" src content`). You may
merge or drop a section only if you keep its roadmap id alive or report the change (see below).
Save the old file first: `git show HEAD:content/chapters/<file>`.

## Numbers and experiments

Re-run every `<TryIt>` you can on this machine (macOS, Apple silicon) and paste exactly what
it printed. Modern compilers delete loops and branches that the old text assumed survive (ch01's
branch benchmark printed `0.000 ns`), so check that every benchmark still measures something,
and fix the program if not. Several other agents run programs on this machine at the same time,
so timing is noisy: repeat timing runs three times, trust ratios over absolute times, and write
prose that is true across runs ("about four times", never "4.37×"). If the numbers in the old
text, the new output and the summary disagree, the new output wins and the text must say one
consistent thing. If a command cannot run here (Linux-only: systemd, cgroups, eBPF, perf,
io_uring, `/proc` details), keep the command and its old output byte for byte and do not invent
new output. Do not add numbers you did not get from a run or from a source you are certain of.

## Checks (all must pass before you finish)

```
node scripts/check-mdx-compile.mjs content/chapters/<file>.mdx    # catches unclosed <Sub>
npm run -s check:mdx
python3 scripts/check-ai-tells.py content/chapters/<file>.mdx     # 0 tells
node ~/.claude/skills/tech-blog/scripts/check.js content/chapters/<file>.mdx   # human range on every axis
```

If `check.js` flags a metric, fix it by rewriting sentences naturally (more contractions, fewer
"The …" openers, a few honest hedges), not by padding. Then read the chapter top to bottom as a
newcomer and fix anything that still sounds generated.

## Boundaries (many agents work at the same time)

- Edit **only your own chapter file**. Do not touch `src/`, `content/manifest.json`, other
  chapters, shared components, or scripts. Do not run `next build`, `next dev`, `npm test` or
  `tsc`, and do not start servers (a dev server is already running on port 3000). The
  orchestrator runs the build and the roadmap check at the end.
- Do not commit, push or stash.
- Never put the owner's name or email in anything you write or search for.

## What to report back

The slug; words before and after; the results of the four checks; which opening story you used
and its source; every section id you removed or renamed (the orchestrator will repair
`roadmaps.ts`); every fact you found wrong in the old text and how you fixed it; every `<TryIt>`
you could not re-run and why; and anything you left that you think still reads badly.
