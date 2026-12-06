import { defineStore } from 'pinia';
import { messageApi } from '@/api';
import { isNotificationType } from '@/utils/notifications';
import wsClient from '@/utils/websocket';

export const useMessageStore = defineStore('message', {
  state: () => ({
    unreadCount: 0,
    unreadByType: null,
    socketToken: null,
    socketHandlers: null,
    summaryRevision: 0
  }),

  actions: {
    async fetchUnreadCount() {
      const token = uni.getStorageSync('token');
      if (!token) return;
      const revision = ++this.summaryRevision;

      try {
        const result = await messageApi.getUnreadCount();
        if (revision === this.summaryRevision && token === uni.getStorageSync('token') &&
            (result.success || result.code === 0)) {
          this.applyUnreadSummary(result.data);
        }
      } catch (error) {
        console.error('获取未读数量失败:', error);
      }
    },

    applyUnreadSummary(summary = {}) {
      this.unreadCount = Math.max(0, Number(summary.count) || 0);
      if (summary.byType && typeof summary.byType === 'object') {
        this.unreadByType = Object.fromEntries(
          Object.entries(summary.byType)
            .filter(([type]) => isNotificationType(type))
            .map(([type, count]) => [type, Math.max(0, Number(count) || 0)])
        );
      }
      this.updateTabBarBadge();
    },

    updateTabBarBadge() {
      setTimeout(() => {
        const options = { index: 3, fail: () => {} };
        if (this.unreadCount > 0) {
          uni.setTabBarBadge({
            ...options,
            text: this.unreadCount > 99 ? '99+' : String(this.unreadCount)
          });
        } else {
          uni.removeTabBarBadge(options);
        }
      }, 0);
    },

    async initWebSocket() {
      const token = uni.getStorageSync('token');
      if (!token || this.socketToken === token) return;

      this.disconnectWebSocket();
      this.socketToken = token;
      this.socketHandlers = {
        unread_count: summary => {
          if (token !== uni.getStorageSync('token')) return;
          this.summaryRevision++;
          this.applyUnreadSummary(summary);
        },
        new_message: ({ message } = {}) => {
          if (token !== uni.getStorageSync('token') || !isNotificationType(message?.type)) return;
          uni.$emit('messageReceived', { message });
        }
      };

      for (const [event, handler] of Object.entries(this.socketHandlers)) {
        wsClient.on(event, handler);
      }

      try {
        await wsClient.connect(token);
      } catch (error) {
        if (this.socketToken === token) console.error('通知连接失败:', error);
      }
    },

    disconnectWebSocket() {
      if (this.socketHandlers) {
        for (const [event, handler] of Object.entries(this.socketHandlers)) {
          wsClient.off(event, handler);
        }
        this.socketHandlers = null;
        this.socketToken = null;
        wsClient.disconnect();
      }
    },

    reset() {
      this.summaryRevision++;
      this.unreadCount = 0;
      this.unreadByType = null;
      this.disconnectWebSocket();
      this.updateTabBarBadge();
    }
  }
});
