# How the CPU and OS chapters are written

Reference: `content/chapters/06-processes-scheduling.mdx`. Read all of it first. The owner approved its
style. Where this file disagrees with `FOUNDATION_VOICE.md`, `CHAPTER_FORMAT.md` or the write-chapter
skill, this file wins.

## Structure
1. Open on an ordinary situation the reader knows, with two or three named things in it (ch 06: a compiler,
   an editor, a music player). Keep them to the end. No incident, history or benchmark before the basics.
2. Build the mechanism as a series of designs. Start with the simplest one that could work, show on the
   example where it fails, and let the fix be the next design. Stop when we reach what Linux does.
3. Introduce a term only when the design needs it. Say the thing in plain words, then name it in bold.
4. Put a real case study near the end, explained with what the chapter taught. Keep real facts and
   invented example numbers clearly apart, and link the source.
5. End with: Looking at a real machine, Summary (5-7 lines), Build this, Interview questions, Go deeper,
   Related chapters. Section numbers follow on.
6. Linux is the main system. 4,500-5,500 words of prose. Cut side topics or move them to a closed box.

## Pictures
- Something that happens over time: `<Timeline>`. Something that changes state: `<Scene>`.
  Messages: `<StepSequence>`. Parts of a whole, families, choices: `<Tree>`. Bytes: `<Cells>`, `<MemoryLayout>`.
- Every design gets a picture, drawn with the running example and the same numbers as the text.
- Trees: at most about five boxes across, or the text gets too small.
- `<Hover tip="...">word</Hover>` for a short side detail. The text must make sense without it.
- `<DeepDive kind="detail" title answer>` for a longer one. `<Checkpoint>` once or twice, `<Think>` or
  `<Predict>` where the reader can work out the answer. `<Decision>` in the case study if there is a choice.

## Sentences
- Simple, connected sentences a non-native English reader can follow. One new idea in each.
- No idioms, no figures of speech, no em or en dashes.
- No contrast frames ("X, not Y", "It isn't X. It's Y"), teasers ("The odd part is", "matters most"),
  question answered at once, short closing verdicts, or groups of three for rhythm.
- No "verified", "checked", "honest", "crucial", "simply", "actually", "really", "worth noting".
- Vary paragraph endings. Don't start each section with "There is a second problem" or similar.
- Use one word for one thing. Say "another program", not "somebody".

## Facts
- Say which kernel version a rule belongs to when it changed. Look it up in kernel source, kernel docs or
  man pages; a rule that was true before may not be now.
- Never invent output. If a command can't run here, show the command and say in prose what to look for.
- Say when numbers come from a Mac. Rework all arithmetic, including inside diagrams.
- Advice must follow from the example: work it through with the numbers.
