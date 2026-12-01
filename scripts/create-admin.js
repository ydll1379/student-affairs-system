'use strict';

const { db, pwdHash, nowIso } = require('../server/db');

const [, , username, password, name] = process.argv;

if (!username || !password) {
  console.error('用法: npm run create-admin -- <账号> <密码> [姓名]');
  console.error('示例: npm run create-admin -- T001 "Zct@2026" 辅导员');
  process.exit(1);
}

if (!/^[A-Za-z0-9_-]{2,20}$/.test(username)) {
  console.error('账号需为 2-20 位字母、数字、下划线或连字符');
  process.exit(1);
}

if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  console.error('密码至少 8 位，且需同时包含字母和数字');
  process.exit(1);
}

const exists = db.prepare('SELECT 1 FROM counselors WHERE username = ?').get(username);
if (exists) {
  console.error(`账号 ${username} 已存在。如需重置密码，请先在数据库里删除或修改该账号。`);
  process.exit(1);
}

db.prepare(
  'INSERT INTO counselors (username, name, pwd_hash, role, classes, must_change, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
).run(
  username,
  name || username,
  pwdHash(password, 'adm:' + username),
  'admin',
  '[]',
  nowIso()
);

console.log(`已创建主管理员：${username}（${name || username}）`);
console.log('请用该账号登录「辅导员登录」，登录后可创建其他辅导员并分配班级。');