<p align="center">
  <h1 align="center">🏫 校园墙 Campus Wall</h1>
  <p align="center">
    <strong>一站式校园社交平台</strong><br>
    帖子发布 · 话题讨论 · 活动报名 · 消息通知
  </p>
  <p align="center">
    <a href="./README.en.md">English</a> | 中文
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/uni--app-3.0-2B9939?logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTEyIDJMMiA3bDEwIDUgMTAtNS0xMC01eiIvPjwvc3ZnPg==" alt="uni-app">
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white" alt="MySQL">
  <img src="https://img.shields.io/badge/Redis-6.0-DC382D?logo=redis&logoColor=white" alt="Redis">
  <img src="https://img.shields.io/badge/License-MIT-blue" alt="License">
</p>

---

## 📖 项目简介

**校园墙**是一个功能完善的校园社交平台，旨在为高校师生提供一个便捷的信息交流和社交互动空间。

平台支持**多端适配**：
- 📱 **移动端** - 基于 uni-app，支持 H5、微信小程序等 12+ 平台
- 💻 **管理后台** - 基于 Vue 3 + Element Plus 的现代化管理界面
- ⚙️ **后端服务** - 基于 Node.js + Express 的 RESTful API

### 为什么选择校园墙？

| 特性 | 说明 |
|------|------|
| 🚀 **开箱即用** | 完整的前后端代码，配置即可部署 |
| 📱 **多端适配** | 一套代码编译到微信/支付宝/H5/App 等多平台 |
| 🔐 **安全可靠** | JWT 认证、速率限制、XSS 防护、SQL 注入防护 |
| 📊 **数据可视化** | ECharts 驱动的数据仪表盘 |
| 🔄 **实时通信** | WebSocket 推送的消息通知 |
| 🎨 **界面美观** | 现代化 UI 设计，支持响应式布局 |

---

## ✨ 功能特性

### 用户端功能

<table>
<tr>
<td width="50%">

