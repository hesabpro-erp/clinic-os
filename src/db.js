import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.CLINIC_DB || path.join(DB_DIR, 'clinic.db');

fs.mkdirSync(DB_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','staff','patient')),
  job_title TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'ar',
  doctor_id INTEGER,
  patient_id INTEGER
);

CREATE TABLE IF NOT EXISTS doctors (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  room TEXT NOT NULL,
  phone TEXT NOT NULL,
  icon TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '',
  fee REAL NOT NULL,
  rating REAL NOT NULL,
  years INTEGER NOT NULL,
  days TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  gender TEXT NOT NULL,
  birth_year INTEGER NOT NULL,
  city TEXT NOT NULL,
  blood TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  doctor_id INTEGER NOT NULL REFERENCES doctors(id),
  day TEXT NOT NULL,
  time TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('exam','consultation','follow_up')),
  status TEXT NOT NULL CHECK (status IN ('confirmed','waiting','completed','cancelled','no_show')),
  queue_no INTEGER NOT NULL,
  fee REAL NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY,
  appointment_id INTEGER REFERENCES appointments(id),
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  doctor_id INTEGER NOT NULL REFERENCES doctors(id),
  diagnosis TEXT NOT NULL,
  prescription TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY,
  invoice_no TEXT NOT NULL UNIQUE,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  visit_id INTEGER REFERENCES visits(id),
  total REAL NOT NULL,
  paid REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('paid','unpaid','partial')),
  method TEXT NOT NULL CHECK (method IN ('cash','card','credit')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lab_tests (
  id INTEGER PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  doctor_id INTEGER NOT NULL REFERENCES doctors(id),
  test TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('requested','in_progress','ready')),
  result TEXT NOT NULL DEFAULT '',
  requested_at TEXT NOT NULL,
  ready_at TEXT
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  channel TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('new','read','replied')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_appt_day ON appointments(day);
CREATE INDEX IF NOT EXISTS idx_appt_doctor ON appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_visits_created ON visits(created_at);
CREATE INDEX IF NOT EXISTS idx_lab_status ON lab_tests(status);
`;


// ---------------------------------------------------------------- enum migration
// Older rows store the Arabic display label in these columns. The label is not data:
// the interface language decides what a value reads as. This maps the labels we know
// to their codes, rebuilds the tables so the CHECK constraints apply, and leaves any
// value we do not recognise exactly as it was, logging it rather than guessing.
const ENUM_MIGRATION = [
  { table: 'appointments', columns: {
      status: { confirmed: 'مؤكد', waiting: 'في الانتظار', completed: 'مكتمل', cancelled: 'ملغي', no_show: 'لم يحضر' },
      kind: { exam: 'كشف', consultation: 'استشارة', follow_up: 'متابعة' } } },
  { table: 'invoices', columns: {
      status: { paid: 'مدفوعة', unpaid: 'غير مدفوعة', partial: 'مدفوع جزئيًا' },
      method: { cash: 'كاش', card: 'فيزا', credit: 'آجل' } } },
  { table: 'lab_tests', columns: {
      status: { requested: 'مطلوب', in_progress: 'قيد التنفيذ', ready: 'جاهز' } } },
  { table: 'messages', columns: {
      status: { new: 'جديد', read: 'مقروء', replied: 'تم الرد' } } },
];

function enumColumnsNeedMigration() {
  for (const { table, columns } of ENUM_MIGRATION) {
    const exists = db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name = ?").get(table);
    if (!exists || !exists.n) continue;
    for (const [col, map] of Object.entries(columns)) {
      const labels = Object.values(map);
      const placeholders = labels.map(() => '?').join(',');
      const hit = db.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${col} IN (${placeholders})`).get(...labels);
      if (hit && hit.n > 0) return true;
    }
  }
  return false;
}

export function migrateEnumCodes() {
  if (!enumColumnsNeedMigration()) return { migrated: false };
  const log = [];
  for (const { table, columns } of ENUM_MIGRATION) {
    const exists = db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name = ?").get(table);
    if (!exists || !exists.n) continue;
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    const cases = Object.entries(columns).map(([col, map]) => {
      const when = Object.entries(map).map(([code, label]) => `WHEN '${label.replace(/'/g, "''")}' THEN '${code}'`).join(' ');
      return `CASE ${col} ${when} ELSE ${col} END AS ${col}`;
    });
    const cols = Object.keys(rows[0] || {}).length ? Object.keys(rows[0]) : [];
    if (!cols.length) continue;
    const selectList = cols.map((c) => (cases.find((x) => x.endsWith(`AS ${c}`)) || c)).join(', ');
    const tmp = `${table}__new`;
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec(`DROP TABLE IF EXISTS ${tmp}`);
    const ddl = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name = ?").get(table).sql;
    db.exec(ddl.replace(`CREATE TABLE ${table}`, `CREATE TABLE ${tmp}`).replace(`CREATE TABLE IF NOT EXISTS ${table}`, `CREATE TABLE ${tmp}`));
    db.exec(`INSERT INTO ${tmp} (${cols.join(',')}) SELECT ${selectList} FROM ${table}`);
    // report anything the map did not recognise
    for (const [col, map] of Object.entries(columns)) {
      const codes = Object.keys(map);
      const ph = codes.map(() => '?').join(',');
      const odd = db.prepare(`SELECT DISTINCT ${col} AS v FROM ${tmp} WHERE ${col} NOT IN (${ph})`).all(...codes);
      for (const r of odd) log.push(`${table}.${col}: left as "${r.v}" (unrecognised)`);
    }
    db.exec(`DROP TABLE ${table}`);
    db.exec(`ALTER TABLE ${tmp} RENAME TO ${table}`);
    db.exec('PRAGMA foreign_keys = ON;');
  }
  for (const line of log) console.warn('[enum migration]', line);
  return { migrated: true, log };
}


db.exec(SCHEMA);

export function one(sql, ...params) {
  return db.prepare(sql).get(...params);
}

export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}

export function isSeeded() {
  const row = one("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='appointments'");
  if (!row || row.n === 0) return false;
  const count = one('SELECT count(*) AS n FROM appointments');
  return count.n > 0;
}
