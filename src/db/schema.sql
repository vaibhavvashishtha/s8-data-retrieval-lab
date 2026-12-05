-- Aarogya patient-document archive: the data model as proposed by the vendor's assistant (docs/s8/proposal.md).
-- Applied by `npm run seed` (new database) and `npm run migrate` (existing database), so every statement is idempotent.

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY,
  mrn TEXT NOT NULL UNIQUE,
  given_name TEXT NOT NULL,
  surname TEXT NOT NULL,
  site TEXT NOT NULL,
  birth_year INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  site TEXT NOT NULL,
  doc_type TEXT NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Every edit to a document's text is a new version. The search shows the latest.
CREATE TABLE IF NOT EXISTS document_versions (
  id INTEGER PRIMARY KEY,
  document_id INTEGER NOT NULL REFERENCES documents(id),
  version INTEGER NOT NULL,
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Full-text index over the latest version. Contentless: the text lives in the tables above.
CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
  patient, author, title, body, site,
  content = '',
  tokenize = 'unicode61'
);

-- Assistant's fix for "search is slow at 2M": index the columns the search uses.
CREATE INDEX IF NOT EXISTS idx_documents_created ON documents (created_at);
CREATE INDEX IF NOT EXISTS idx_documents_author ON documents (author);
CREATE INDEX IF NOT EXISTS idx_patients_surname ON patients (surname);
CREATE INDEX IF NOT EXISTS idx_versions_version ON document_versions (version);
CREATE INDEX IF NOT EXISTS idx_versions_updated ON document_versions (updated_at);
