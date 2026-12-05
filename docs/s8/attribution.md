# Attribution: what made search slow and wrong at 2,000,000 documents (Part 3, T-801)

| Symptom | Component | Evidence (number before → after) | Command |
| --- | --- | --- | --- |
| Slow searches | **Query + index**: the latest-version lookup scans `document_versions` once per result (no index on `document_id`), 41 statements per search | p95 4 ms at 5,000 → 5,030 ms at 2,000,000. Plan: `SCAN document_versions`. After the composite index and one query: p95 1 ms | `npm run bench`, `npm run explain -- "shah"` |
| Irrelevant results for surnames | **Ranking**: newest first over every column, so notes signed by or copied to a doctor with that surname rank with the patient's own | Mean precision@10 0.40 (Shah 0.4, Chopra 0.2). After weighted BM25: 1.00 | `npm run relevance` |

The FTS index itself was not the problem: its part of the plan (`SCAN documents_fts VIRTUAL TABLE INDEX`) was fast at
both sizes.

What the 5,000-document test hid: the scan of `document_versions` costs about 0.1 ms per result at 5,000 documents and
about 230 ms at 2,000,000. Relevance was already poor at 5,000 (0.31), but nobody had judged queries to measure it.
