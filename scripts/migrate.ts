// npm run migrate: applies src/db/schema.sql to the existing archive (new indexes, for example) without re-seeding,
// and prints the database size before and after, so an index's cost is measured, not guessed.
import { applySchema, openArchive } from '../src/db/open.js';

const db = openArchive();
const size = () => Math.round(((db.prepare('PRAGMA page_count').get() as { page_count: number }).page_count * 4096) / 1e6);
const before = size();
const started = Date.now();
applySchema(db);
db.exec('ANALYZE;');
console.log(`Schema applied in ${((Date.now() - started) / 1000).toFixed(1)} s. Database: ${before} MB → ${size()} MB`);
