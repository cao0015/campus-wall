<p align="center">
  <h1 align="center">🏫 Campus Wall</h1>
  <p align="center">
    <strong>All-in-One Campus Social Platform</strong><br>
    Posts · Topics · Events · Notifications
  </p>
  <p align="center">
    English | <a href="./README.md">中文</a>
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/uni--app-3.0-2B9939" alt="uni-app">
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white" alt="MySQL">
  <img src="https://img.shields.io/badge/Redis-6.0-DC382D?logo=redis&logoColor=white" alt="Redis">
  <img src="https://img.shields.io/badge/License-MIT-blue" alt="License">
</p>

---

## 📖 Overview

**Campus Wall** is a full-featured campus social platform designed to provide a convenient space for students and faculty to communicate and interact.

The platform supports **multi-platform deployment**:
- 📱 **Mobile App** - Built with uni-app, supports H5, WeChat Mini Program, and 12+ platforms
- 💻 **Admin Dashboard** - Modern management interface with Vue 3 + Element Plus
- ⚙️ **Backend API** - RESTful API built with Node.js + Express

### Why Campus Wall?

| Feature | Description |
|---------|-------------|
| 🚀 **Ready to Deploy** | Complete frontend and backend code, configure and deploy |
| 📱 **Multi-platform** | One codebase compiles to WeChat/Alipay/H5/App and more |
| 🔐 **Secure** | JWT auth, rate limiting, XSS protection, SQL injection prevention |
| 📊 **Data Visualization** | ECharts-powered analytics dashboard |
| 🔄 **Real-time** | Real-time notifications over WebSocket |
| 🎨 **Modern UI** | Beautiful design with responsive layouts |

---

## ✨ Features

### User Features

<table>
<tr>
<td width="50%">

