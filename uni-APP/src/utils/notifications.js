export const NOTIFICATION_CATEGORIES = [
  { type: 'like', name: '点赞通知', icon: '/static/images/message/like.svg' },
  { type: 'comment', name: '评论通知', icon: '/static/images/message/comment.svg' },
  { type: 'reply', name: '回复通知', icon: '/static/images/message/reply.svg' },
  { type: 'favorite', name: '收藏通知', icon: '/static/images/message/favorite.svg' },
  { type: 'mention', name: '提及通知', icon: '/static/images/message/mention.svg' },
  { type: 'system', name: '系统通知', icon: '/static/images/message/system.svg' }
];

export function isNotificationType(type) {
  return NOTIFICATION_CATEGORIES.some(category => category.type === type);
}

export function notificationPreview(message) {
  const text = [message.title, message.content].find(value => typeof value === 'string' && value.trim()) || '';
  return text.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
}
