// The search API (docs/s8/proposal.md, section 2). Tests use buildApp(db) with app.inject().
import Fastify from 'fastify';
import type { DatabaseSync } from 'node:sqlite';
import { searchDocuments } from '../db/queries.js';
import { SITES } from '../db/generate.js';

interface SearchQuery { q?: string; site?: string; page?: string }

export function buildApp(db: DatabaseSync, opts: { logger?: boolean } = {}) {
  const app = Fastify({ logger: opts.logger ?? false });

  app.get<{ Querystring: SearchQuery }>('/api/documents/search', async (req, reply) => {
    const { q = '', site, page = '1' } = req.query;
    if (q.trim().length < 2 || q.length > 100) return reply.code(400).send({ message: 'q must be 2 to 100 characters' });
    if (site && !SITES.includes(site)) return reply.code(400).send({ message: `site must be one of ${SITES.join(', ')}` });
    const pageNo = Number(page);
    if (!Number.isInteger(pageNo) || pageNo < 1 || pageNo > 50) return reply.code(400).send({ message: 'page must be 1 to 50' });
    const started = performance.now();
    const results = searchDocuments(db, { q, site, page: pageNo });
    req.log.info({ q, site, ms: Math.round(performance.now() - started), hits: results.length }, 'search');
    return { page: pageNo, results };
  });

  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { openArchive } = await import('../db/open.js');
  const app = buildApp(openArchive(), { logger: true });
  await app.listen({ port: Number(process.env.PORT ?? 3080), host: '127.0.0.1' });
}
