// Deterministic synthetic archive: the same --docs always gives the same database. No real patient data, ever.
// Skew is realistic: a few common surnames, doctors who share surnames with patients, notes that name the clinicians
// who signed and were copied, document ids in date order, and 30% of documents edited once.
import type { DatabaseSync } from 'node:sqlite';

export const SURNAMES = ['Shah', 'Patel', 'Iyer', 'Nair', 'Khan', 'Reddy', 'Singh', 'Gupta', 'Das', 'Menon',
  'Rao', 'Joshi', 'Kapoor', 'Bose', 'Pillai', 'Kulkarni', 'Mehta', 'Verma', 'Sharma', 'Chopra'];
export const GIVEN = ['Meera', 'Arjun', 'Ananya', 'Rohan', 'Kavya', 'Vikram', 'Isha', 'Aditya', 'Diya', 'Kabir', 'Sara', 'Neel', 'Tara', 'Yash', 'Riya', 'Dev'];
export const SITES = ['north', 'south', 'east', 'west'];
export const DOC_TYPES = ['Discharge summary', 'Radiology report', 'Lab results', 'Outpatient note', 'Referral letter', 'Operation note'];
const DOCTORS = SURNAMES.flatMap((s) => [`Dr A. ${s}`, `Dr R. ${s}`]);
const WORDS = ('patient reviewed fever cough follow up discharge medication dosage chest xray normal renal liver function ' +
  'stable referred cardiology outpatient pain wound healing blood pressure glucose').split(' ');

export function generateArchive(db: DatabaseSync, docs: number, onProgress?: (done: number) => void): void {
  let state = 42; // mulberry32: small, fast, and good enough that every patient gets documents
  const rnd = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)]!;
  const patientCount = Math.ceil(docs / 8);

  const insPatient = db.prepare('INSERT INTO patients VALUES (?, ?, ?, ?, ?, ?)');
  db.exec('BEGIN');
  for (let i = 1; i <= patientCount; i++) {
    const surname = SURNAMES[Math.floor(Math.pow(rnd(), 1.6) * SURNAMES.length)]!;
    insPatient.run(i, `MRN${100000 + i}`, pick(GIVEN), surname, SITES[i % 4]!, 1940 + Math.floor(rnd() * 80));
  }
  db.exec('COMMIT');

  const getPatient = db.prepare('SELECT given_name, surname, mrn, site FROM patients WHERE id = ?');
  const insDoc = db.prepare('INSERT INTO documents VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insVersion = db.prepare('INSERT INTO document_versions (document_id, version, body, updated_at) VALUES (?, ?, ?, ?)');
  const insFts = db.prepare('INSERT INTO documents_fts (rowid, patient, author, title, body, site) VALUES (?, ?, ?, ?, ?, ?)');
  db.exec('BEGIN');
  for (let d = 1; d <= docs; d++) {
    const pid = 1 + Math.floor(rnd() * patientCount);
    const p = getPatient.get(pid) as { given_name: string; surname: string; mrn: string; site: string };
    const author = pick(DOCTORS);
    const title = pick(DOC_TYPES);
    const date = new Date(Date.UTC(2018, 0, 1) + Math.floor((d / docs) * 8 * 365.25 * 86_400_000)).toISOString().slice(0, 10);
    const signature = ` Signed ${author}. Copy to ${pick(DOCTORS)} and ${pick(DOCTORS)}.`;
    insDoc.run(d, pid, p.site, title, title, author, date);
    const versions = rnd() < 0.3 ? 2 : 1;
    let body = '';
    for (let v = 1; v <= versions; v++) {
      body = Array.from({ length: 14 }, () => pick(WORDS)).join(' ') + signature;
      insVersion.run(d, v, body, date);
    }
    insFts.run(d, `${p.given_name} ${p.surname} ${p.mrn}`, author, title, body, p.site);
    if (d % 200_000 === 0) {
      db.exec('COMMIT; BEGIN');
      onProgress?.(d);
    }
  }
  db.exec('COMMIT');
}
