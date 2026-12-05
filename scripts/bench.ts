// npm run bench [-- --all] [-- --check]: times the search for recorded staff queries (docs/s8/bench-queries.txt).
// Default: every 4th query (15). --all: all 60. --check: fails unless p95 < 1,000 ms on at least 2,000,000 documents.
import { readFileSync } from 'node:fs';
import { documentCount, openArchive } from '../src/db/open.js';
import { searchDocuments } from '../src/db/queries.js';

const args = process.argv.slice(2);
const lines = readFileSync(new URL('../docs/s8/bench-queries.txt', import.meta.url), 'utf8')
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
const queries = args.includes('--all') ? lines : lines.filter((_, i) => i % 4 === 0);
const db = openArchive();
const docs = documentCount(db);

const parse = (line: string) => { const [q, site] = line.split('|').map((s) => s.trim()); return { q: q!, site: site || undefined }; };
searchDocuments(db, parse(queries[0]!)); // warm the page cache once

const times: number[] = [];
console.log(`Bench: ${queries.length} staff queries on ${docs.toLocaleString('en-US')} documents\n`);
for (const line of queries) {
  const t = performance.now();
  const results = searchDocuments(db, parse(line));
  const ms = performance.now() - t;
  times.push(ms);
  console.log(`  ${String(Math.round(ms)).padStart(6)} ms  ${String(results.length).padStart(2)} hits  ${line}`);
}
const sorted = [...times].sort((a, b) => a - b);
const pct = (p: number) => Math.round(sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]!);
console.log(`\np50 ${pct(50)} ms · p95 ${pct(95)} ms · max ${Math.round(sorted.at(-1)!)} ms`);

if (args.includes('--check')) {
  const problems: string[] = [];
  if (docs < 2_000_000) problems.push(`only ${docs.toLocaleString('en-US')} documents: the target is stated at 2,000,000 (npm run seed)`);
  if (pct(95) >= 1000) problems.push(`p95 ${pct(95)} ms is not under 1,000 ms`);
  console.log(problems.length ? `\n✗ TARGET MISSED: ${problems.join('; ')}` : '\n✓ TARGET MET: p95 under 1,000 ms at 2,000,000 documents');
  process.exitCode = problems.length ? 1 : 0;
}
