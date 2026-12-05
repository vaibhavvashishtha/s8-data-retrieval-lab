// npm run relevance [-- --check]: precision@10 on the judged queries in docs/s8/judgements.yaml.
// A result is relevant when its patient (and document type, where the judgement names one) matches the judgement.
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { documentCount, openArchive } from '../src/db/open.js';
import { searchDocuments, type SearchResult } from '../src/db/queries.js';

interface Judgement { id: string; q: string; why: string; relevant: { surname?: string; given?: string; mrn?: string; docType?: string } }
const { judgements } = parse(readFileSync(new URL('../docs/s8/judgements.yaml', import.meta.url), 'utf8')) as { judgements: Judgement[] };
const db = openArchive();

function isRelevant(r: SearchResult, rel: Judgement['relevant']): boolean {
  const [given, surname] = r.patient.name.split(' ');
  return (!rel.surname || surname === rel.surname) && (!rel.given || given === rel.given) &&
    (!rel.mrn || r.patient.mrn === rel.mrn) && (!rel.docType || r.docType === rel.docType);
}

console.log(`Relevance: ${judgements.length} judged queries on ${documentCount(db).toLocaleString('en-US')} documents (precision@10)\n`);
let total = 0;
for (const j of judgements) {
  const top = searchDocuments(db, { q: j.q }).slice(0, 10);
  const good = top.filter((r) => isRelevant(r, j.relevant)).length;
  const p = top.length ? good / top.length : 0;
  total += p;
  const firstBad = top.find((r) => !isRelevant(r, j.relevant));
  console.log(`  ${p.toFixed(1)}  ${j.id.padEnd(4)} ${j.q.padEnd(28)} ${firstBad ? `e.g. #${top.indexOf(firstBad) + 1}: ${firstBad.patient.name}, by ${firstBad.author}` : ''}`);
}
const mean = total / judgements.length;
console.log(`\nMean precision@10: ${mean.toFixed(2)}`);
if (process.argv.includes('--check')) {
  console.log(mean >= 0.9 ? '\n✓ RELEVANCE MET: mean precision@10 at least 0.90' : `\n✗ RELEVANCE MISSED: ${mean.toFixed(2)} is under 0.90`);
  process.exitCode = mean >= 0.9 ? 0 : 1;
}