**📝 内容发布**
- 图文帖子发布（支持多图）
- 话题标签 (#话题#)
- 分类投稿
- 匿名发布
- 帖子编辑/删除

</td>
<td width="50%">

**💬 社交互动**
- 评论与嵌套回复
- 点赞（帖子/评论）
- 收藏管理

</td>
</tr>
<tr>
<td>

**📨 消息通知**
- 系统通知
- 互动通知（点赞、评论、回复和收藏）
- 消息已读状态

</td>
<td>

**🎉 活动系统**
- 活动发布与报名
- 自定义报名表单
- 报名人数限制
- 报名状态管理
- 我的活动列表

</td>
</tr>
<tr>
<td>

**👤 个人中心**
- 个人资料编辑
- 头像上传
- 隐私设置
- 审核历史
- 我的帖子/收藏

</td>
<td>

**🔍 发现与搜索**
- 全局搜索（帖子/用户/话题）
- 搜索历史
- 发现页直接展示热门话题下的帖子卡片
- 推荐帖子
- 首页轮播图

</td>
</tr>
</table>

### 管理端功能

<table>
<tr>
<td width="50%">

**👥 用户管理**
- 用户列表与搜索
- 用户审核（注册审核）
- 封禁/解封用户
- 驳回记录查看
- 用户数据统计

</td>
<td width="50%">

**📋 内容管理**
- 帖子审核/删除
- 评论管理
- 话题 CRUD（增删改查）
- 话题合并
- 话题统计

</td>
</tr>
<tr>
<td>

**🏷️ 分类与标签**
- 分类管理
- 用户标签管理
- 轮播图管理

</td>
<td>

**⚙️ 系统设置**
- 推荐算法配置
- 系统参数设置
- 操作日志
- 数据仪表盘

</td>
</tr>
</table>

### 特色功能

- **🎭 表情系统** - 支持自定义表情包、表情收藏、使用历史
- **📊 热门评论算法** - 基于互动数据的智能排序
- **🔔 实时推送** - WebSocket 消息即时送达

---

## 🛠️ 技术栈

### 后端服务 (server/)

| 分类 | 技术 |
|------|------|
| **运行时** | Node.js 22 |
| **框架** | Express 4.18 |
| **ORM** | Sequelize 6.35 |
| **数据库** | MySQL 8.0 |
| **缓存** | Redis 6.0 (ioredis) |
| **认证** | JWT (jsonwebtoken) + bcryptjs |
| **实时通信** | Socket.IO 4.8 / WebSocket |
| **文件处理** | Multer + Sharp (图片压缩) |
| **验证** | Joi 17 |
| **安全** | Helmet + express-rate-limit + CORS |
| **日志** | Winston 3 |
| **定时任务** | node-schedule |
| **导出** | ExcelJS |

### 管理后台 (admin/)

| 分类 | 技术 |
|------|------|
| **框架** | Vue 3.5 (Composition API) |
| **构建** | Vite 6 |
| **UI 组件** | Element Plus 2.9 |
| **状态管理** | Pinia 3 |
| **路由** | Vue Router 4.5 |
| **图表** | ECharts 5 |
| **HTTP** | Axios |
| **导出** | XLSX |
| **样式** | SCSS (sass-embedded) |

### 移动端 (uni-APP/)

| 分类 | 技术 |
|------|------|
| **框架** | uni-app 3.0 + Vue 3.4 |
| **状态管理** | Pinia 2 + 持久化插件 |
| **国际化** | vue-i18n 9 |
| **样式** | SCSS |
| **支持平台** | H5, 微信/支付宝/百度/抖音/QQ/快手/飞书/京东小程序, 鸿蒙, 快应用, 小红书 |

---

## 📁 项目结构

```
校园墙/
├── server/                     # 后端 API 服务
│   ├── src/
│   │   ├── controllers/        # 控制器层 - 请求处理
│   │   │   └── admin/          # 管理端控制器
│   │   ├── services/           # 服务层 - 业务逻辑
│   │   │   └── admin/          # 管理端服务
│   │   ├── repositories/       # 数据访问层
│   │   ├── models/             # Sequelize 模型 (28个)
│   │   ├── routes/             # 路由定义 (24个模块)
│   │   │   └── admin/          # 管理端路由
│   │   ├── middlewares/        # 中间件 (认证/验证/错误处理)
│   │   ├── utils/              # 工具函数
│   │   └── constants/          # 常量定义
│   ├── config/                 # 配置文件
│   ├── scripts/                # 脚本工具
│   ├── uploads/                # 上传文件目录
│   └── docs/
│       ├── api/                # API 文档 (21个)
│       └── guides/             # 使用指南
│
├── admin/                      # Vue 3 管理后台
│   ├── src/
│   │   ├── views/              # 页面组件 (29个)
│   │   │   ├── user/           # 用户管理
│   │   │   ├── content/        # 内容管理
│   │   │   ├── topic/          # 话题管理
│   │   │   ├── event/          # 活动管理
│   │   │   ├── tag/            # 标签管理
│   │   │   ├── emoji/          # 表情管理
│   │   │   └── message/        # 消息管理
│   │   ├── components/         # 公共组件
│   │   ├── api/                # API 接口封装
│   │   ├── stores/             # Pinia 状态
│   │   ├── router/             # 路由配置
│   │   └── assets/             # 静态资源
│   └── public/                 # 公共资源
│
├── uni-APP/                    # uni-app 移动端
│   ├── src/
│   │   ├── pages/              # 页面 (36个)
│   │   │   ├── index/          # 首页
│   │   │   ├── discover/       # 发现
│   │   │   ├── publish/        # 发布
│   │   │   ├── message/        # 消息
│   │   │   ├── profile/        # 个人中心
│   │   │   ├── post/           # 帖子详情
│   │   │   ├── topic/          # 话题
│   │   │   ├── event/          # 活动
│   │   │   ├── search/         # 搜索
│   │   │   ├── auth/           # 登录注册
│   │   │   ├── settings/       # 设置
│   │   │   └── user/           # 用户主页
│   │   ├── components/         # 公共组件
│   │   ├── api/                # API 接口
│   │   ├── stores/             # Pinia 状态
│   │   ├── utils/              # 工具函数
│   │   └── static/             # 静态资源
│   └── docs/                   # 前端文档
│
├── docs/                       # 项目文档
│   ├── features/               # 功能设计文档 (12个)
│   └── guides/                 # 使用指南 (4个)
│
├── AGENTS.md                   # AI 编码指南
├── README.md                   # 项目说明 (中文)
├── README.en.md                # 项目说明 (英文)
├── CONTRIBUTING.md             # 贡献指南
└── LICENSE                     # 开源许可证
```

---

## 🚀 快速开始

### 环境要求

| 依赖 | 版本要求 | 说明 |
|------|----------|------|
| Node.js | 22 | 建议用此版本构建和运行测试 |
| MySQL | >= 8.0 | 数据库 |
| Redis | >= 6.0 | 缓存与会话 |
| npm | 随 Node.js 安装 | 包管理器 |

### 1. 克隆项目

```bash
git clone https://github.com/syj925/-.git 校园墙
cd 校园墙
```

### 2. 启动后端服务

在 MySQL 中先创建一个空的数据库（例如 `campus_wall`），并启动 Redis。在项目根目录执行：

```bash
cd server
npm ci
cp .env.example .env
```

在 `server/.env` 中填写实际的 `DB_HOST`、`DB_PORT`、`DB_NAME`、`DB_USERNAME`、`DB_PASSWORD`、Redis 连接配置和随机生成的 `JWT_SECRET`。首次部署还要设置 `INIT_ADMIN_EMAIL`、`INIT_ADMIN_PASSWORD`（12–30 个字符）及可选的 `INIT_ADMIN_USERNAME`（默认 `admin`）。没有预设密码。

```bash
npm run init-db     # 仅在新建的空库运行，创建表和第一个管理员
npm run dev         # 默认 http://localhost:3000
```

初始化成功后可从环境配置移除 `INIT_ADMIN_PASSWORD`。已有数据库应沿用现有账号和数据，升级前先备份。

### 3. 启动管理后台

在另一个终端，从项目根目录执行：

```bash
cd admin
npm ci
npm run dev
```

打开 [http://localhost:8888](http://localhost:8888)，使用初始化时设置的管理员账号和密码登录。Vite 开发和预览默认把 `/api`、`/uploads` 和 `/ws` 代理到 `http://127.0.0.1:3000`；后端使用其他地址时，在 `admin/.env.local` 中设置 `ADMIN_PROXY_TARGET`。

### 4. 启动移动端

在另一个终端，从项目根目录执行：

```bash
cd uni-APP
npm ci --legacy-peer-deps
npm run dev:h5         # 终端会显示访问地址
npm run dev:mp-weixin  # 在微信开发者工具中导入 dist/dev/mp-weixin
```

分别运行需要的开发命令。在 `uni-APP/.env.local` 中设置 `VITE_SERVER_URL` 为可访问的后端根地址（不含 `/api`），例如 H5 本地开发可填 `http://localhost:3000`。客户端已经保存的服务器地址优先使用。真机应使用可访问的服务器地址，正式发布前还需在微信小程序后台配置合法 HTTPS 域名。

---

## 📚 API 文档

后端 API 文档位于 `server/docs/api/` 目录：

### 用户端 API

| 模块 | 文档 | 说明 |
|------|------|------|
| 总览 | [00-overview.md](./server/docs/api/00-overview.md) | 认证方式、响应格式、错误码 |
| 认证 | [01-auth.md](./server/docs/api/01-auth.md) | 登录、注册、验证码 |
| 用户 | [02-user.md](./server/docs/api/02-user.md) | 用户信息、个人主页 |
| 帖子 | [03-post.md](./server/docs/api/03-post.md) | 帖子发布、列表、详情 |
| 评论 | [04-comment.md](./server/docs/api/04-comment.md) | 评论、回复 |
| 交互 | [05-interaction.md](./server/docs/api/05-interaction.md) | 点赞、收藏 |
| 消息 | [06-message.md](./server/docs/api/06-message.md) | 系统与互动通知 |
| 话题 | [07-topic.md](./server/docs/api/07-topic.md) | 话题列表、详情 |
| 分类 | [08-category.md](./server/docs/api/08-category.md) | 内容分类 |
| 搜索 | [09-search.md](./server/docs/api/09-search.md) | 全局搜索 |
| 上传 | [10-upload.md](./server/docs/api/10-upload.md) | 文件上传 |
| 活动 | [11-event.md](./server/docs/api/11-event.md) | 活动、报名 |
| 轮播图 | [13-banner.md](./server/docs/api/13-banner.md) | 首页轮播 |
| 标签 | [14-tag.md](./server/docs/api/14-tag.md) | 用户标签 |
| 表情 | [15-emoji.md](./server/docs/api/15-emoji.md) | 表情包 |
| 设置 | [16-settings.md](./server/docs/api/16-settings.md) | 用户设置 |

### 管理端 API

| 模块 | 文档 | 说明 |
|------|------|------|
| 认证 | [20-admin-auth.md](./server/docs/api/20-admin-auth.md) | 管理员登录 |
| 用户管理 | [21-admin-user.md](./server/docs/api/21-admin-user.md) | 用户审核、管理 |
| 内容管理 | [22-admin-content.md](./server/docs/api/22-admin-content.md) | 帖子、评论、话题 |
| 系统管理 | [23-admin-system.md](./server/docs/api/23-admin-system.md) | 设置、仪表盘 |

---

## 🚢 生产部署

先按快速开始配置 MySQL、Redis 和后端环境；空库只需初始化一次。将 `NODE_ENV` 改为 `production`，在 `server` 目录运行 `npm ci --omit=dev`、`npm start`，并用进程管理器保持服务运行。

在 `admin` 目录运行 `npm ci` 和 `npm run build`，用 HTTPS 站点托管 `admin/dist`。生产默认使用同源地址；在 Nginx 的站点配置中设置静态根目录，并添加：

```nginx
location / {
    try_files $uri $uri/ /index.html;
}

location /api/ {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location /uploads/ {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
}

location /ws {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
}
```

如需独立的后端域名，在构建后台之前设置 `VITE_SERVER_URL` 为 HTTPS 后端根地址（不含 `/api`），并在服务器配置允许的后台来源。移动端生产构建同样设置自己的 `VITE_SERVER_URL`，微信小程序使用 `npm run build:mp-weixin`。

---

## 🧪 开发指南

### 常用命令

#### 后端 (server/)

```bash
npm start              # 生产模式启动
npm run dev            # 开发模式 (nodemon 热重载)
npm test               # 运行 Jest 测试
npm run lint           # ESLint 代码检查
npm run init-db        # 初始化新建空库
npm run backup-db      # 备份数据库
npm run clear-cache    # 清除 Redis 缓存
```

#### 管理后台 (admin/)

```bash
npm run dev            # 开发服务器
npm run build          # 生产构建
npm run preview        # 预览构建结果
```

#### 移动端 (uni-APP/)

```bash
npm run dev:h5         # H5 开发
npm run build:h5       # H5 构建
npm run dev:mp-weixin  # 微信小程序开发
npm run build:mp-weixin # 微信小程序构建
```

### 代码规范

- **后端**: CommonJS 模块，分层架构 (Controller → Service → Repository → Model)
- **前端**: Vue 3 Composition API + `<script setup>` + SCSS
- **命名**: 文件 kebab-case，组件 PascalCase，变量 camelCase
- **注释**: JSDoc 风格，解释"为什么"而非"是什么"

详见 [AGENTS.md](./AGENTS.md) 中的完整编码规范。

---

## 🗄️ 数据模型

主要业务数据模型：

| 模块 | 模型 | 说明 |
|------|------|------|
| **用户** | User, UserTag, UserRejectionLog | 用户与资料 |
| **内容** | Post, PostImage, Comment, Like, Favorite | 帖子与互动 |
| **分类** | Category, Topic, Tag | 内容分类 |
| **消息** | Message, MessageRead | 系统与互动通知 |
| **活动** | Event, EventRegistration | 活动报名 |
| **表情** | Emoji, EmojiPack, EmojiVersion, EmojiFavorite, EmojiUsageHistory, UserEmojiPack, UserCustomEmoji | 表情系统 |
| **其他** | Banner, Setting, SearchHistory | 系统配置 |

---

## 🤝 贡献指南

我们欢迎任何形式的贡献！详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

### 快速开始

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'feat: add amazing feature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

### 提交规范

```
<type>(<scope>): <subject>

type: feat | fix | docs | style | refactor | test | chore
scope: server | admin | uni-app | docs
```

---

## 📄 开源许可

本项目采用 [MIT License](./LICENSE) 开源许可证。

---

## 🙏 致谢

- [Express](https://expressjs.com/) - 后端框架
- [Vue.js](https://vuejs.org/) - 前端框架
- [Element Plus](https://element-plus.org/) - UI 组件库
- [uni-app](https://uniapp.dcloud.io/) - 跨平台框架
- [Sequelize](https://sequelize.org/) - ORM 框架

---

<p align="center">
  如果这个项目对你有帮助，请给一个 ⭐ Star 支持一下！
</p>
