import { describe, expect, it } from 'vitest';
import { SQL } from '../../src/db/queries.js';
import { toMatch } from '../../src/search/rank.js';
import { smallArchive } from './helpers.js';

const db = smallArchive(4_000);

describe('search query plan', () => {
  it('runs one statement per search', () => {
    expect(Object.keys(SQL)).toHaveLength(1);
  });
  it('never scans document_versions: it seeks the latest version through the index', () => {
    const [sql] = Object.values(SQL);
    const plan = (db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(toMatch('Shah'), 20, 0) as { detail: string }[]).map((r) => r.detail);
    expect(plan.some((s) => /^SCAN document_versions/.test(s))).toBe(false);
    expect(plan.some((s) => s.includes('idx_versions_latest'))).toBe(true);
  });
});
