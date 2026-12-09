# Instructor demo guide: Priya attributes the slowdown (30 min)

Run on the lab VM from `origin/s8/demo-0-start`. Seed the 2,000,000-document archive **before class** (about 30 s, 1 GB) into a
second file so move 2 doesn't wait: `S8_DB=data/full.db npm run seed`. Moves 1 and 2 switch files with `S8_DB`.

| # | Move | Command | What the room sees | Fallback |
| --- | --- | --- | --- | --- |
| 1 | The vendor's test | `npm run seed -- --docs 5000` · `npm run bench` | p95 **4 ms**. "Comfortably under the target" | |
| 2 | Realistic volume | `export S8_DB=data/full.db` · `npm run bench` (about 75 s: talk over it) | p95 **5,030 ms** on 2,000,000 | Show LAB-S8.md, Part 2 expected output |
| 3 | Attribute | `npm run explain -- "shah"` | `SCAN document_versions ← reads the whole table`; **41 statements** per search, 4.7 s for one search | |
| 4 | Fix one thing | `npm run task -- T-802` · `claude` (prompt below) · `npm run migrate` | Index added: **990 MB → 1,021 MB**, 1.1 s | `git switch -f -C live-s8 origin/s8/demo-1-indexed` then `npm run migrate` |
| 5 | Measure again | `npm run explain -- "shah"` · `npm run bench` | `SEARCH ... USING INDEX idx_versions_latest`, 1 statement; p95 **1 ms** | |
| Cliffhanger | Fast and wrong | `npm run relevance` | Mean precision@10 **0.40**: "Shah" still returns other patients. That's the learners' | |

Prompt for move 4:

```
Read tasks/T-802.md and the explain output above. Write tests/s8/query-plan.test.ts first and show me it failing.
Then add the composite index to src/db/schema.sql and rewrite searchDocuments as one query. Run npm test and npm run scope.
```

Debrief prop: `git switch -f -C live-s8 origin/s8/sample-ai-draft && npm run migrate && npm run bench` on a copy of the full archive: the
assistant's "index every column" fix costs **+151 MB** and p95 stays **5,046 ms**. The plan still says
`SCAN document_versions`. (Run it before class; it takes 90 s.)

Reset: `git switch main`, `rm data/*.db`, `unset S8_DB`.
