# ADR-001: Search index and ranking at two million documents (T-804)

**Status:** accepted · **Date:** 2026-12-05 · **Deciders:** Priya (engineering), Dr Farah Siddiqui (clinical informatics)

## Context

At 2,000,000 documents the proposed search had p95 5,030 ms and mean precision@10 0.40 on 20 judged queries.
Attribution (docs/s8/attribution.md): the latest-version lookup scanned `document_versions` once per result, and
newest-first ranking matched doctors' names as readily as patients'.

## Decision

1. Composite index `idx_versions_latest (document_id, version DESC)` and one query per search.
2. Rank by `bm25(documents_fts, 10.0, 1.0, 2.0, 1.0, 0.0)`: patient 10, author 1, title 2, body 1, site 0.

## Trade-offs accepted (with the numbers)

| Choice | Gain | Cost |
| --- | --- | --- |
| Composite index | p95 5,030 ms → 1 ms (newest-first) | +31 MB on 990 MB (3%), 1.1 s to build, a little slower inserts |
| One query instead of 41 statements | One plan to read and test | A longer SQL statement |
| Weighted BM25 instead of newest-first | Precision@10 0.40 → 1.00 | p95 1 ms → 182 ms: every match is scored, not one page. Newest documents no longer first |
| Rejected: an index on every searched column (s8/sample-ai-draft) | None: p95 still 5,046 ms | +151 MB, 6.1 s to build |

## Still open

- OFFSET paging to page 50: switch to a keyset cursor before deep paging is common. Owner: engineering.
- The API logs the search text, often a patient's name. Remove or hash it. Owner: Dr Siddiqui's team with the DPO.
- A "newest first" sort option for clinicians who want it, as an explicit choice, not the default.
- Common surnames match about 300,000 documents; p95 grows with that. Re-measure at 5,000,000.

## How to revisit

`npm run seed -- --docs <size>`, then `npm run bench -- --all --check` and `npm run relevance -- --check`. Re-run at each
order of magnitude (5M, 20M), and whenever the ranking or `schema.sql` changes.
