'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const {
  db,
  YEAR,
  UPLOAD_DIR,
  S,
  nowIso,
  sha256,
  pwdHash,
  suffixHash,
  safeEq,
} = require('./server/db');

const PORT = Number(process.env.PORT || 3000);
const SESSION_DAYS = Number(process.env.SESSION_DAYS || 7);
const DIMENSIONS = new Set(['moral', 'intellectual', 'physical', 'ability']);
const MAX_FAILS = 5;
const LOCK_MINUTES = 10;
const MAX_PROOF_BYTES = 1.5 * 1024 * 1024;
const MAX_PROOF_CHUNK_CHARS = 48000;
const MAX_PROOF_TOTAL_CHARS = 520000;
const MAX_PROOF_CHUNKS = 20;
const ABILITY_BASE = 60;

class Err extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const round2 = (n) => Math.round(Number(n) * 100) / 100;

function parseProfile(raw) {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function toBaseScore(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? round2(n) : null;
}

function toProfile(row) {
  const p = parseProfile(row.profile) || {};
  // 只展示辅导员导入过的智育/体育基础分；历史学生自填值一律不采用
  const basesImported = Boolean(p.basesImported || p.baseScoresVerified);
  const intellectualBase = basesImported ? toBaseScore(p.intellectualBase) : null;
  const physicalBase = basesImported ? toBaseScore(p.physicalBase) : null;
  return {
    uid: row.id,
    name: row.name || '',
    studentId: row.id,
    majorClass: row.klass || '',
    college: row.college || '',
    major: row.major || '',
    dormitory: p.dormitory || '',
    academicYear: p.academicYear || YEAR,
    intellectualBase,
    physicalBase,
    abilityBase: ABILITY_BASE,
    baseScoresVerified: Boolean(intellectualBase != null && physicalBase != null),
    profileCompleted: Boolean(p.completed),
  };
}

function toSubmission(row) {
  return {
    id: row.id,
    studentUid: row.student_uid,
    studentName: row.student_name || '',
    studentId: row.student_no,
    majorClass: row.major_class || '',
    dimension: row.dimension,
    ruleCode: row.rule_code,
    ruleLabel: row.rule_label,
    academicYear: row.academic_year || YEAR,
    title: row.title || '',
    description: row.description || '',
    points: Number(row.points || 0),
    proofImageData: row.proof_file ? `/uploads/${row.proof_file}` : '',
    proofFileId: row.proof_file || '',
    proofFileName: row.proof_name || '',
    hasProof: Boolean(row.proof_file),
    status: row.status || 'pending',
    reviewComment: row.review_comment || '',
    reviewedBy: row.reviewed_by || '',
    createdAt: row.created_at || '',
    updatedAt: row.updated_at || '',
  };
}


function newSession(role, owner) {
  const token = crypto.randomBytes(32).toString('base64url');
  db.prepare(
    'INSERT INTO sessions (id, role, owner, exp, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(sha256(token), role, owner, Date.now() + SESSION_DAYS * 864e5, nowIso());
  return token;
}

function auth(token, roles) {
  const t = S(token);
  if (!t) throw new Err('UNAUTHORIZED', '请先登录');
  const s = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sha256(t));
  if (!s || !s.exp || s.exp < Date.now()) throw new Err('UNAUTHORIZED', '登录已过期，请重新登录');
  if (roles && !roles.includes(s.role)) throw new Err('FORBIDDEN', '当前账号无权执行该操作');
  return s;
}

function scopedClasses(session) {
  if (session.role === 'admin') return null;
  const row = db.prepare('SELECT classes FROM counselors WHERE username = ?').get(session.owner);
  if (!row) return [];
  try {
    const list = JSON.parse(row.classes || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function checkGuard(key) {
  const g = db.prepare('SELECT * FROM guards WHERE key = ?').get(key);
  if (g && Number(g.until) > Date.now()) {
    const mins = Math.ceil((Number(g.until) - Date.now()) / 60000);
    throw new Err('LOCKED', `密码错误次数过多，请 ${mins} 分钟后再试`);
  }
}

function bumpGuard(key) {
  const g = db.prepare('SELECT * FROM guards WHERE key = ?').get(key);
  const fails = Number(g?.fails || 0) + 1;
  if (fails >= MAX_FAILS) {
    db.prepare(
      'INSERT INTO guards (key, fails, until, at) VALUES (?, 0, ?, ?) ON CONFLICT(key) DO UPDATE SET fails = 0, until = excluded.until, at = excluded.at'
    ).run(key, Date.now() + LOCK_MINUTES * 60000, nowIso());
  } else {
    db.prepare(
      'INSERT INTO guards (key, fails, until, at) VALUES (?, ?, 0, ?) ON CONFLICT(key) DO UPDATE SET fails = excluded.fails, until = 0, at = excluded.at'
    ).run(key, fails, nowIso());
  }
}

function clearGuard(key) {
  db.prepare('DELETE FROM guards WHERE key = ?').run(key);
}

function saveProof(base64, fileName) {
  const raw = String(base64 || '').replace(/^data:[^;]+;base64,/i, '');
  if (!raw) return '';
  const buf = Buffer.from(raw, 'base64');
  if (!buf.length) return '';
  if (buf.length > MAX_PROOF_BYTES) {
    throw new Err('BAD_INPUT', '凭证图片过大，请重新压缩后再上传');
  }
  const ext =
    (S(fileName).split('.').pop() || 'jpg')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 5) || 'jpg';
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  return name;
}

function normalizeUploadId(value) {
  const id = S(value);
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) {
    throw new Err('BAD_INPUT', '上传标识不正确');
  }
  return id;
}

function acceptOwnProofFileId(value) {
  const file = S(value);
  if (!file) return '';
  if (!/^[A-Za-z0-9._-]{1,140}$/.test(file) || !fs.existsSync(path.join(UPLOAD_DIR, file))) {
    throw new Err('BAD_INPUT', '凭证文件不正确');
  }
  return file;
}

function removeProof(file) {
  if (!file) return;
  try {
    fs.unlinkSync(path.join(UPLOAD_DIR, file));
  } catch {
    // ignore
  }
}

const actions = {
  async ping() {
    return { ok: true, year: YEAR, node: process.version };
  },

  async login(ctx, body) {
    const no = S(body.studentNo);
    const suffix = S(body.idSuffix).toUpperCase();
    if (!/^\d{4,30}$/.test(no)) throw new Err('BAD_INPUT', '请输入正确的学号');
    if (!/^[0-9X]{6}$/.test(suffix)) throw new Err('BAD_INPUT', '请输入身份证后六位');
    checkGuard(no);
    const stu = db.prepare('SELECT * FROM students WHERE id = ?').get(no);
    if (!stu || !stu.id_hash || !safeEq(suffixHash(no, suffix), stu.id_hash)) {
      bumpGuard(no);
      throw new Err('AUTH_FAILED', '学号或身份证后六位不正确');
    }
    clearGuard(no);
    const token = newSession('student', no);
    return { token, role: 'student', profile: toProfile(stu) };
  },

  async counselorLogin(ctx, body) {
    const u = S(body.username);
    const pwd = String(body.password || '');
    if (!u || !pwd) throw new Err('BAD_INPUT', '请输入账号和密码');
    checkGuard('adm:' + u);
    const a = db.prepare('SELECT * FROM counselors WHERE username = ?').get(u);
    if (!a || !safeEq(pwdHash(pwd, 'adm:' + u), a.pwd_hash)) {
      bumpGuard('adm:' + u);
      throw new Err('AUTH_FAILED', '账号或密码不正确');
    }
    clearGuard('adm:' + u);
    const token = newSession(a.role || 'counselor', u);
    return {
      token,
      role: a.role || 'counselor',
      counselor: {
        username: u,
        name: a.name || u,
        mustChange: Boolean(a.must_change),
        classes: JSON.parse(a.classes || '[]'),
        role: a.role || 'counselor',
      },
    };
  },

  async me(ctx) {
    const s = auth(ctx.token);
    if (s.role === 'student') {
      const stu = db.prepare('SELECT * FROM students WHERE id = ?').get(s.owner);
      if (!stu) throw new Err('UNAUTHORIZED', '账号不存在');
      return { role: 'student', profile: toProfile(stu) };
    }
    const a = db.prepare('SELECT * FROM counselors WHERE username = ?').get(s.owner);
    return {
      role: s.role,
      counselor: {
        username: s.owner,
        name: (a && a.name) || s.owner,
        mustChange: Boolean(a && a.must_change),
        classes: a ? JSON.parse(a.classes || '[]') : [],
        role: s.role,
      },
    };
  },

  async logout(ctx) {
    if (ctx.token) db.prepare('DELETE FROM sessions WHERE id = ?').run(sha256(ctx.token));
    return { ok: true };
  },

  async changePassword(ctx, body) {
    const s = auth(ctx.token, ['admin', 'counselor']);
    const pwd = String(body.newPassword || '');
    if (pwd.length < 8 || !/[A-Za-z]/.test(pwd) || !/\d/.test(pwd)) {
      throw new Err('BAD_INPUT', '新密码至少 8 位，且需同时包含字母和数字');
    }
    const a = db.prepare('SELECT * FROM counselors WHERE username = ?').get(s.owner);
    if (!a || !safeEq(pwdHash(String(body.oldPassword || ''), 'adm:' + s.owner), a.pwd_hash)) {
      throw new Err('AUTH_FAILED', '原密码不正确');
    }
    db.prepare('UPDATE counselors SET pwd_hash = ?, must_change = 0 WHERE username = ?').run(
      pwdHash(pwd, 'adm:' + s.owner),
      s.owner
    );
    return { ok: true };
  },

  async saveProfile(ctx, body) {
    const s = auth(ctx.token, ['student']);
    const stu = db.prepare('SELECT * FROM students WHERE id = ?').get(s.owner);
    if (!stu) throw new Err('UNAUTHORIZED', '账号不存在');
    const dormitory = S(body.dormitory).slice(0, 40);
    const academicYear = S(body.academicYear).slice(0, 20) || YEAR;
    if (!dormitory) throw new Err('BAD_INPUT', '请填写寝室号');
    const prev = parseProfile(stu.profile) || {};
    const profile = {
      ...prev,
      dormitory,
      academicYear,
      abilityBase: ABILITY_BASE,
      basesImported: Boolean(prev.basesImported || prev.baseScoresVerified),
      completed: true,
      updatedAt: nowIso(),
    };
    db.prepare('UPDATE students SET profile = ?, updated_at = ? WHERE id = ?').run(
      JSON.stringify(profile),
      nowIso(),
      s.owner
    );
    return { profile: toProfile({ ...stu, profile: JSON.stringify(profile) }) };
  },

  async mySubmissions(ctx) {
    const s = auth(ctx.token, ['student']);
    const rows = db
      .prepare('SELECT * FROM submissions WHERE student_uid = ? ORDER BY created_at DESC')
      .all(s.owner);
    return { list: rows.map(toSubmission) };
  },

  async uploadProofChunk(ctx, body) {
    const s = auth(ctx.token, ['student']);
    const uploadId = normalizeUploadId(body.uploadId);
    const index = Number(body.index);
    const total = Number(body.total);
    if (!Number.isInteger(index) || !Number.isInteger(total) || total < 1 || total > MAX_PROOF_CHUNKS) {
      throw new Err('BAD_INPUT', '分片参数不正确');
    }
    if (index < 0 || index >= total) throw new Err('BAD_INPUT', '分片序号不正确');
    const data = String(body.data || '').replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
    if (!data || data.length > MAX_PROOF_CHUNK_CHARS || !/^[A-Za-z0-9+/=]+$/.test(data)) {
      throw new Err('BAD_INPUT', '分片内容不正确');
    }
    db.prepare(
      'INSERT INTO upload_chunks (id, owner, upload_id, idx, total, data, file_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, total=excluded.total, file_name=excluded.file_name, created_at=excluded.created_at'
    ).run(
      `${s.owner}_${uploadId}_${index}`,
      s.owner,
      uploadId,
      index,
      total,
      data,
      S(body.fileName).slice(0, 120),
      nowIso()
    );
    return { ok: true, index, total };
  },

  async finishProofUpload(ctx, body) {
    const s = auth(ctx.token, ['student']);
    const uploadId = normalizeUploadId(body.uploadId);
    const total = Number(body.total);
    if (!Number.isInteger(total) || total < 1 || total > MAX_PROOF_CHUNKS) {
      throw new Err('BAD_INPUT', '分片参数不正确');
    }
    const rows = db
      .prepare('SELECT * FROM upload_chunks WHERE owner = ? AND upload_id = ? ORDER BY idx ASC')
      .all(s.owner, uploadId);
    if (rows.length !== total || rows.some((row, i) => Number(row.idx) !== i)) {
      throw new Err('BAD_INPUT', '凭证分片不完整，请重新上传');
    }
    const joined = rows.map((row) => String(row.data || '')).join('');
    if (!joined || joined.length > MAX_PROOF_TOTAL_CHARS) {
      throw new Err('BAD_INPUT', '凭证图片过大，请重新压缩后再上传');
    }
    const fileName = S(body.fileName).slice(0, 120);
    const fileId = saveProof(joined, fileName);
    if (!fileId) throw new Err('BAD_INPUT', '凭证上传失败，请重试');
    db.prepare('DELETE FROM upload_chunks WHERE owner = ? AND upload_id = ?').run(s.owner, uploadId);
    return { fileId, fileName };
  },

  async createSubmission(ctx, body) {
    const s = auth(ctx.token, ['student']);
    const stu = db.prepare('SELECT * FROM students WHERE id = ?').get(s.owner);
    if (!stu) throw new Err('UNAUTHORIZED', '账号不存在');
    const profile = parseProfile(stu.profile);
    if (!profile || !profile.completed) throw new Err('BAD_INPUT', '请先完善学生档案');
    const dimension = S(body.dimension);
    if (!DIMENSIONS.has(dimension)) throw new Err('BAD_INPUT', '测评维度不正确');
    const title = S(body.title).slice(0, 100);
    if (!title) throw new Err('BAD_INPUT', '请填写项目名称或获奖事由');
    const points = round2(body.points);
    if (!Number.isFinite(points) || points < -40 || points > 50) {
      throw new Err('BAD_INPUT', '申报分值须在 -40 到 50 分之间');
    }
    const proofFile = body.proofFileId
      ? acceptOwnProofFileId(body.proofFileId)
      : body.proofBase64
      ? saveProof(body.proofBase64, body.proofFileName)
      : '';
    const now = nowIso();
    const row = {
      id: crypto.randomUUID(),
      student_uid: s.owner,
      student_no: s.owner,
      student_name: stu.name || '',
      major_class: stu.klass || '',
      dimension,
      rule_code: S(body.ruleCode).slice(0, 60),
      rule_label: S(body.ruleLabel).slice(0, 80),
      academic_year: S(body.academicYear).slice(0, 20) || YEAR,
      title,
      description: S(body.description).slice(0, 400),
      points,
      proof_file: proofFile,
      proof_name: S(body.proofFileName).slice(0, 120),
      status: 'pending',
      review_comment: '',
      reviewed_by: '',
      created_at: now,
      updated_at: now,
    };
    db.prepare(
      `INSERT INTO submissions (id, student_uid, student_no, student_name, major_class, dimension, rule_code, rule_label, academic_year, title, description, points, proof_file, proof_name, status, review_comment, reviewed_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      row.id,
      row.student_uid,
      row.student_no,
      row.student_name,
      row.major_class,
      row.dimension,
      row.rule_code,
      row.rule_label,
      row.academic_year,
      row.title,
      row.description,
      row.points,
      row.proof_file,
      row.proof_name,
      row.status,
      row.review_comment,
      row.reviewed_by,
      row.created_at,
      row.updated_at
    );
    return { submission: toSubmission(row) };
  },

  async updateSubmission(ctx, body) {
    const s = auth(ctx.token, ['student']);
    const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(S(body.id));
    if (!sub || sub.student_uid !== s.owner) throw new Err('NOT_FOUND', '申报记录不存在');
    if (sub.status !== 'pending') throw new Err('FORBIDDEN', '已审核的材料不能修改');
    const points = round2(body.points);
    if (!Number.isFinite(points) || points < -40 || points > 50) {
      throw new Err('BAD_INPUT', '申报分值须在 -40 到 50 分之间');
    }
    const title = S(body.title).slice(0, 100);
    if (!title) throw new Err('BAD_INPUT', '请填写项目名称或获奖事由');
    let proofFile = sub.proof_file;
    if (body.proofFileId) {
      removeProof(sub.proof_file);
      proofFile = acceptOwnProofFileId(body.proofFileId);
    } else if (body.proofBase64) {
      removeProof(sub.proof_file);
      proofFile = saveProof(body.proofBase64, body.proofFileName);
    } else if (body.proofRemoved) {
      removeProof(sub.proof_file);
      proofFile = '';
    }
    const patch = {
      dimension: S(body.dimension) || sub.dimension,
      rule_code: S(body.ruleCode).slice(0, 60),
      rule_label: S(body.ruleLabel).slice(0, 80),
      academic_year: S(body.academicYear).slice(0, 20) || YEAR,
      title,
      description: S(body.description).slice(0, 400),
      points,
      proof_file: proofFile,
      proof_name: S(body.proofFileName).slice(0, 120),
    };
    db.prepare(
      `UPDATE submissions SET dimension=?, rule_code=?, rule_label=?, academic_year=?, title=?, description=?, points=?, proof_file=?, proof_name=?, updated_at=? WHERE id=?`
    ).run(
      patch.dimension,
      patch.rule_code,
      patch.rule_label,
      patch.academic_year,
      patch.title,
      patch.description,
      patch.points,
      patch.proof_file,
      patch.proof_name,
      nowIso(),
      sub.id
    );
    return { submission: toSubmission({ ...sub, ...patch }) };
  },

  async deleteSubmission(ctx, body) {
    const s = auth(ctx.token, ['student']);
    const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(S(body.id));
    if (!sub || sub.student_uid !== s.owner) throw new Err('NOT_FOUND', '申报记录不存在');
    if (sub.status !== 'pending') throw new Err('FORBIDDEN', '已审核的材料不能撤回');
    db.prepare('DELETE FROM submissions WHERE id = ?').run(sub.id);
    removeProof(sub.proof_file);
    return { ok: true };
  },

  async getProof(ctx, body) {
    const s = auth(ctx.token);
    const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(S(body.id));
    if (!sub) throw new Err('NOT_FOUND', '申报记录不存在');
    if (s.role === 'student' && sub.student_uid !== s.owner) {
      throw new Err('FORBIDDEN', '无权查看该凭证');
    }
    if (s.role === 'counselor') {
      const classes = scopedClasses(s);
      if (!classes.includes(sub.major_class)) {
        throw new Err('FORBIDDEN', '该学生不在你的负责范围内');
      }
    }
    if (!sub.proof_file) throw new Err('NOT_FOUND', '该申报没有图片凭证');
    return { url: `/uploads/${sub.proof_file}`, fileName: sub.proof_name || '' };
  },

  async counselorData(ctx) {
    const s = auth(ctx.token, ['admin', 'counselor']);
    const classes = scopedClasses(s);
    const students = db
      .prepare('SELECT * FROM students WHERE is_test = 0 ORDER BY id ASC')
      .all()
      .filter((stu) => !classes || classes.includes(stu.klass));
    const allowed = new Set(students.map((stu) => stu.id));
    const subs = db
      .prepare('SELECT * FROM submissions ORDER BY created_at DESC')
      .all()
      .filter((sub) => !classes || allowed.has(sub.student_uid));
    return {
      year: YEAR,
      students: students.map(toProfile),
      submissions: subs.map(toSubmission),
      scope: classes,
    };
  },

  async reviewSubmission(ctx, body) {
    const s = auth(ctx.token, ['admin', 'counselor']);
    const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(S(body.id));
    if (!sub) throw new Err('NOT_FOUND', '申报记录不存在');
    if (s.role !== 'admin') {
      const classes = scopedClasses(s);
      if (!classes.includes(sub.major_class)) {
        throw new Err('FORBIDDEN', '该学生不在你的负责范围内');
      }
    }
    const status = S(body.status);
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      throw new Err('BAD_INPUT', '审核状态不正确');
    }
    const points = round2(body.points);
    if (!Number.isFinite(points) || points < -40 || points > 50) {
      throw new Err('BAD_INPUT', '核定分值须在 -40 到 50 分之间');
    }
    const comment = S(body.comment).slice(0, 300);
    if (status === 'rejected' && !comment) throw new Err('BAD_INPUT', '驳回时请填写审核说明');
    db.prepare(
      'UPDATE submissions SET status=?, points=?, review_comment=?, reviewed_by=?, updated_at=? WHERE id=?'
    ).run(status, points, comment, s.owner, nowIso(), sub.id);
    return {
      submission: toSubmission({
        ...sub,
        status,
        points,
        review_comment: comment,
        reviewed_by: s.owner,
        updated_at: nowIso(),
      }),
    };
  },

  async setBaseScores(ctx, body) {
    const s = auth(ctx.token, ['admin', 'counselor']);
    const no = S(body.studentId);
    const stu = db.prepare('SELECT * FROM students WHERE id = ?').get(no);
    if (!stu) throw new Err('NOT_FOUND', '学生不存在');
    if (s.role !== 'admin') {
      const classes = scopedClasses(s);
      if (!classes.includes(stu.klass)) {
        throw new Err('FORBIDDEN', '该学生不在你的负责范围内');
      }
    }
    const int = round2(body.intellectualBase);
    const phy = round2(body.physicalBase);
    for (const v of [int, phy]) {
      if (!Number.isFinite(v) || v < 0 || v > 100) {
        throw new Err('BAD_INPUT', '智育、体育基础分须在 0 到 100 之间');
      }
    }
    const prev = parseProfile(stu.profile) || {};
    const profile = {
      ...prev,
      intellectualBase: int,
      physicalBase: phy,
      abilityBase: ABILITY_BASE,
      basesImported: true,
      baseScoresVerified: true,
      updatedAt: nowIso(),
    };
    db.prepare('UPDATE students SET profile = ?, updated_at = ? WHERE id = ?').run(
      JSON.stringify(profile),
      nowIso(),
      no
    );
    return { ok: true };
  },

  async importBaseScores(ctx, body) {
    const s = auth(ctx.token, ['admin', 'counselor']);
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length) throw new Err('BAD_INPUT', '没有可导入的成绩');
    if (rows.length > 200) throw new Err('BAD_INPUT', '单批最多导入 200 条');
    const classes = s.role === 'admin' ? null : scopedClasses(s);

    let updated = 0;
    let skipped = 0;
    const errors = [];
    const parseScore = (value, label) => {
      if (value === undefined || value === null || value === '') return { ok: true, value: undefined };
      const n = round2(value);
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        return { ok: false, message: `${label}须在 0 到 100 之间` };
      }
      return { ok: true, value: n };
    };

    for (const row of rows) {
      const no = S(row.studentId);
      if (!no) {
        skipped++;
        errors.push({ studentId: '', message: '缺少学号' });
        continue;
      }
      const stu = db.prepare('SELECT * FROM students WHERE id = ?').get(no);
      if (!stu) {
        skipped++;
        errors.push({ studentId: no, message: '学生不存在' });
        continue;
      }
      if (classes && !classes.includes(stu.klass)) {
        skipped++;
        errors.push({ studentId: no, message: '不在负责班级范围内' });
        continue;
      }
      const int = parseScore(row.intellectualBase, '智育基础分');
      const phy = parseScore(row.physicalBase, '体育基础分');
      if (!int.ok || !phy.ok) {
        skipped++;
        errors.push({ studentId: no, message: (!int.ok && int.message) || phy.message });
        continue;
      }
      if (int.value === undefined && phy.value === undefined) {
        skipped++;
        errors.push({ studentId: no, message: '智育、体育成绩均为空' });
        continue;
      }
      const prev = parseProfile(stu.profile) || {};
      // 未在本次导入中的一列，只有在历史上确实导入过时才保留，避免复活学生自填值
      const previouslyImported = Boolean(prev.basesImported || prev.baseScoresVerified);
      const nextInt =
        int.value !== undefined
          ? int.value
          : previouslyImported
          ? toBaseScore(prev.intellectualBase)
          : null;
      const nextPhy =
        phy.value !== undefined
          ? phy.value
          : previouslyImported
          ? toBaseScore(prev.physicalBase)
          : null;
      const profile = {
        ...prev,
        intellectualBase: nextInt,
        physicalBase: nextPhy,
        abilityBase: ABILITY_BASE,
        basesImported: true,
        baseScoresVerified: nextInt != null && nextPhy != null,
        updatedAt: nowIso(),
      };
      db.prepare('UPDATE students SET profile = ?, updated_at = ? WHERE id = ?').run(
        JSON.stringify(profile),
        nowIso(),
        no
      );
      updated++;
    }

    return { updated, skipped, errors };
  },

  async listCounselors(ctx) {
    auth(ctx.token, ['admin', 'counselor']);
    const rows = db.prepare('SELECT * FROM counselors ORDER BY created_at ASC').all();
    return {
      list: rows.map((a) => ({
        username: a.username,
        name: a.name || a.username,
        role: a.role || 'counselor',
        classes: JSON.parse(a.classes || '[]'),
        createdAt: a.created_at || '',
      })),
    };
  },

  async addCounselor(ctx, body) {
    const s = auth(ctx.token, ['admin']);
    const username = S(body.username);
    if (!/^[A-Za-z0-9_-]{2,20}$/.test(username)) {
      throw new Err('BAD_INPUT', '账号需为 2-20 位字母、数字、下划线或连字符');
    }
    const pwd = String(body.password || '');
    if (pwd.length < 8 || !/[A-Za-z]/.test(pwd) || !/\d/.test(pwd)) {
      throw new Err('BAD_INPUT', '初始密码至少 8 位，且需同时包含字母和数字');
    }
    const exists = db.prepare('SELECT 1 FROM counselors WHERE username = ?').get(username);
    if (exists) throw new Err('BAD_INPUT', '该账号已存在');
    const classes = [
      ...new Set(
        (Array.isArray(body.classes) ? body.classes : [])
          .map((x) => S(x).slice(0, 60))
          .filter(Boolean)
      ),
    ].slice(0, 100);
    if (!classes.length) throw new Err('BAD_INPUT', '请至少分配一个负责班级');
    db.prepare(
      'INSERT INTO counselors (username, name, pwd_hash, role, classes, must_change, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)'
    ).run(
      username,
      S(body.name).slice(0, 40) || username,
      pwdHash(pwd, 'adm:' + username),
      'counselor',
      JSON.stringify(classes),
      nowIso()
    );
    return { username };
  },

  async setCounselorClasses(ctx, body) {
    auth(ctx.token, ['admin']);
    const u = S(body.username);
    const a = db.prepare('SELECT * FROM counselors WHERE username = ?').get(u);
    if (!a) throw new Err('NOT_FOUND', '账号不存在');
    if ((a.role || 'counselor') === 'admin') {
      throw new Err('BAD_INPUT', '主管理员默认可见全部学生');
    }
    const classes = [
      ...new Set(
        (Array.isArray(body.classes) ? body.classes : [])
          .map((x) => S(x).slice(0, 60))
          .filter(Boolean)
      ),
    ].slice(0, 100);
    if (!classes.length) throw new Err('BAD_INPUT', '请至少分配一个负责班级');
    db.prepare('UPDATE counselors SET classes = ? WHERE username = ?').run(
      JSON.stringify(classes),
      u
    );
    return { ok: true, classes };
  },
};

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST,GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/healthz', (req, res) => res.json({ ok: true, year: YEAR }));

app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    maxAge: '7d',
    setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=604800'),
  })
);

app.post('/api', async (req, res) => {
  const body = req.body || {};
  const action = S(body.action);
  const headerToken = S(req.headers.authorization).replace(/^Bearer\s+/i, '');
  const ctx = { token: S(body.token) || headerToken };
  const fn = actions[action];
  if (!fn) {
    return res
      .status(404)
      .json({ ok: false, code: 'NOT_FOUND', error: '未知接口' });
  }
  try {
    const data = await fn(ctx, body.data || {});
    res.json({ ok: true, data });
  } catch (e) {
    const status =
      e.code === 'UNAUTHORIZED'
        ? 401
        : e.code === 'FORBIDDEN'
        ? 403
        : e.code === 'AUTH_FAILED'
        ? 401
        : e.code === 'LOCKED'
        ? 429
        : e.code === 'NOT_FOUND'
        ? 404
        : 400;
    if (status >= 500) console.error('[student-affairs]', action, e);
    res.status(status).json({
      ok: false,
      code: e.code || 'ERROR',
      error: e.message || '服务异常',
    });
  }
});

const distDir = path.join(__dirname, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res
      .status(200)
      .type('text/plain')
      .send('前端尚未构建：请先执行 npm run build，再访问 http://localhost:' + PORT);
  });
}

app.listen(PORT, () => {
  console.log(`[student-affairs] 学工系统已启动: http://localhost:${PORT}`);
});