// Schema for Shuaa Radiology — real SQLite (sql.js build of SQLite 3).
// Integrity that matters is enforced by the database itself, not the UI:
//  - a machine can never hold two overlapping exams (triggers on insert AND update)
//  - an exam can never end before it starts
//  - one report per exam, invoices have real items and payments

module.exports = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS machines (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  code         TEXT NOT NULL UNIQUE,
  name_ar      TEXT NOT NULL,
  name_en      TEXT NOT NULL,
  modality     TEXT NOT NULL CHECK (modality IN ('xray','ct','mri','us','mammo')),
  room         TEXT,
  slot_minutes INTEGER NOT NULL DEFAULT 15,
  open_at      TEXT NOT NULL DEFAULT '08:00',
  close_at     TEXT NOT NULL DEFAULT '22:00',
  active       INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS exams (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  code             TEXT NOT NULL UNIQUE,
  name_ar          TEXT NOT NULL,
  name_en          TEXT NOT NULL,
  modality         TEXT NOT NULL CHECK (modality IN ('xray','ct','mri','us','mammo')),
  price            REAL NOT NULL DEFAULT 0,
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  prep_ar          TEXT,
  prep_en          TEXT,
  active           INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS patients (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT NOT NULL UNIQUE,
  name_ar     TEXT NOT NULL,
  name_en     TEXT,
  phone       TEXT,
  gender      TEXT NOT NULL DEFAULT 'male' CHECK (gender IN ('male','female')),
  birth_date  TEXT,
  national_id TEXT,
  address     TEXT,
  notes       TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS doctors (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  code           TEXT NOT NULL UNIQUE,
  name_ar        TEXT NOT NULL,
  name_en        TEXT,
  phone          TEXT,
  clinic         TEXT,
  specialty      TEXT,
  commission_pct REAL NOT NULL DEFAULT 0,
  active         INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS radiologists (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  title   TEXT,
  active  INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS appointments (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  code           TEXT NOT NULL UNIQUE,
  patient_id     INTEGER NOT NULL REFERENCES patients(id),
  machine_id     INTEGER NOT NULL REFERENCES machines(id),
  exam_id        INTEGER NOT NULL REFERENCES exams(id),
  doctor_id      INTEGER REFERENCES doctors(id),
  radiologist_id INTEGER REFERENCES radiologists(id),
  start_at       TEXT NOT NULL,
  end_at         TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'booked'
                 CHECK (status IN ('booked','arrived','in_progress','completed','reported','delivered','cancelled','no_show')),
  priority       TEXT NOT NULL DEFAULT 'routine'
                 CHECK (priority IN ('routine','urgent','stat')),
  notes          TEXT,
  created_at     TEXT NOT NULL,
  started_at     TEXT,
  completed_at   TEXT
);
CREATE INDEX IF NOT EXISTS idx_appt_start ON appointments(start_at);
CREATE INDEX IF NOT EXISTS idx_appt_machine ON appointments(machine_id, start_at);
CREATE INDEX IF NOT EXISTS idx_appt_patient ON appointments(patient_id);

CREATE TABLE IF NOT EXISTS reports (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id  INTEGER NOT NULL UNIQUE REFERENCES appointments(id),
  radiologist_id  INTEGER REFERENCES radiologists(id),
  template_code   TEXT,
  clinical_notes  TEXT,
  technique       TEXT,
  findings        TEXT,
  impression      TEXT,
  recommendation  TEXT,
  status          TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','final')),
  created_at      TEXT NOT NULL,
  finalized_at    TEXT,
  amended_at      TEXT
);

CREATE TABLE IF NOT EXISTS report_templates (
  code          TEXT PRIMARY KEY,
  modality      TEXT NOT NULL,
  name_ar       TEXT NOT NULL,
  name_en       TEXT NOT NULL,
  technique_ar  TEXT,
  technique_en  TEXT,
  findings_ar   TEXT,
  findings_en   TEXT,
  impression_ar TEXT,
  impression_en TEXT
);

CREATE TABLE IF NOT EXISTS deliveries (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  appointment_id INTEGER NOT NULL REFERENCES appointments(id),
  recipient_name TEXT NOT NULL,
  relation      TEXT,
  films         INTEGER NOT NULL DEFAULT 0,
  media         TEXT,
  report_copy   INTEGER NOT NULL DEFAULT 1,
  delivered_at  TEXT NOT NULL,
  note          TEXT
);

CREATE TABLE IF NOT EXISTS invoices (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  number         TEXT NOT NULL UNIQUE,
  patient_id     INTEGER NOT NULL REFERENCES patients(id),
  appointment_id INTEGER REFERENCES appointments(id),
  issued_at      TEXT NOT NULL,
  subtotal       REAL NOT NULL DEFAULT 0,
  discount       REAL NOT NULL DEFAULT 0,
  total          REAL NOT NULL DEFAULT 0,
  paid           REAL NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','partial','paid','void')),
  notes          TEXT
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id     INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  description_ar TEXT NOT NULL,
  description_en TEXT,
  qty            REAL NOT NULL DEFAULT 1,
  price          REAL NOT NULL DEFAULT 0,
  total          REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS payments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  paid_at    TEXT NOT NULL,
  amount     REAL NOT NULL,
  method     TEXT NOT NULL DEFAULT 'cash',
  ref        TEXT
);

-- ---------- guards ----------
CREATE TRIGGER IF NOT EXISTS trg_appt_guard_insert
BEFORE INSERT ON appointments
BEGIN
  SELECT CASE WHEN NEW.end_at <= NEW.start_at
    THEN RAISE(ABORT, 'BAD_TIME_RANGE') END;
  SELECT CASE WHEN NEW.status <> 'cancelled' AND EXISTS (
      SELECT 1 FROM appointments a
       WHERE a.machine_id = NEW.machine_id
         AND a.status <> 'cancelled'
         AND NEW.start_at < a.end_at
         AND a.start_at < NEW.end_at)
    THEN RAISE(ABORT, 'MACHINE_SLOT_CONFLICT') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_appt_guard_update
BEFORE UPDATE ON appointments
BEGIN
  SELECT CASE WHEN NEW.end_at <= NEW.start_at
    THEN RAISE(ABORT, 'BAD_TIME_RANGE') END;
  SELECT CASE WHEN NEW.status <> 'cancelled' AND EXISTS (
      SELECT 1 FROM appointments a
       WHERE a.machine_id = NEW.machine_id
         AND a.status <> 'cancelled'
         AND a.id <> NEW.id
         AND NEW.start_at < a.end_at
         AND a.start_at < NEW.end_at)
    THEN RAISE(ABORT, 'MACHINE_SLOT_CONFLICT') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_payment_guard
BEFORE INSERT ON payments
BEGIN
  SELECT CASE WHEN NEW.amount <= 0
    THEN RAISE(ABORT, 'BAD_PAYMENT_AMOUNT') END;
END;
`;
