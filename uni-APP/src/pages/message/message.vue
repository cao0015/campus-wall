<template>
  <view class="message-page">
    <view v-if="!isLoggedIn" class="message-state">
      <text>登录后查看通知</text>
      <button class="state-button" @tap="goToLogin">登录</button>
    </view>

    <template v-else>
      <view v-if="loadError" class="message-state" aria-live="polite">
        <text>通知预览加载失败</text>
        <button class="state-button" @tap="refreshNotifications">重试</button>
      </view>
      <text v-else-if="loading && !hasLoaded" class="loading-text" aria-live="polite">正在加载通知…</text>

      <view class="notification-list">
        <navigator
          v-for="category in categories"
          :key="category.type"
          class="category"
          hover-class="category--pressed"
          :url="'/pages/message/detail?type=' + category.type"
          :aria-label="category.name + (unreadFor(category.type) ? '，' + unreadFor(category.type) + ' 条未读' : '')"
        >
          <view class="category-icon">
            <image :src="category.icon" mode="aspectFit" aria-hidden="true" />
            <text v-if="unreadFor(category.type) > 0" class="unread-count">
              {{ unreadFor(category.type) > 99 ? '99+' : unreadFor(category.type) }}
            </text>
          </view>
          <view class="category-content">
            <text class="category-title">{{ category.name }}</text>
            <text v-if="previews[category.type]" class="category-preview">
              {{ previews[category.type] }}
            </text>
          </view>
          <app-icon name="chevron-right" size="sm" color="#637085" aria-hidden="true" />
        </navigator>
      </view>
    </template>
  </view>
</template>

<script>
import AppIcon from '@/components/common/AppIcon.vue';
import { useMessageStore } from '@/stores';
import { NOTIFICATION_CATEGORIES, isNotificationType, notificationPreview } from '@/utils/notifications';

export default {
  components: { AppIcon },

  data() {
    return {
      categories: NOTIFICATION_CATEGORIES,
      messageStore: useMessageStore(),
      isLoggedIn: false,
      hasLoaded: false,
      loading: false,
      loadError: false,
      latestByType: {},
      fallbackUnreadByType: {}
    };
  },

  computed: {
    previews() {
      return Object.fromEntries(
        Object.entries(this.latestByType).map(([type, message]) => [type, notificationPreview(message)])
      );
    }
  },

  onShow() {
    this.isLoggedIn = !!uni.getStorageSync('token');
    if (this.isLoggedIn) {
      uni.$on('messageReceived', this.handleNewMessage);
      this.refreshNotifications();
    } else {
      this.latestByType = {};
      this.fallbackUnreadByType = {};
      this.hasLoaded = false;
    }
  },

  onHide() {
    uni.$off('messageReceived', this.handleNewMessage);
  },

  onUnload() {
    uni.$off('messageReceived', this.handleNewMessage);
  },

  async onPullDownRefresh() {
    try {
      if (this.isLoggedIn) await this.refreshNotifications();
    } finally {
      uni.stopPullDownRefresh();
    }
  },

  methods: {
    unreadFor(type) {
      return this.messageStore.unreadByType?.[type] ?? this.fallbackUnreadByType[type] ?? 0;
    },

    goToLogin() {
      uni.navigateTo({ url: '/pages/auth/login/index' });
    },

    handleNewMessage({ message } = {}) {
      if (isNotificationType(message?.type)) {
        this.latestByType[message.type] = message;
      }
    },

    async refreshNotifications() {
      if (this.notificationRequest) return this.notificationRequest;

      const token = uni.getStorageSync('token');
      if (!token) return;
      this.loading = true;
      this.loadError = false;
      this.notificationRequest = Promise.all([
        this.$api.message.getList({ page: 1, pageSize: 20 }).then(result => {
          if (token !== uni.getStorageSync('token')) return;
          const list = result.data?.list;
          if (!(result.success || result.code === 0) || !Array.isArray(list)) {
            throw new Error(result.msg || '通知接口返回异常');
          }

          const latest = {};
          const unread = {};
          for (const message of list) {
            if (!isNotificationType(message.type)) continue;
            latest[message.type] ??= message;
            if (!message.is_read) unread[message.type] = (unread[message.type] || 0) + 1;
          }
          this.latestByType = latest;
          this.fallbackUnreadByType = unread;
          this.hasLoaded = true;
        }).catch(error => {
          console.error('加载通知失败:', error);
          if (token === uni.getStorageSync('token')) this.loadError = true;
        }),
        this.messageStore.fetchUnreadCount()
      ]).finally(() => {
        this.notificationRequest = null;
        this.loading = false;
      });
      return this.notificationRequest;
    }
  }
};
</script>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.message-page {
  box-sizing: border-box;
  max-width: 640px;
  margin: 0 auto;
  padding: 24rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
}

.notification-list {
  overflow: hidden;
  background: #fff;
  border-radius: 16rpx;
}

.category {
  display: flex;
  align-items: center;
  gap: 24rpx;
  box-sizing: border-box;
  min-height: 112rpx;
  padding: 20rpx 24rpx;
  border-bottom: 1rpx solid #e8edf4;
}

.category:last-child {
  border-bottom: 0;
}

.category--pressed {
  background: #edf4ff;
}

.category-icon {
  position: relative;
  flex: none;
  width: 64rpx;
  height: 64rpx;
}

.category-icon image {
  width: 100%;
  height: 100%;
}

.unread-count {
  position: absolute;
  top: -4rpx;
  right: -8rpx;
  box-sizing: border-box;
  min-width: 32rpx;
  padding: 0 6rpx;
  border: 2rpx solid #fff;
  border-radius: 16rpx;
  color: #fff;
  background: #c5263d;
  text-align: center;
  font-size: 20rpx;
  line-height: 28rpx;
}

.category-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6rpx;
  min-width: 0;
}

.category-title {
  color: $text-primary;
  font-size: 32rpx;
  font-weight: 600;
}

.category-preview,
.loading-text,
.message-state {
  color: #56647a;
  font-size: 26rpx;
}

.category-preview {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.loading-text {
  display: block;
  padding: 12rpx 24rpx;
}

.message-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  padding: 36rpx 20rpx;
  text-align: center;
}

.state-button {
  min-height: 88rpx;
  padding: 8rpx 40rpx;
  font-size: 28rpx;
  color: #1e58ad;
  background: #edf4ff;
}

.state-button::after {
  border: 0;
}
</style>
