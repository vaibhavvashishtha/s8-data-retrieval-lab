import { describe, expect, it } from 'vitest';
import { searchDocuments } from '../../src/db/queries.js';
import { smallArchive } from './helpers.js';

const db = smallArchive();
const surnameOf = (name: string) => name.split(' ')[1];

describe('ranking', () => {
  it.each(['Shah', 'Iyer', 'Chopra'])('a surname search puts that surname’s patients first (%s)', (surname) => {
    const top = searchDocuments(db, { q: surname }).slice(0, 10);
    expect(top.map((r) => surnameOf(r.patient.name))).toEqual(Array(10).fill(surname));
  });
  it('a type and surname search prefers that type', () => {
    const top = searchDocuments(db, { q: 'radiology Patel' }).slice(0, 10);
    expect(top.every((r) => r.docType === 'Radiology report' && surnameOf(r.patient.name) === 'Patel')).toBe(true);
  });
});
