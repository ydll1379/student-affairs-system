# Student Affairs System

合肥理工学院 · 学工系统 / 综合素质测评

一套可自托管的学生工作平台，当前包含两个系统：

- **学工系统**：`/`，统一登录、学生 / 教师工作台和模块入口
- **综合素质测评**：`/evaluation.html`，四维测评、材料申报、辅导员审核和成绩总表

> 本仓库只包含「学工系统 + 综测系统」。评奖评优、困难生认定等其他模块暂未放入本仓库。

学生使用「学号 + 身份证后六位」登录，辅导员使用账号密码登录。身份证号只参与 PBKDF2 哈希，不写入数据库。

## 界面预览

> 截图使用虚构演示数据，不包含真实学生信息。

![学工系统主页](docs/screenshots/00-portal.png)

![成绩总览](docs/screenshots/02-dashboard.png)

![得分明细](docs/screenshots/03-score-breakdown.png)

![材料申报](docs/screenshots/04-submission-drawer.png)

![申报时间线](docs/screenshots/05-timeline.png)

![综测细则](docs/screenshots/06-rules.png)

![辅导员审核队列](docs/screenshots/08-counselor-queue.png)

![学生成绩总表](docs/screenshots/09-counselor-roster.png)

## 功能

- 学生端：四维成绩看板、得分明细、加分材料申报（图片凭证）、审核时间线、综测细则
- 辅导员端：材料审核队列、学生成绩总表、批量导入智育 / 体育基础分、CSV 导出、学生档案与账号管理
- 基础分：德育 60 分、能力 60 分固定；智育、体育由辅导员统一导入，学生不可自填
- 权限：主管理员可见全部学生；普通辅导员只看负责班级；学生无法进入审核端
- 数据：SQLite 单文件数据库 + 本地上传目录，方便备份和迁移

## 技术栈

- 前端：React 19 + Vite + Tailwind CSS
- 后端：Node.js + Express
- 数据库：Node 内置 `node:sqlite`（要求 Node.js >= 22.13）
- 部署形态：单进程 Node 服务，同时提供 `/api` 和 `dist` 静态页面

## 目录结构

```text
.
├── index.html                 # 学工系统入口
├── evaluation.html            # 综测系统入口
├── server.js                  # Express 入口：API + 静态托管 + 上传目录
├── server/db.js               # SQLite 表结构、哈希与工具函数
├── scripts/
│   ├── create-admin.js        # 创建主管理员
│   └── import-students.js     # 导入学生名单
├── src/                       # React 前端源码
├── docs/screenshots/          # README 截图
├── Dockerfile
├── docker-compose.yml
├── deploy/nginx.conf.example
├── .env.example
└── students.example.csv
```

## 环境要求

- Linux 服务器（推荐 Ubuntu 22.04 / 24.04）
- 1 核 2G 内存即可起步，建议 2 核 4G
- 20GB 以上磁盘，用于 SQLite、上传凭证和备份
- Node.js 22.13+；或直接使用 Docker
- 一个域名；正式环境必须启用 HTTPS

## 需要配置什么

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

| 配置 | 是否必填 | 说明 |
| --- | --- | --- |
| `PEPPER` | 必填 | 身份证后六位哈希的全局盐，至少 16 位，建议 32 位以上随机字符串；**导入学生后不可更改** |
| `PORT` | 可选 | Node 监听端口，默认 `3000` |
| `ACADEMIC_YEAR` | 可选 | 默认学年，例如 `2026-2027` |
| `SESSION_DAYS` | 可选 | 登录有效期，默认 `7` 天 |
| `DATA_DIR` | 可选 | SQLite 数据目录，默认 `./data` |
| `UPLOAD_DIR` | 可选 | 凭证图片目录，默认 `./uploads` |

生成 `PEPPER`：

```bash
openssl rand -hex 32
```

> 不要把 `.env` 提交到 Git。`data/`、`uploads/`、`dist/` 也已在 `.gitignore` 中排除。

## 部署方式一：Docker（推荐）

### 1. 准备目录

```bash
git clone <本仓库地址> student-affairs-system
cd student-affairs-system
mkdir -p data uploads
cp .env.example .env
# 编辑 .env，至少填写 PEPPER
```

### 2. 构建并启动

```bash
docker compose up -d --build
docker compose logs -f
```

默认只监听 `127.0.0.1:3000`，由 Nginx 对外提供访问。`data/` 和 `uploads/` 已挂载到宿主机，容器重建不会丢数据。

