import { describe, expect, it } from 'vitest';
import { buildApp } from '../../src/api/app.js';
import { smallArchive } from './helpers.js';

const app = buildApp(smallArchive(4_000));

describe('GET /api/documents/search', () => {
  it('returns a page of results', async () => {
    const res = await app.inject({ url: '/api/documents/search?q=Shah' });
    expect(res.statusCode).toBe(200);
    expect(res.json().results.length).toBeGreaterThan(0);
  });
  it.each([['q=a'], ['q=Shah&site=moon'], ['q=Shah&page=0']])('rejects %s', async (qs) => {
    expect((await app.inject({ url: `/api/documents/search?${qs}` })).statusCode).toBe(400);
  });
});
