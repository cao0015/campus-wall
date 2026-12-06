# 交互模块 API

## 概述

交互模块包含点赞和收藏等社交互动功能。

---

## 点赞 API

**Base URL**: `/api/likes`

### 1. 点赞

🔐 **需要登录**

```http
POST /api/likes
```

#### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| target_id | string | 是 | 目标 ID (UUID) |
| target_type | string | 是 | 目标类型 (post/comment) |

#### 请求示例

```json
{
  "target_id": "550e8400-e29b-41d4-a716-446655440000",
  "target_type": "post"
}
```

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "msg": "点赞成功",
  "data": {
    "like_count": 101
  }
}
```

#### 错误码

| 错误码 | 说明 |
|--------|------|
| 100 | 参数错误 |
| 300 | 帖子不存在 (target_type=post) |
| 400 | 评论不存在 (target_type=comment) |
| 600 | 已点赞 |
| 608 | 不支持的目标类型 |

---

### 2. 取消点赞

🔐 **需要登录**

```http
DELETE /api/likes/:target_type/:target_id
```

#### 路径参数

| 参数 | 类型 | 说明 |
|------|------|------|
| target_type | string | 目标类型 (post/comment) |
| target_id | string | 目标 ID |

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "msg": "取消点赞成功",
  "data": {
    "like_count": 100
  }
}
```

#### 错误码

| 错误码 | 说明 |
|--------|------|
| 601 | 未点赞 |

---

### 3. 获取我的点赞列表

🔐 **需要登录**

```http
GET /api/likes/user/me
```

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| target_type | string | 否 | 目标类型筛选 |
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |

---

### 4. 获取目标的点赞列表

🌐 **公开接口**

```http
GET /api/likes/:target_type/:target_id
```

#### 路径参数

| 参数 | 类型 | 说明 |
|------|------|------|
| target_type | string | 目标类型 |
| target_id | string | 目标 ID |

---

### 5. 检查是否已点赞

🔓 **可选认证**

```http
GET /api/likes/check/:target_type/:target_id
```

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "data": {
    "isLiked": true
  }
}
```

---

## 收藏 API

**Base URL**: `/api/favorites`

### 1. 收藏帖子

🔐 **需要登录**

```http
POST /api/favorites
```

#### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| post_id | string | 是 | 帖子 ID (UUID) |

#### 请求示例

```json
{
  "post_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "msg": "收藏成功",
  "data": {
    "favorite_count": 31
  }
}
```

#### 错误码

| 错误码 | 说明 |
|--------|------|
| 100 | 参数错误 |
| 300 | 帖子不存在 |
| 602 | 已收藏 |

---

### 2. 取消收藏

🔐 **需要登录**

```http
DELETE /api/favorites/:post_id
```

#### 路径参数

| 参数 | 类型 | 说明 |
|------|------|------|
| post_id | string | 帖子 ID |

#### 错误码

| 错误码 | 说明 |
|--------|------|
| 603 | 未收藏 |

---

### 3. 获取我的收藏列表

🔐 **需要登录**

```http
GET /api/favorites/user/me
```

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | number | 否 | 页码 |
| limit | number | 否 | 每页数量 |

---

### 4. 获取帖子收藏用户列表

🌐 **公开接口**

```http
GET /api/favorites/post/:post_id
```

---

### 5. 检查是否已收藏

🌐 **公开接口**

```http
GET /api/favorites/check/:post_id
```

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "data": {
    "isFavorited": false
  }
}
```
