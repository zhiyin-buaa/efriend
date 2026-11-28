# RecruitHub · 招募站

一个**前后端分离**的招募信息平台：用户注册登录后可以**发布招募信息**、**报名他人的招募**，并拥有一张可自定义编辑、他人可查看的**身份卡**。

技术栈：Next.js 16（App Router）+ TypeScript + Tailwind CSS 4 + Prisma 6 + PostgreSQL + JWT

---

## 一、功能清单

| 模块 | 能力 |
| --- | --- |
| 账号 | 注册 / 登录 / 登出，BCrypt 加盐哈希，JWT 存于 HttpOnly Cookie（防 XSS 窃取），登录注册接口限流 |
| 招募广场 | 关键词搜索、分类筛选、线上/线下筛选、最新/最热/即将截止排序、分页、响应式卡片 |
| 招募详情 | Markdown 渲染、报名进度、已通过名单、截止倒计时 |
| 发布招募 | 分类 / 标题 / 简介 / 图文说明（支持编辑与预览）/ 标签 / 地点 / 协作方式 / 人数 / 截止日期；发布者可编辑、关闭、删除 |
| 报名 | 一键报名 + 留言，防重复报名、防报自己、截止与名额校验；可撤回；被拒后可重新报名 |
| 审核 | 发布者在详情页「通过 / 拒绝」报名，通过后双方身份卡联系方式互相可见 |
| 身份卡 | 昵称、一句话介绍、自我介绍、城市、时区、技能、标签、可投入时间、联系方式、卡片主题色、公开开关；**右侧实时预览**；独立公开主页 `/u/用户名`，可浏览 TA 正在招募的岗位 |
| 我的中心 | 统计卡片、我发布的招募（报名数/已通过数）、我的报名（按状态筛选） |
| 管理中心 | 仅管理员可见的 `/admin`：站点统计、全站招募下架 / 恢复 / 删除、用户列表与封禁 / 解封 |
| 健壮性 | 统一错误响应、数据库异常降级提示、数据库未配置时页面顶部提示、404 页面 |

**联系方式可见性规则**：本人始终可见；报名方通过某条招募后，该招募发布者可看到 TA 的联系方式；其余情况仅显示「报名通过后可见」。

---

## 二、目录结构（前后端分离）

```
recruit-hub/
├─ src/
│  ├─ app/
│  │  ├─ api/                    ← 后端：REST API（可独立对接任何前端）
│  │  │  ├─ auth/{register,login,logout,me}/route.ts
│  │  │  ├─ postings/route.ts                 GET 列表 / POST 发布
│  │  │  ├─ postings/[id]/route.ts            GET 详情 / PATCH 编辑 / DELETE 删除
│  │  │  ├─ postings/[id]/apply/route.ts      POST 报名 / DELETE 撤回
│  │  │  ├─ applications/[id]/route.ts        PATCH 审核（通过 / 拒绝）
│  │  │  ├─ profile/route.ts                  GET / PUT 我的身份卡
│  │  │  ├─ users/[username]/route.ts         GET 他人身份卡
│  │  │  └─ me/dashboard/route.ts             GET 我的中心数据
│  │  ├─ (pages)/                            ← 前端页面：首页、详情、发布、我的中心、身份卡、登录注册
│  │  └─ globals.css
│  ├─ components/                ← 前端组件（客户端交互）
│  └─ lib/                       ← 后端工具：prisma / auth / session / api 响应封装
├─ prisma/schema.prisma          ← 数据模型
├─ prisma/seed.mjs               ← 示例数据
└─ vercel.json
```

前端只通过 `fetch('/api/...')` 与后端通信，页面与接口之间无隐式耦合；如果希望把后端独立部署到其它平台，只要把前端的请求前缀改为后端域名（并配置 CORS），即可拆成两个仓库。

---

## 三、本地开发（3 步）

### 1. 准备数据库

任选其一：

```bash
# A. 本地 Docker
docker run -d --name recruit-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=recruit_hub -p 5432:5432 postgres:16

# B. 直接使用 Neon / Supabase / Vercel Postgres 的免费数据库（推荐，和线上一致）
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并填写：

```ini
# 本地 Docker 示例
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/recruit_hub?schema=public"

# 必填：JWT 签名密钥（≥32 位随机串）
# 生成：node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
JWT_SECRET="换成你自己的随机密钥"

NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

### 3. 建表、灌数据、启动

```bash
npm install          # 若用 pnpm：pnpm install
npm run db:push      # 创建数据表
npm run db:seed      # 写入示例数据（可选）
npm run dev          # http://localhost:3000
```

