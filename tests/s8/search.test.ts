import { describe, expect, it } from 'vitest';
import { PAGE_SIZE, searchDocuments } from '../../src/db/queries.js';
import { toMatch } from '../../src/search/rank.js';
import { smallArchive } from './helpers.js';

const db = smallArchive();

describe('toMatch', () => {
  it('quotes every word so FTS operators in a search box do nothing', () => {
    expect(toMatch('Shah OR "x" NEAR(')).toBe('"shah" AND "or" AND "x" AND "near"');
  });
  it('adds the site as a column filter', () => {
    expect(toMatch('Shah', 'north')).toBe('("shah") AND site:"north"');
  });
});

describe('searchDocuments', () => {
  it('returns a full page with the latest version of each document', () => {
    const results = searchDocuments(db, { q: 'Shah' });
    expect(results).toHaveLength(PAGE_SIZE);
    for (const r of results) {
      const latest = db.prepare('SELECT max(version) AS v FROM document_versions WHERE document_id = ?').get(r.id) as { v: number };
      expect(r.version).toBe(latest.v);
    }
  });
  it('filters by site', () => {
    expect(searchDocuments(db, { q: 'Shah', site: 'east' }).every((r) => r.site === 'east')).toBe(true);
  });
  it('pages without repeating results', () => {
    const one = searchDocuments(db, { q: 'Patel' }).map((r) => r.id);
    const two = searchDocuments(db, { q: 'Patel', page: 2 }).map((r) => r.id);
    expect(one.filter((id) => two.includes(id))).toEqual([]);
  });
});