### 3. 创建主管理员

```bash
docker compose exec student-affairs npm run create-admin -- T001 "Zct@2026" 辅导员
```

首次登录后建议立即修改密码。

### 4. 导入学生名单

准备 CSV（表头支持中文或英文）：

```csv
学号,姓名,性别,年级,学院,专业,班级,身份证号
2026990001,测试甲,男,2026,测试学院,测试专业,2026级测试1班,110101200701011234
```

拷贝到服务器后，先放入容器再导入：

```bash
docker compose cp students.csv student-affairs:/app/students.csv
docker compose exec student-affairs npm run import -- /app/students.csv
```

也可以先使用仓库内的 `students.example.csv` 试跑。身份证号只用于计算后六位哈希，不会落库。

### 5. 配置 Nginx 和 HTTPS

将 `deploy/nginx.conf.example` 复制到 Nginx 配置目录，修改 `server_name`，然后：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

使用 Certbot 申请证书：

```bash
sudo certbot --nginx -d student-affairs.example.edu.cn
```

Nginx 中需要保留：

```nginx
client_max_body_size 10m;
```

否则较大的凭证图片可能上传失败。

## 部署方式二：直接运行 Node

```bash
npm ci
npm run build
cp .env.example .env
# 编辑 .env
npm start
```

生产环境建议用 systemd 守护：

```ini
[Unit]
Description=HFIT Student Affairs System
After=network.target

[Service]
WorkingDirectory=/opt/student-affairs-system
EnvironmentFile=/opt/student-affairs-system/.env
ExecStart=/usr/bin/node /opt/student-affairs-system/server.js
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now student-affairs
sudo systemctl status student-affairs
```

同样用 Nginx 反向代理到 `127.0.0.1:3000`，并配置 HTTPS。

## 首次启动检查

```bash
curl http://127.0.0.1:3000/api -X POST \
  -H 'Content-Type: application/json' \
  -d '{"action":"ping"}'
```

正常返回：

```json
{"ok":true,"data":{"ok":true,"year":"2026-2027","node":"v22.x"}}
```

然后访问：

- `https://你的域名/`：学工系统
- `https://你的域名/evaluation.html`：综测系统

## 备份与恢复

需要备份两处：

```text
data/app.db      # SQLite 数据库
uploads/         # 凭证图片
```

建议每日备份。最稳妥的方式是短暂停止服务后打包：

```bash
docker compose stop
tar -czf backup-$(date +%F).tar.gz data uploads .env
docker compose start
```

如果服务器安装了 `sqlite3`，也可以在线备份：

```bash
sqlite3 data/app.db ".backup 'data/app-$(date +%F).db'"
```

恢复时停止服务，用备份覆盖 `data/` 和 `uploads/`，再启动。

## 升级流程

```bash
git pull
docker compose up -d --build
```

升级前先做备份。数据库表使用 `CREATE TABLE IF NOT EXISTS` 初始化；如果后续版本增加字段，需要按版本说明执行迁移。

## 安全清单

- 正式环境必须使用 HTTPS，不要直接暴露 Node 端口
- `PEPPER` 使用随机值，导入学生后不要修改，否则学生无法登录
- 主管理员密码使用强密码，首次登录后修改
- 不要把 `.env`、`data/`、`uploads/`、真实学生名单提交到 Git
- 定期备份数据库和凭证目录
- 服务器安全组只开放 80 / 443；Node 端口只绑定 `127.0.0.1`
- 测试账号上线前删除或改密

## 常见问题

**Node 启动报 `node:sqlite` 不存在？**

Node 版本低于 22.13，或使用 22.5–22.12 但未加 `--experimental-sqlite`。升级 Node 或使用 Docker 镜像。

**学生登录全部失败？**

检查 `.env` 中的 `PEPPER` 是否被改过；哈希盐变化后旧密码全部失效。

**上传凭证失败？**

检查 Nginx `client_max_body_size`、`uploads/` 写权限和磁盘空间。

**容器重启后数据没了？**

没有挂载 `data/` 和 `uploads/`。按 `docker-compose.yml` 挂载宿主机目录。

**从云开发迁移数据怎么办？**

云开发里身份证后六位只保存了哈希，无法反推出原文。迁移到 SQLite 需要原始学生名单重新导入，或重新设定登录方式；历史申报和凭证也需要单独导出迁移。
