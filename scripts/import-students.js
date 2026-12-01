'use strict';

const fs = require('node:fs');
const { db, S, suffixHash, nowIso } = require('../server/db');

const file = process.argv[2];
if (!file) {
  console.error('用法: npm run import -- <students.csv>');
  console.error(
    'CSV 表头需要: 学号,姓名,性别,年级,学院,专业,班级,身份证号（也支持英文表头 studentNo,name,...）'
  );
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      if (row.some((c) => String(c).trim() !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => String(c).trim() !== '')) rows.push(row);
  return rows;
}

const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const rows = parseCsv(raw);
if (!rows.length) {
  console.error('CSV 为空');
  process.exit(1);
}

const header = rows[0].map((h) => S(h));
const aliases = {
  学号: 'studentNo',
  studentNo: 'studentNo',
  姓名: 'name',
  name: 'name',
  性别: 'gender',
  gender: 'gender',
  年级: 'grade',
  grade: 'grade',
  学院: 'college',
  college: 'college',
  专业: 'major',
  major: 'major',
  班级: 'klass',
  klass: 'klass',
  身份证号: 'idNo',
  idNo: 'idNo',
};
const map = {};
header.forEach((h, i) => {
  const key = aliases[h];
  if (key) map[key] = i;
});

for (const required of ['studentNo', 'name', 'klass', 'idNo']) {
  if (map[required] === undefined) {
    console.error(`CSV 缺少列: ${required}`);
    process.exit(1);
  }
}

let created = 0;
let updated = 0;
let skipped = 0;

db.exec('BEGIN');
try {
  const existsStmt = db.prepare('SELECT 1 FROM students WHERE id = ?');
  const insert = db.prepare(
    `INSERT INTO students (id, name, gender, grade, college, major, klass, id_hash, is_test, profile, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?)`
  );
  const update = db.prepare(
    `UPDATE students SET name=?, gender=?, grade=?, college=?, major=?, klass=?, id_hash=?, updated_at=? WHERE id=?`
  );

  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    const no = S(row[map.studentNo]);
    const name = S(row[map.name]).slice(0, 40);
    const klass = S(row[map.klass]).slice(0, 60);
    const idNo = S(row[map.idNo]).toUpperCase();
    if (!/^\d{4,30}$/.test(no) || !name || !klass || idNo.length < 6) {
      skipped += 1;
      continue;
    }
    const hash = suffixHash(no, idNo.slice(-6));
    if (existsStmt.get(no)) {
      update.run(
        name,
        S(row[map.gender]).slice(0, 10),
        S(row[map.grade]).slice(0, 10),
        S(row[map.college]).slice(0, 60),
        S(row[map.major]).slice(0, 60),
        klass,
        hash,
        nowIso(),
        no
      );
      updated += 1;
    } else {
      const now = nowIso();
      insert.run(
        no,
        name,
        S(row[map.gender]).slice(0, 10),
        S(row[map.grade]).slice(0, 10),
        S(row[map.college]).slice(0, 60),
        S(row[map.major]).slice(0, 60),
        klass,
        hash,
        now,
        now
      );
      created += 1;
    }
  }
  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  console.error('导入失败:', e.message);
  process.exit(1);
}

console.log(`导入完成：新增 ${created}，更新 ${updated}，跳过 ${skipped}`);
console.log('身份证号只用于计算后六位哈希，未写入数据库。');