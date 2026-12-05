// How search terms become an FTS5 query, and how results are ranked.

/** Turns what a clinician typed into a safe FTS5 query: every word must match; quotes and operators are escaped. */
export function toMatch(query: string, site?: string): string {
  const words = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.length === 0) throw new Error('Search needs at least one word');
  const terms = words.map((w) => `"${w}"`).join(' AND ');
  return site ? `(${terms}) AND site:"${site}"` : terms;
}

// Result order. Proposal: newest first. Document ids are assigned in date order, so rowid DESC is newest first,
// and FTS5 can walk its index backwards and stop after one page.
export const ORDER_BY = 'rowid DESC';
