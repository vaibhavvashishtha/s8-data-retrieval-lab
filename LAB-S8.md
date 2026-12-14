# Session 8 · Evaluate an AI-proposed data and retrieval layer (learner guide)

**The case: "The Search That Slowed Down as It Grew."** Aarogya Hospitals' document portal serves about **1,200 clinical
staff** at four sites. Past **2,000,000 documents**, searches got **3× slower** and a surname search returns the wrong
people. The design was proposed by an AI assistant and tested on 5,000 documents. Nobody can say whether the index, the
query or the ranking is to blame. You will.

Read first: [`docs/s8/case.md`](docs/s8/case.md) and [`docs/s8/proposal.md`](docs/s8/proposal.md).

Guided lab 55 min: setup 5 · Part 1 review 20 · Part 2 measure 15 · Part 3 attribute 15. Independent build 40 min.

**Commit after each task card.** **Done means:** `npm run bench -- --check` ends with `✓ TARGET MET` and
`npm run relevance -- --check` with `✓ RELEVANCE MET`. Checkpoint: query performance meets a stated target.

---

## Setup (5 min)

```bash
git clone https://github.com/vaibhavvashishtha/s8-data-retrieval-lab.git
cd s8-data-retrieval-lab
npm ci
npm run pin-sonnet
npm run doctor                  # ALL GOOD
git switch -c eval/$(whoami)
npm run seed -- --docs 5000     # the vendor's sample: under a second
npm run bench                   # p95 4 ms
```

New VM? First `git config --global user.name "Your Name"` and `git config --global user.email "you@example.com"`.
The full archive needs about **1.1 GB** of free disk (`df -h .`). Type **READY** in chat.

---

## Part 1 · Two proposals, then the risks (20 min)

```bash
npm run task -- T-801
claude
```

**Step 1 (5 min): your assistant proposes first.** Before it sees the vendor's design, so it can't just agree with it:

```
Don't open docs/s8/proposal.md yet. From docs/s8/case.md and src/db/schema.sql, propose the indexes (table,
columns in order, and why that order) and the ranking for the main search: a clinician types a patient's surname
and needs that patient's latest documents on the first page, at 2,000,000 documents. 15 lines at most.
Don't change any code and don't edit my files.
```

Paste its answer into `docs/s8/review.md` under `## Our assistant's proposal`.

**Step 2 (15 min): compare, then review the vendor's proposal.**

```
Now read docs/s8/proposal.md and the code it describes (src/db, src/search, src/api). Where does it differ from
the proposal you just made, on indexes and on ranking? Then list the risks you see at 2,000,000 documents: the API,
the data model, the query, the ranking, privacy. For each, say how I could check it with npm run bench,
npm run explain or npm run relevance. Don't change any code and don't edit my files.
```

Write the differences under `## Compared with the vendor's proposal` and the risks you agree with in `docs/s8/review.md`.
Neither proposal is trusted yet: Part 2 measures them. Look for: what runs once per result? what does each lookup use
to find its row? what does "newest first" mean for a surname search? what does the log line contain?

## Part 2 · Measure at realistic volume (15 min)

```bash
npm run seed                    # 2,000,000 documents: about 30 s, 1 GB
npm run bench                   # this takes about a minute: that is the finding
npm run explain -- "shah"
npm run relevance
```

Expected:

```
Bench: 15 staff queries on 2,000,000 documents
...
    5030 ms  20 hits  Tara Patel

p50 4721 ms · p95 5030 ms · max 5030 ms
```

```
hits:
  SCAN documents_fts VIRTUAL TABLE INDEX 192:M5
document:
  SEARCH d USING INTEGER PRIMARY KEY (rowid=?)
  SEARCH p USING INTEGER PRIMARY KEY (rowid=?)
latestVersion:
  SCAN document_versions   ← reads the whole table
  USE TEMP B-TREE FOR ORDER BY

One search: 20 results in 4685 ms.
Statements per search: 1 + 20 × 2 = 41
```

```
  0.4  J1   Shah                         e.g. #2: Tara Reddy, by Dr R. Joshi
  0.2  J2   Patel                        e.g. #1: Ananya Shah, by Dr A. Menon
...
Mean precision@10: 0.40
```

## Part 3 · Attribute (15 min)

Fill `docs/s8/attribution.md`: for **slow** and for **irrelevant**, which component (index, query or ranking), the
number, the command. Then commit: `git add -A && git commit -m "T-801: review and attribution"`

---

## Independent build (40 min)

1. **T-802 · index and query.** `npm run task -- T-802`. Ask Claude to add the index and rewrite the search as one
   query, with the query-plan test first. Then:

   ```bash
   npm run migrate               # note the size before → after
   npm run explain -- "shah"     # SEARCH ... USING INDEX, 1 statement
   npm run bench                 # p95 under 1,000 ms
   ```
   Commit.
2. **T-803 · ranking.** `npm run task -- T-803`. Weighted BM25 with the patient column first. Then
   `npm run relevance -- --check` and `npm run bench -- --all --check`. What did relevance cost in p95? Commit.
3. **T-804 · ADR-001.** `npm run task -- T-804`. Fill `docs/s8/adr-001-search-index.md` with your numbers. Commit.

Expected at the end:

```
$ npm run bench -- --all --check
...
p50 65 ms · p95 182 ms · max 260 ms

✓ TARGET MET: p95 under 1,000 ms at 2,000,000 documents
```

```
Mean precision@10: 1.00

✓ RELEVANCE MET: mean precision@10 at least 0.90
```

**Stretch:** type-ahead. Add `prefix = '2 3'` to the FTS table in `schema.sql`, re-seed, and measure the size and the
speed of a two-letter search. Add it to ADR-001 as accepted or rejected, with the numbers.

Behind? `git diff main origin/s8/solution -- src/ docs/s8/` shows a finished build.

## Evidence check (pairs, in the debrief)

Run your partner's `npm run bench -- --check` and `npm run relevance -- --check`. Read their ADR: could you reverse
their decision from what it says?

## Troubleshooting

| You see | Do this |
| --- | --- |
| `ExperimentalWarning: SQLite is an experimental feature` | Harmless: `node:sqlite` is built into Node 22. The npm scripts hide it |
| `No space left on device` during seed | The archive needs about 1.1 GB. `rm data/archive.db`, free space, seed again |
| `no such table: documents` | Seed first: `npm run seed` (or `-- --docs 5000`) |
| Bench still slow after your index | Did you run `npm run migrate`? Then `npm run explain`: is the index named in the plan? |
| `✗ TARGET MISSED: only 5,000 documents` | The target is stated at 2,000,000: `npm run seed` |
| `Blocked by task boundary` | `npm run task -- <the card you're on>` |
| `Model blocked by guardrail` | `npm run pin-sonnet`, then restart `claude` |
| `No test files found` | You're in a subfolder. `cd` to the repo root and run `npm test` there; don't run `npx vitest` from `docs/` |
| `tsx: not found` or `vitest: not found` | `npm ci` in the repo root, then try again |
| `fatal: invalid reference: s8/...` | The course branches are under `origin/` in your clone: type `origin/s8/...`, not `s8/...` |
