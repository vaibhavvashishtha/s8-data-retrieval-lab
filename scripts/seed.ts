// npm run seed [-- --docs 2000000]: builds data/archive.db from scratch (synthetic, deterministic).
// 2,000,000 documents takes about half a minute and 0.7 GB; --docs 5000 is the vendor's test sample.
import { rmSync } from 'node:fs';
import { applySchema, DEFAULT_DB, documentCount, openArchive } from '../src/db/open.js';
import { generateArchive } from '../src/db/generate.js';

const args = process.argv.slice(2);
const docs = Number(args[args.indexOf('--docs') + 1] ?? NaN) || 2_000_000;
const file = process.env.S8_DB ?? DEFAULT_DB;
rmSync(file, { force: true });
const db = openArchive(file);
db.exec('PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF;');
const started = Date.now();
console.log(`Seeding ${docs.toLocaleString('en-US')} synthetic documents into ${file} ...`);
applySchema(db);
generateArchive(db, docs, (n) => console.log(`  ${n.toLocaleString('en-US')} documents`));
db.exec('ANALYZE;');
const pages = db.prepare('PRAGMA page_count').get() as { page_count: number };
const size = (pages.page_count * 4096) / 1e6;
console.log(`Done: ${documentCount(db).toLocaleString('en-US')} documents, ${Math.round(size)} MB, ${((Date.now() - started) / 1000).toFixed(1)} s`);
