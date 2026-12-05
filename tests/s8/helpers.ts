// A small synthetic archive in a temp file, built once per test file. Same generator as npm run seed.
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applySchema } from '../../src/db/open.js';
import { generateArchive } from '../../src/db/generate.js';

export function smallArchive(docs = 20_000): DatabaseSync {
  const db = new DatabaseSync(join(mkdtempSync(join(tmpdir(), 's8-')), 'archive.db'));
  applySchema(db);
  generateArchive(db, docs);
  return db;
}
