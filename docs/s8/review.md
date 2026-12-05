# Review of the proposal (Part 1, T-801)

| # | Section | Risk | Why it matters at 2,000,000 documents | Check |
| --- | --- | --- | --- | --- |
| 1 | 3 Query | 1 + 2 statements per result (41 per page) | Fine at 5,000; each statement's cost grows with the tables | `npm run explain -- "shah"`: statements per search |
| 2 | 5 Indexes | No index on `document_versions(document_id)`. SQLite does **not** index foreign keys by itself | The latest-version lookup scans every version, 20 times per search | `npm run explain`: `SCAN document_versions` |
| 3 | 4 Ranking | Newest first, matching the word in any column | "Shah" also matches every note signed by or copied to a Dr Shah | `npm run relevance` on the judged queries |
| 4 | 1 Summary | Tested on 5,000 documents only | Nothing above shows at 5,000 | `npm run seed` then `npm run bench` |
| 5 | 2 API | Page numbers with OFFSET, up to page 50 | Deep pages make FTS skip up to 980 hits first | `npm run bench` with `page` (open) |
| 6 | 2 API | Logs the query text: often a patient's name | Patient names in logs are a privacy breach in a hospital | Read `src/api/app.ts` (open: owner Dr Siddiqui's team) |