演示账号（密码均为 `demo1234`）：`linxia`、`zhouyu`、`chenmo`、`suqi`、`anran`

---

## 四、部署到 Vercel（重点）

本项目已针对 Vercel 的 Serverless 环境做过适配：

- ✅ 所有页面和接口均为无状态，会话用签名 JWT（不依赖本地内存/文件）
- ✅ Prisma Client 用全局单例，避免 Serverless 下连接池爆掉
- ✅ 不写入本地文件系统（Vercel 文件系统只读且不持久），全部数据存 Postgres
- ✅ `vercel.json` 指定构建命令与香港区域，`engines.node >= 20.9`
- ✅ `postinstall: prisma generate` 保证部署时生成客户端

### 步骤

1. **建数据库**：在 Vercel 控制台 → Storage → Create Database → **Postgres**（基于 Neon），或直接用 neon.tech 注册。

2. **推代码到 GitHub/GitLab**，在 Vercel → Add New Project 导入仓库（框架会自动识别为 Next.js，无需改动构建命令）。

3. **在 Settings → Environment Variables 配置**：

   | 变量 | 说明 |
   | --- | --- |
   | `DATABASE_URL` | 数据库连接串。**推荐带连接池的参数**：Neon 使用 `-pooler` 主机名并加 `?sslmode=require&pgbouncer=true&connect_timeout=15` |
   | `JWT_SECRET` | 随机 48 字节 base64url 字符串 |
   | `NEXT_PUBLIC_SITE_URL` | 部署后的站点地址，如 `https://your-app.vercel.app` |
   | `ADMIN_USERNAMES` | 管理员用户名，逗号分隔，如 `wangjinhao`（详见下方「管理员」章节） |
   | `ADMIN_EMAILS` | 可选，管理员邮箱，逗号分隔 |
   | `SEED_ON_BUILD` | 可选，`true` 时首次构建自动写入演示数据（库里已有用户则跳过） |
   | `ADMIN_USERNAME` / `ADMIN_PASSWORD` / `ADMIN_DISPLAY_NAME` | 可选，构建时自动创建/重置管理员账号 |

   > 构建命令已配置为 `prisma db push --skip-generate && node scripts/remote-init.mjs && next build`：
   > **每次部署自动建表 / 同步表结构，并初始化管理员**，因此不装 Node、不动本地也能直接上线。
   > 表里已有数据时 `db push` 只增不减，不会清空数据；若要删除字段需改用 `prisma migrate`。
   > `prisma generate` 由 `postinstall` 自动完成，无需重复。

4. **（可跳过）初始化数据表**：由于构建命令已包含 `db push` 与初始化脚本，**这一步不再必需**。
   若想在本机操作，可参考：

   ```bash
   # 把 .env 的 DATABASE_URL 临时改成线上连接串，然后：
   npx prisma db push
   # 可选：写入演示数据
   npm run db:seed
   ```

   > 也可以在 Vercel 构建命令里加 `prisma db push`，但不建议每次部署都改库结构。生产环境推荐使用 `prisma migrate deploy` + `prisma/migrations`。

5. **Deploy**，等待构建完成即可访问。

### 常见问题

| 现象 | 原因与解决 |
| --- | --- |
| 页面顶部出现「尚未配置 DATABASE_URL」 | 环境变量没加或没重新部署 |
| 接口返回「数据库连接失败」 | `DATABASE_URL` 错误 / 未建表（执行 `prisma db push`）/ 连接数超限（改用带 pooler 的连接串） |
| 登录后刷新掉登录 | 没有配置 `JWT_SECRET`，或每次部署密钥变了（Cookie 会失效，重新登录即可） |
| Prisma 报引擎下载失败 | 确认 `postinstall` 未被删除；必要时在 Vercel 设置 `PRISMA_CLIENT_ENGINE_TYPE=library` |

---

## 五、管理员账号

管理员有两种并存可行的授权方式，满足任一即为管理员（服务端判定，前端隐藏菜单只是体验，不作为权限依据）：

| 方式 | 做法 | 适合场景 |
| --- | --- | --- |
| **① 环境变量（推荐）** | 配置 `ADMIN_USERNAMES`（或 `ADMIN_EMAILS`），用户用原来的账号密码登录即可 | 部署在 Vercel，改人只改配置、不用碰数据库 |
| ② 数据库角色 | `User.role = 'ADMIN'` | 本地开发 / 需要多人管理员时 |

环境变量方式是**实时生效**的：把用户名加进 `ADMIN_USERNAMES` 后，已登录的管理员刷新页面即出现「管理中心」入口；移除后立即失去权限。

