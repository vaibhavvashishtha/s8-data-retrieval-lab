// How search terms become an FTS5 query, and how results are ranked.

/** Turns what a clinician typed into a safe FTS5 query: every word must match; quotes and operators are escaped. */
export function toMatch(query: string, site?: string): string {
  const words = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.length === 0) throw new Error('Search needs at least one word');
  const terms = words.map((w) => `"${w}"`).join(' AND ');
  return site ? `(${terms}) AND site:"${site}"` : terms;
}

// Result order: relevance. BM25 with column weights, in FTS column order: patient, author, title, body, site.
// A clinician typing a surname means the patient. Newest-first ranked any note that mentioned a doctor with that
// surname as highly as the patient's own records (precision@10 0.40 on docs/s8/judgements.yaml).
// Weights from npm run relevance: patient 10 lifts patient matches above author and signature mentions; title 2 lets
// "radiology Patel" prefer radiology reports. Cost: every match is scored, not just one page (ADR-001).
export const ORDER_BY = 'bm25(documents_fts, 10.0, 1.0, 2.0, 1.0, 0.0)';
