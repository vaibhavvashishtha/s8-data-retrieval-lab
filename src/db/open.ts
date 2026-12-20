// Opens the archive database (data/archive.db, or S8_DB). node:sqlite is built into Node 22: nothing to compile.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const DEFAULT_DB = fileURLToPath(new URL('../../data/archive.db', import.meta.url));
const SCHEMA = new URL('./schema.sql', import.meta.url);

export function openArchive(file = process.env.S8_DB ?? DEFAULT_DB): DatabaseSync {
  const db = new DatabaseSync(file);
  // mmap: read the file through memory, not one small read at a time. Sandboxed lab machines need it: there each read
  // is slow enough to hide the problem you are here to measure.
  db.exec('PRAGMA cache_size = -200000; PRAGMA temp_store = MEMORY; PRAGMA mmap_size = 2147483648;');
  return db;
}

/** Applies src/db/schema.sql. Safe to run again: every statement uses IF NOT EXISTS. */
export function applySchema(db: DatabaseSync): void {
  db.exec(readFileSync(SCHEMA, 'utf8'));
}

export function documentCount(db: DatabaseSync): number {
  return Number((db.prepare('SELECT count(*) AS n FROM documents').get() as { n: number }).n);
}
