# CLAUDE.md

Lab repo for "APIs, Databases & Retrieval" (Studio S4): Aarogya Hospitals' patient-document search at 2,000,000
documents. Node 22, TypeScript with `tsx`, SQLite through the built-in `node:sqlite` with FTS5 (nothing to compile),
Fastify, vitest. All data is synthetic (`src/db/generate.ts`); never add real patient data.

- Work on one task card at a time. Run `npm run task -- <id>` first; change only the files in its `scope:`.
- Measure before you change: `npm run bench`, `npm run explain -- "<query>"`, `npm run relevance`. Report numbers and
  the command that produced them. Don't claim a speed-up you haven't measured at 2,000,000 documents.
- Schema changes go in `src/db/schema.sql` with `IF NOT EXISTS`; apply them with `npm run migrate`, not a re-seed.
- Never edit `docs/s8/judgements.yaml`, `docs/s8/bench-queries.txt`, `scripts/bench.ts`, `scripts/relevance.ts` or
  `src/db/generate.ts` to make a check pass. They are the evidence.
- Don't log patient names or search text in new code.
- Before you finish: `npm run check` and `npm run scope`.
- Imports use `.js` suffixes.
