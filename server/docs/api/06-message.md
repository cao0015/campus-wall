# 消息模块 API

## 概述

消息模块包含系统通知和互动通知。

---

## 通知消息 API

**Base URL**: `/api/messages`

> 所有通知消息接口都需要登录

### 1. 获取消息列表

🔐 **需要登录**

```http
GET /api/messages
```

#### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| type | string | 否 | 消息类型；`interactive` 表示全部互动通知 |
| isRead | boolean | 否 | 已读状态筛选 |
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 20，最多 100 |
| startDate | string | 否 | 起始时间，ISO 8601 |
| endDate | string | 否 | 截止时间，ISO 8601 |

#### 消息类型

| 类型 | 说明 |
|------|------|
| like | 点赞通知 |
| comment | 评论通知 |
| reply | 回复通知 |
| favorite | 收藏通知 |
| mention | @提醒通知 |
| system | 系统通知 |

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "data": {
    "list": [
      {
        "id": "message-uuid",
        "type": "like",
        "content": "张三点赞了你的帖子",
        "is_read": false,
        "sender": {
          "id": "user-uuid",
          "nickname": "张三",
          "avatar": "/uploads/avatars/xxx.png"
        },
        "target": {
          "type": "post",
          "id": "post-uuid",
          "title": "帖子标题"
        },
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

### 2. 获取未读消息数量

🔐 **需要登录**

```http
GET /api/messages/unread-count
```

传入可选的 `type` 参数时，`data` 只返回 `{ "count": 数量 }`。

#### 响应示例

```json
{
  "success": true,
  "code": 0,
  "data": {
    "count": 8,
    "byType": {
      "like": 3,
      "comment": 2,
      "reply": 1,
      "favorite": 1,
      "mention": 0,
      "system": 1
    }
  }
}
```

---

### 3. 获取消息详情

🔐 **需要登录**

```http
GET /api/messages/:id
```

#### 路径参数

| 参数 | 类型 | 说明 |
|------|------|------|
| id | string | 消息 ID |

#### 错误码

| 错误码 | 说明 |
|--------|------|
| 700 | 消息不存在 |

---

### 4. 标记消息为已读

🔐 **需要登录**

```http
PUT /api/messages/:id/read
```

#### 路径参数

| 参数 | 类型 | 说明 |
|------|------|------|
| id | string | 消息 ID |

---

### 5. 批量标记消息为已读

🔐 **需要登录**

```http
PUT /api/messages/read/multiple
```

#### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ids | array | 条件必填 | 消息 ID 数组 |
| type | string | 条件必填 | 消息类型 (标记该类型所有消息) |

> `ids` 和 `type` 至少提供一个

#### 请求示例

```json
{
  "type": "like"
}
```

或

```json
{
  "ids": ["msg-uuid-1", "msg-uuid-2"]
}
```

---

### 6. 标记所有消息为已读

🔐 **需要登录**

```http
PUT /api/messages/read/all
```

---

### 7. 删除消息

🔐 **需要登录**

```http
DELETE /api/messages/:id
```

---

### 8. 批量删除消息

🔐 **需要登录**

```http
DELETE /api/messages/multiple
```

#### 请求参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| ids | array | 是 | 消息 ID 数组 |
