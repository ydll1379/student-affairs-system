'use strict';

require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PEPPER = process.env.PEPPER || '';
if (!PEPPER || PEPPER.length < 16) {
  console.error('[student-affairs] 请先在 .env 里设置 PEPPER（至少 16 位随机字符串），参考 .env.example');
  process.exit(1);
}

const YEAR = process.env.ACADEMIC_YEAR || '2026-2027';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'app.db');

fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(DB_FILE);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  gender TEXT DEFAULT '',
  grade TEXT DEFAULT '',
  college TEXT DEFAULT '',
  major TEXT DEFAULT '',
  klass TEXT DEFAULT '',
  id_hash TEXT DEFAULT '',
  is_test INTEGER NOT NULL DEFAULT 0,
  profile TEXT,
  created_at TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  student_uid TEXT NOT NULL,
  student_no TEXT NOT NULL,
  student_name TEXT DEFAULT '',
  major_class TEXT DEFAULT '',
  dimension TEXT NOT NULL,
  rule_code TEXT DEFAULT '',
  rule_label TEXT DEFAULT '',
  academic_year TEXT DEFAULT '',
  title TEXT DEFAULT '',
  description TEXT DEFAULT '',
  points REAL NOT NULL DEFAULT 0,
  proof_file TEXT DEFAULT '',
  proof_name TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  review_comment TEXT DEFAULT '',
  reviewed_by TEXT DEFAULT '',
  created_at TEXT,
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_submissions_student ON submissions(student_uid);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);

CREATE TABLE IF NOT EXISTS upload_chunks (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  upload_id TEXT NOT NULL,
  idx INTEGER NOT NULL,
  total INTEGER NOT NULL,
  data TEXT NOT NULL,
  file_name TEXT DEFAULT '',
  created_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_upload_chunks_owner ON upload_chunks(owner, upload_id);

CREATE TABLE IF NOT EXISTS counselors (
  username TEXT PRIMARY KEY,
  name TEXT DEFAULT '',
  pwd_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'counselor',
  classes TEXT NOT NULL DEFAULT '[]',
  must_change INTEGER NOT NULL DEFAULT 1,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  owner TEXT NOT NULL,
  exp INTEGER NOT NULL,
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS guards (
  key TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,
  until INTEGER NOT NULL DEFAULT 0,
  at TEXT
);

`);

const S = (v) => (v == null ? '' : String(v).trim());
const nowIso = () => new Date().toISOString();
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

function pwdHash(password, saltKey) {
  return crypto
    .pbkdf2Sync(String(password), PEPPER + ':' + saltKey, 120000, 32, 'sha256')
    .toString('hex');
}

const suffixHash = (studentNo, suffix) =>
  pwdHash(String(suffix).toUpperCase(), 'stu:' + studentNo);

function safeEq(a, b) {
  const ba = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  return ba.length === bb.length && ba.length > 0 && crypto.timingSafeEqual(ba, bb);
}

module.exports = {
  db,
  PEPPER,
  YEAR,
  DB_FILE,
  UPLOAD_DIR,
  S,
  nowIso,
  sha256,
  pwdHash,
  suffixHash,
  safeEq,
};