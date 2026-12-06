# 话题模块 API

## 概述

话题模块提供话题的创建、查询、管理等功能。

**Base URL**: `/api/topics`

---

## API 列表

### 1. 获取话题列表

🌐 **公开接口**

```http
GET /api/topics
```

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| keyword | string | 否 | 搜索关键词 |
| is_hot | boolean | 否 | 是否只显示热门 |

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "data": {
    "list": [
      {
        "id": "topic-uuid",
        "name": "校园生活",
        "description": "分享你的校园日常",
        "cover_image": "/uploads/topics/xxx.png",
        "post_count": 500,
        "view_count": 10000,
        "is_hot": true,
        "created_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 50
    }
  }
}
```

---

### 2. 获取热门话题

🌐 **公开接口**

```http
GET /api/topics/hot
```

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| limit | number | 否 | 数量 (默认 10) |

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "data": [
    {
      "id": "topic-uuid",
      "name": "期末考试",
      "post_count": 1000,
      "is_hot": true
    }
  ]
}
```

### 2.1. 获取热门话题帖子

**可选认证**

```http
GET /api/topics/hot/posts?page=1&pageSize=10
```

发现页使用此接口。它沿用 `GET /api/topics/hot?limit=6` 的热门话题范围，仅返回关联到这些话题的已发布帖子。同一帖子关联多个热门话题时只返回一次。帖子按发布时间倒序排列，同一时间的帖子按 ID 倒序排列。

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 10 |

响应使用 `data.list` 与 `data.pagination`。列表字段与 [帖子列表](03-post.md) 一致，包含作者、分类、图片、话题和评论预览。提供登录令牌时会返回当前用户的点赞和收藏状态。没有符合条件的帖子时返回空列表，`data.pagination.total` 为 0。

---

### 3. 获取热度趋势话题

🌐 **公开接口**

```http
GET /api/topics/trending
```

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| limit | number | 否 | 数量 |

---

### 4. 搜索话题

🌐 **公开接口**

```http
GET /api/topics/search
```

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| keyword | string | 是 | 搜索关键词 |
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |

---

### 5. 获取话题详情

🌐 **公开接口**

```http
GET /api/topics/:id
```

#### 路径参数

| 参数 | 类型 | 说明 |
|------|------|------|
| id | string | 话题 ID |

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "data": {
    "id": "topic-uuid",
    "name": "校园生活",
    "description": "分享你的校园日常",
    "cover_image": "/uploads/topics/xxx.png",
    "post_count": 500,
    "view_count": 10001,
    "is_hot": true,
    "creator": {
      "id": "user-uuid",
      "nickname": "管理员"
    },
    "created_at": "2024-01-01T00:00:00.000Z"
  }
}
```

#### 错误码

| 错误码 | 说明 |
|--------|------|
| 605 | 话题不存在 |

---

### 6. 获取话题下的帖子

🔓 **可选认证**

```http
GET /api/topics/:id/posts
```

#### 路径参数

| 参数 | 类型 | 说明 |
|------|------|------|
| id | string | 话题 ID |

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |
| order | string | 否 | 排序 (latest/hot) |

---

### 7. 获取话题统计

🌐 **公开接口**

```http
GET /api/topics/:id/statistics
```

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "data": {
    "postCount": 500,
    "viewCount": 10000,
    "todayPostCount": 10,
    "weekPostCount": 50
  }
}
```

---

### 8. 记录话题浏览

🌐 **公开接口**

```http
POST /api/topics/:id/view
```

#### 说明

每次访问话题详情页时调用，用于统计浏览量。

---

### 9. 用户创建话题

🔐 **需要登录**

```http
POST /api/topics/create
```

#### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 话题名称 (2-20字符) |
| description | string | 否 | 话题描述 (最多100字符) |
| cover_image | string | 否 | 封面图片 URL |

#### 请求示例

```json
{
  "name": "美食分享",
  "description": "分享校园周边美食"
}
```

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "msg": "创建成功",
  "data": {
    "id": "topic-uuid",
    "name": "美食分享",
    "description": "分享校园周边美食"
  }
}
```

#### 错误码

| 错误码 | 说明 |
|--------|------|
| 100 | 参数错误 |
| 606 | 话题已存在 |

---

## 管理员接口

### 10. 创建话题 (管理员)

👑 **需要管理员权限**

```http
POST /api/topics
```

#### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 话题名称 (1-50字符) |
| is_hot | boolean | 否 | 是否热门 |

---

### 11. 更新话题

👑 **需要管理员权限**

```http
PUT /api/topics/:id
```

#### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 否 | 话题名称 |
| is_hot | boolean | 否 | 是否热门 |

---

### 12. 删除话题

👑 **需要管理员权限**

```http
DELETE /api/topics/:id
```

#### 错误码

| 错误码 | 说明 |
|--------|------|
| 605 | 话题不存在 |
| 607 | 话题下有帖子，无法删除 |

---

### 13. 设置热门状态

👑 **需要管理员权限**

```http
PUT /api/topics/:id/hot
```

#### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| isHot | boolean | 是 | 是否热门 |
