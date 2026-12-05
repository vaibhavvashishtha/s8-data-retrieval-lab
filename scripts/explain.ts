// npm run explain -- "shah": the query profiler. Shows SQLite's plan for every statement one search runs,
// and how long each kind of statement took in total for that search.
import type { DatabaseSync } from 'node:sqlite';
import { openArchive } from '../src/db/open.js';
import { SQL, searchDocuments } from '../src/db/queries.js';
import { toMatch } from '../src/search/rank.js';

const q = process.argv.slice(2).join(' ') || 'shah';
const db = openArchive();
const hit = db.prepare(`SELECT rowid AS id FROM documents_fts WHERE documents_fts MATCH ? LIMIT 1`).get(toMatch(q)) as { id: number } | undefined;
const sampleId = hit?.id ?? 1;

function plan(db: DatabaseSync, sql: string, params: unknown[]): string[] {
  const rows = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...(params as never[])) as { detail: string }[];
  return rows.map((r) => r.detail);
}

const tables = new Set((db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((t) => t.name));
console.log(`Query plans for a search for "${q}"\n`);
for (const [name, sql] of Object.entries(SQL)) {
  const count = sql.match(/\?/g)?.length ?? 0;
  const params = sql.includes('MATCH') ? [toMatch(q), 20, 0].slice(0, count) : Array(count).fill(sampleId);
  console.log(`${name}:`);
  for (const step of plan(db, sql, params)) {
    const scanned = step.match(/^SCAN (\w+)$/)?.[1];
    const flag = scanned && tables.has(scanned) ? '   ← reads the whole table' : '';
    console.log(`  ${step}${flag}`);
  }
}
const t = performance.now();
const results = searchDocuments(db, { q });
console.log(`\nOne search: ${results.length} results in ${Math.round(performance.now() - t)} ms.`);
const perResult = Object.keys(SQL).length - 1;
console.log(`Statements per search: ${perResult > 0 ? `1 + ${results.length} × ${perResult} = ${1 + results.length * perResult}` : 1}`);
