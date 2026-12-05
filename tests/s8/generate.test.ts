import { describe, expect, it } from 'vitest';
import { smallArchive } from './helpers.js';

describe('synthetic archive', () => {
  const db = smallArchive(4_000);
  it('has the documents asked for, one FTS row each, and edits as extra versions', () => {
    const count = (sql: string) => Number((db.prepare(sql).get() as { n: number }).n);
    expect(count('SELECT count(*) AS n FROM documents')).toBe(4_000);
    expect(count("SELECT count(*) AS n FROM documents_fts WHERE documents_fts MATCH 'signed'")).toBe(4_000);
    expect(count('SELECT count(*) AS n FROM document_versions')).toBeGreaterThan(4_000);
  });
  it('is deterministic: the same size gives the same first patient', () => {
    const again = smallArchive(4_000);
    const first = 'SELECT mrn, given_name, surname FROM patients WHERE id = 1';
    expect(again.prepare(first).get()).toEqual(db.prepare(first).get());
  });
});