### 创建管理员 `wangjinhao`

```bash
# 1) 在本机 .env 中配置好 DATABASE_URL 后执行：
npm run admin:create -- --username wangjinhao --password 654321 --name 管理员

# 2) 环境变量（.env 与 Vercel 环境变量都要加）
ADMIN_USERNAMES="wangjinhao"
```

脚本会把该账号的 `role` 置为 `ADMIN`（同时写库和环境变量两条路都通），若账号已存在则重置密码。之后用 `wangjinhao / 654321` 登录，导航栏出现「🛡️ 管理中心」，访问 `/admin`。

> 只配置 `ADMIN_USERNAMES`、不运行脚本也可以：直接注册 `wangjinhao`、确认密码为 654321 即可。

### 管理员能做什么

| 能力 | 说明 |
| --- | --- |
| 站点统计 | 用户数、封禁数、招募总数、报名总数、待审核、今日新发布 |
| 全站招募管理 | 搜索、按状态筛选；**下架**（关闭报名，可恢复）、**永久删除** |
| 用户管理 | 搜索用户、查看发布/报名数与状态；**封禁**（需填原因）、**解封** |

安全约束：管理员不能封禁自己，也不能封禁任何管理员账号；封禁后该用户无法登录、无法发布与报名，其招募也不再出现在招募广场。

### 管理员相关 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/admin/stats` | 管理台统计 |
| GET | `/api/admin/postings?q=&status=&page=` | 全站招募列表 |
| PATCH | `/api/admin/postings/[id]` | 下架 / 恢复 `{ status: "CLOSED" \| "OPEN" }` |
| DELETE | `/api/admin/postings/[id]` | 强制删除 |
| GET | `/api/admin/users?q=&status=&page=` | 用户列表 |
| PATCH | `/api/admin/users/[id]` | 封禁 / 解封 `{ action: "BAN" \| "UNBAN", reason }` |

以上接口未登录或非管理员一律返回 `403 {"success":false,"message":"仅管理员可访问"}`。

---

## 六、API 一览

统一响应：成功 `{ success: true, data }`；失败 `{ success: false, message }`

| 方法 | 路径 | 说明 | 鉴权 |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | 注册（自动登录） | — |
| POST | `/api/auth/login` | 登录 | — |
| POST | `/api/auth/logout` | 登出（清 Cookie） | — |
| GET | `/api/auth/me` | 当前用户 | 可选 |
| GET | `/api/postings?q=&category=&mode=&sort=&page=&pageSize=` | 招募列表 | — |
| POST | `/api/postings` | 发布招募 | ✅ |
| GET | `/api/postings/[id]` | 招募详情（作者附带全部报名） | 可选 |
| PATCH | `/api/postings/[id]` | 编辑 / 关闭招募 | 作者 |
| DELETE | `/api/postings/[id]` | 删除招募 | 作者 |
| POST | `/api/postings/[id]/apply` | 报名 `{ message, shareProfile }` | ✅ |
| DELETE | `/api/postings/[id]/apply` | 撤回报名 | ✅ |
| PATCH | `/api/applications/[id]` | 审核 `{ status: "ACCEPTED" \| "REJECTED" }` | 发布者 |
| GET | `/api/profile` | 我的身份卡 | ✅ |
| PUT | `/api/profile` | 保存身份卡 | ✅ |
| GET | `/api/users/[username]` | 他人身份卡 | 可选 |
| GET | `/api/me/dashboard` | 我的中心数据 | ✅ |

> 接口同时支持 `Authorization: Bearer <token>`（注册/登录返回的 `data.token`），方便从 H5 或小程序等其它前端调用。

---

## 七、数据模型

- **User**：账号（username 唯一、passwordHash、displayName、email、role=ADMIN/MEMBER、status=ACTIVE/BANNED、bannedReason）
- **Profile**：身份卡（1:1 User，可公开、主题色、技能、标签、联系方式、浏览量）
- **Posting**：招募（作者、分类、正文、标签、地点、协作方式、人数、截止、状态、浏览量）
- **Application**：报名（唯一约束 postId+userId，状态 PENDING/ACCEPTED/REJECTED/WITHDRAWN）

---

## 八、常用命令

```bash
npm run dev        # 本地开发
npm run build      # 生产构建（prisma generate + next build）
npm run start      # 启动生产服务
npm run typecheck  # TypeScript 类型检查
npm run db:push    # 按 schema 同步数据库
npm run db:seed    # 写入示例数据
npm run db:check   # 检查数据库连通性与表
npm run db:studio  # Prisma Studio 可视化查看数据
```