**📝 Content Publishing**
- Image posts (multi-image support)
- Topic hashtags (#topic#)
- Category submissions
- Anonymous posting
- Post editing/deletion

</td>
<td width="50%">

**💬 Social Interaction**
- Comments with nested replies
- Likes (posts/comments)
- Favorites management

</td>
</tr>
<tr>
<td>

**📨 Messaging**
- System notifications
- Interaction notifications (likes, comments, replies, and favorites)
- Read status tracking

</td>
<td>

**🎉 Events System**
- Event publishing and registration
- Custom registration forms
- Capacity limits
- Registration status management
- My events list

</td>
</tr>
<tr>
<td>

**👤 Profile Center**
- Profile editing
- Avatar upload
- Privacy settings
- Audit history
- My posts/favorites

</td>
<td>

**🔍 Discovery & Search**
- Global search (posts/users/topics)
- Search history
- Discover page: post cards from hot topics
- Recommended posts
- Homepage carousel

</td>
</tr>
</table>

### Admin Features

<table>
<tr>
<td width="50%">

**👥 User Management**
- User list and search
- User audit (registration review)
- Ban/unban users
- Rejection logs
- User statistics

</td>
<td width="50%">

**📋 Content Management**
- Post review/deletion
- Comment management
- Topic CRUD
- Topic merging
- Topic statistics

</td>
</tr>
<tr>
<td>

**🏷️ Categories & Tags**
- Category management
- User tag management
- Banner management

</td>
<td>

**⚙️ System Settings**
- Recommendation algorithm config
- System parameters
- Operation logs
- Data dashboard

</td>
</tr>
</table>

### Special Features

- **🎭 Emoji System** - Custom emoji packs, favorites, usage history
- **📊 Hot Comment Algorithm** - Smart sorting based on interaction data
- **🔔 Real-time Push** - Instant WebSocket message delivery

---

## 🛠️ Tech Stack

### Backend (server/)

| Category | Technology |
|----------|------------|
| **Runtime** | Node.js 22 |
| **Framework** | Express 4.18 |
| **ORM** | Sequelize 6.35 |
| **Database** | MySQL 8.0 |
| **Cache** | Redis 6.0 (ioredis) |
| **Auth** | JWT (jsonwebtoken) + bcryptjs |
| **Real-time** | Socket.IO 4.8 / WebSocket |
| **File Handling** | Multer + Sharp (image compression) |
| **Validation** | Joi 17 |
| **Security** | Helmet + express-rate-limit + CORS |
| **Logging** | Winston 3 |
| **Scheduling** | node-schedule |
| **Export** | ExcelJS |

### Admin Dashboard (admin/)

| Category | Technology |
|----------|------------|
| **Framework** | Vue 3.5 (Composition API) |
| **Build Tool** | Vite 6 |
| **UI Components** | Element Plus 2.9 |
| **State Management** | Pinia 3 |
| **Router** | Vue Router 4.5 |
| **Charts** | ECharts 5 |
| **HTTP Client** | Axios |
| **Export** | XLSX |
| **Styling** | SCSS (sass-embedded) |

### Mobile App (uni-APP/)

| Category | Technology |
|----------|------------|
| **Framework** | uni-app 3.0 + Vue 3.4 |
| **State Management** | Pinia 2 + Persisted State |
| **i18n** | vue-i18n 9 |
| **Styling** | SCSS |
| **Platforms** | H5, WeChat/Alipay/Baidu/Douyin/QQ/Kuaishou/Lark/JD Mini Programs, HarmonyOS, QuickApp, XiaoHongShu |

---

## 📁 Project Structure

```
Campus-Wall/
├── server/                     # Backend API Service
│   ├── src/
│   │   ├── controllers/        # Controller Layer
│   │   │   └── admin/          # Admin Controllers
│   │   ├── services/           # Service Layer - Business Logic
│   │   │   └── admin/          # Admin Services
│   │   ├── repositories/       # Data Access Layer
│   │   ├── models/             # Sequelize Models
│   │   ├── routes/             # Route Definitions (24 modules)
│   │   │   └── admin/          # Admin Routes
│   │   ├── middlewares/        # Middleware (Auth/Validation/Error)
│   │   ├── utils/              # Utility Functions
│   │   └── constants/          # Constants
│   ├── config/                 # Configuration Files
│   ├── scripts/                # Utility Scripts
│   ├── uploads/                # Upload Directory
│   └── docs/
│       ├── api/                # API Documentation
│       └── guides/             # Usage Guides
│
├── admin/                      # Vue 3 Admin Dashboard
│   └── src/
│       ├── views/              # Page Components
│       ├── components/         # Shared Components
│       ├── api/                # API Wrappers
│       ├── stores/             # Pinia Stores
│       └── router/             # Route Config
│
├── uni-APP/                    # uni-app Mobile App
│   └── src/
│       ├── pages/              # Pages
│       ├── components/         # Shared Components
│       ├── api/                # API Wrappers
│       ├── stores/             # Pinia Stores
│       └── utils/              # Utilities
│
├── docs/                       # Project Documentation
│   ├── features/               # Feature Design Docs (12)
│   └── guides/                 # Usage Guides (4)
│
├── AGENTS.md                   # AI Coding Guidelines
├── README.md                   # Project README (Chinese)
├── README.en.md                # Project README (English)
├── CONTRIBUTING.md             # Contribution Guidelines
└── LICENSE                     # Open Source License
```

---

## 🚀 Quick Start

### Prerequisites

| Dependency | Version | Description |
|------------|---------|-------------|
| Node.js | 22 | Recommended for builds and tests |
| MySQL | >= 8.0 | Database |
| Redis | >= 6.0 | Cache and sessions |
| npm | Included with Node.js | Package manager |

### 1. Clone the Repository

```bash
git clone https://github.com/syj925/-.git campus-wall
cd campus-wall
```

### 2. Start the Backend

Create a new empty database in MySQL (for example, `campus_wall`) and start Redis. From the repository root:

```bash
cd server
npm ci
cp .env.example .env
```

In `server/.env`, set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, the Redis connection settings, and a randomly generated `JWT_SECRET`. For a new installation, also set `INIT_ADMIN_EMAIL`, `INIT_ADMIN_PASSWORD` (12–30 characters), and optionally `INIT_ADMIN_USERNAME` (defaults to `admin`). There is no default password.

```bash
npm run init-db     # Fresh empty database only: create tables and the first admin
npm run dev         # Defaults to http://localhost:3000
```

Remove `INIT_ADMIN_PASSWORD` from the environment file after initialization. For an existing installation, keep the existing accounts and data, and back up the database before upgrading.

### 3. Start the Admin Dashboard

In a separate terminal, from the repository root:

```bash
cd admin
npm ci
npm run dev
```

Open [http://localhost:8888](http://localhost:8888) and sign in with the administrator credentials you configured. Vite development and preview proxy `/api`, `/uploads`, and `/ws` to `http://127.0.0.1:3000` by default. Set `ADMIN_PROXY_TARGET` in `admin/.env.local` if the backend is elsewhere.

### 4. Start the Mobile App

In a separate terminal, from the repository root:

```bash
cd uni-APP
npm ci --legacy-peer-deps
npm run dev:h5         # The terminal prints the URL
npm run dev:mp-weixin  # Open dist/dev/mp-weixin in WeChat DevTools
```

Run the development command for the target you need. In `uni-APP/.env.local`, set `VITE_SERVER_URL` to the backend origin without `/api` (for example, `http://localhost:3000` for local H5). A server address saved in the app takes precedence. A physical device needs a reachable backend; for a WeChat release, register the allowed HTTPS domain in the mini program console.

---

## 📚 API Documentation

Backend API documentation is located in `server/docs/api/`:

### User API

| Module | Document | Description |
|--------|----------|-------------|
| Overview | [00-overview.md](./server/docs/api/00-overview.md) | Auth, response format, error codes |
| Auth | [01-auth.md](./server/docs/api/01-auth.md) | Login, register, verification |
| User | [02-user.md](./server/docs/api/02-user.md) | User info, profile |
| Post | [03-post.md](./server/docs/api/03-post.md) | Create, list, detail |
| Comment | [04-comment.md](./server/docs/api/04-comment.md) | Comments, replies |
| Interaction | [05-interaction.md](./server/docs/api/05-interaction.md) | Likes and favorites |
| Message | [06-message.md](./server/docs/api/06-message.md) | System and interaction notifications |
| Topic | [07-topic.md](./server/docs/api/07-topic.md) | Topics list, detail |
| Category | [08-category.md](./server/docs/api/08-category.md) | Content categories |
| Search | [09-search.md](./server/docs/api/09-search.md) | Global search |
| Upload | [10-upload.md](./server/docs/api/10-upload.md) | File upload |
| Event | [11-event.md](./server/docs/api/11-event.md) | Events, registration |
| Banner | [13-banner.md](./server/docs/api/13-banner.md) | Homepage carousel |
| Tag | [14-tag.md](./server/docs/api/14-tag.md) | User tags |
| Emoji | [15-emoji.md](./server/docs/api/15-emoji.md) | Emoji packs |
| Settings | [16-settings.md](./server/docs/api/16-settings.md) | User settings |

### Admin API

| Module | Document | Description |
|--------|----------|-------------|
| Auth | [20-admin-auth.md](./server/docs/api/20-admin-auth.md) | Admin login |
| User Management | [21-admin-user.md](./server/docs/api/21-admin-user.md) | User audit, management |
| Content Management | [22-admin-content.md](./server/docs/api/22-admin-content.md) | Posts, comments, topics |
| System Management | [23-admin-system.md](./server/docs/api/23-admin-system.md) | Settings, dashboard |

---

## 🚢 Production Deployment

Configure MySQL, Redis, and the backend environment as described in Quick Start. Initialize a new empty database once. Set `NODE_ENV=production`, run `npm ci --omit=dev` and `npm start` from `server`, and keep the service running with a process supervisor.

Run `npm ci` and `npm run build` from `admin`, then serve `admin/dist` over HTTPS. Production uses the same origin by default. Set the Nginx site root to the built directory, and add:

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

For a separate backend domain, set `VITE_SERVER_URL` to its HTTPS origin without `/api` before building the admin dashboard and allow the dashboard origin on the backend. Set `VITE_SERVER_URL` separately for the mobile production build; use `npm run build:mp-weixin` for WeChat.

---

## 🧪 Development

### Common Commands

#### Backend (server/)

```bash
npm start              # Production mode
npm run dev            # Development mode (nodemon)
npm test               # Run Jest tests
npm run lint           # ESLint check
npm run init-db        # Initialize a fresh database
npm run backup-db      # Backup database
npm run clear-cache    # Clear Redis cache
```

#### Admin Dashboard (admin/)

```bash
npm run dev            # Dev server
npm run build          # Production build
npm run preview        # Preview build
```

#### Mobile App (uni-APP/)

```bash
npm run dev:h5         # H5 development
npm run build:h5       # H5 build
npm run dev:mp-weixin  # WeChat Mini Program dev
npm run build:mp-weixin # WeChat Mini Program build
```

### Code Standards

- **Backend**: CommonJS modules, layered architecture (Controller → Service → Repository → Model)
- **Frontend**: Vue 3 Composition API + `<script setup>` + SCSS
- **Naming**: Files kebab-case, components PascalCase, variables camelCase
- **Comments**: JSDoc style, explain "why" not "what"

See [AGENTS.md](./AGENTS.md) for complete coding guidelines.

---

## 🗄️ Data Models

Main application data models:

| Module | Models | Description |
|--------|--------|-------------|
| **User** | User, UserTag, UserRejectionLog | Users and profile information |
| **Content** | Post, PostImage, Comment, Like, Favorite | Posts and interactions |
| **Category** | Category, Topic, Tag | Content classification |
| **Message** | Message, MessageRead | System and interaction notifications |
| **Event** | Event, EventRegistration | Event registration |
| **Emoji** | Emoji, EmojiPack, EmojiVersion, EmojiFavorite, EmojiUsageHistory, UserEmojiPack, UserCustomEmoji | Emoji system |
| **Other** | Banner, Setting, SearchHistory | System config |

---

## 🤝 Contributing

We welcome all contributions! See [CONTRIBUTING.md](./CONTRIBUTING.md) for details.

### Quick Start

1. Fork this repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Create a Pull Request

### Commit Convention

```
<type>(<scope>): <subject>

type: feat | fix | docs | style | refactor | test | chore
scope: server | admin | uni-app | docs
```

---

## 📄 License

This project is licensed under the [MIT License](./LICENSE).

---

## 🙏 Acknowledgments

- [Express](https://expressjs.com/) - Backend framework
- [Vue.js](https://vuejs.org/) - Frontend framework
- [Element Plus](https://element-plus.org/) - UI component library
- [uni-app](https://uniapp.dcloud.io/) - Cross-platform framework
- [Sequelize](https://sequelize.org/) - ORM framework

---

<p align="center">
  If this project helps you, please give it a ⭐ Star!
</p>
