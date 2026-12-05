// Document search, as proposed (docs/s8/proposal.md, section 3).
import type { DatabaseSync } from 'node:sqlite';
import { ORDER_BY, toMatch } from '../search/rank.js';

export const PAGE_SIZE = 20;

export interface SearchResult {
  id: number;
  title: string;
  docType: string;
  author: string;
  createdAt: string;
  site: string;
  patient: { name: string; mrn: string };
  version: number;
  body: string;
}

export interface SearchParams {
  q: string;
  site?: string;
  page?: number; // 1-based
}

/** Every SQL statement the search runs, so `npm run explain` can show their query plans. */
export const SQL = {
  hits: `SELECT rowid AS id FROM documents_fts WHERE documents_fts MATCH ? ORDER BY ${ORDER_BY} LIMIT ? OFFSET ?`,
  document: `SELECT d.id, d.title, d.doc_type, d.author, d.created_at, d.site, p.given_name, p.surname, p.mrn
             FROM documents d JOIN patients p ON p.id = d.patient_id WHERE d.id = ?`,
  latestVersion: 'SELECT version, body FROM document_versions WHERE document_id = ? ORDER BY version DESC LIMIT 1',
};

export function searchDocuments(db: DatabaseSync, { q, site, page = 1 }: SearchParams): SearchResult[] {
  const hits = db.prepare(SQL.hits).all(toMatch(q, site), PAGE_SIZE, (page - 1) * PAGE_SIZE) as { id: number }[];
  const getDoc = db.prepare(SQL.document);
  const getLatest = db.prepare(SQL.latestVersion);
  return hits.map(({ id }) => {
    const d = getDoc.get(id) as Record<string, string | number>;
    const v = getLatest.get(id) as { version: number; body: string };
    return {
      id,
      title: String(d.title),
      docType: String(d.doc_type),
      author: String(d.author),
      createdAt: String(d.created_at),
      site: String(d.site),
      patient: { name: `${d.given_name} ${d.surname}`, mrn: String(d.mrn) },
      version: v.version,
      body: v.body,
    };
  });
}
