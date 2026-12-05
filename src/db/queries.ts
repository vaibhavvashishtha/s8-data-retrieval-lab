// Document search. One statement per page: the hits, their documents, patients and latest versions in one query,
// using idx_versions_latest (src/db/schema.sql). Before: 1 + 2 statements per result, each version lookup a full scan.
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
  search: `
    WITH hits AS (
      SELECT rowid AS id, row_number() OVER () AS pos FROM (
        SELECT rowid FROM documents_fts WHERE documents_fts MATCH ? ORDER BY ${ORDER_BY} LIMIT ? OFFSET ?
      )
    )
    SELECT d.id, d.title, d.doc_type, d.author, d.created_at, d.site, p.given_name, p.surname, p.mrn, v.version, v.body
    FROM hits h
    JOIN documents d ON d.id = h.id
    JOIN patients p ON p.id = d.patient_id
    JOIN document_versions v ON v.document_id = d.id
      AND v.version = (SELECT max(version) FROM document_versions WHERE document_id = d.id)
    ORDER BY h.pos`,
};

export function searchDocuments(db: DatabaseSync, { q, site, page = 1 }: SearchParams): SearchResult[] {
  const rows = db.prepare(SQL.search).all(toMatch(q, site), PAGE_SIZE, (page - 1) * PAGE_SIZE) as Record<string, string | number>[];
  return rows.map((r) => ({
    id: Number(r.id),
    title: String(r.title),
    docType: String(r.doc_type),
    author: String(r.author),
    createdAt: String(r.created_at),
    site: String(r.site),
    patient: { name: `${r.given_name} ${r.surname}`, mrn: String(r.mrn) },
    version: Number(r.version),
    body: String(r.body),
  }));
}
