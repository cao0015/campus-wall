<template>
  <view class="discover-page" :aria-busy="loading">
    <view class="section-heading">
      <app-icon name="fire" size="md" color="#c23d39" aria-hidden="true" />
      <text class="section-title">热门话题</text>
    </view>

    <view v-if="topics.length" class="topic-list">
      <navigator
        v-for="topic in topics"
        :key="topic.id"
        class="topic-item"
        hover-class="topic-item--pressed"
        :url="'/pages/topic/detail?id=' + topic.id"
      >
        <view class="topic-content">
          <text class="topic-name">#{{ topic.name }}</text>
          <view class="topic-stats">
            <text>{{ formatNumber(topic.post_count) }} 篇帖子</text>
            <text>{{ formatNumber(topic.view_count) }} 次浏览</text>
          </view>
        </view>
        <app-icon name="chevron-right" size="sm" color="#637085" aria-hidden="true" />
      </navigator>
    </view>

    <view v-else class="page-state" aria-live="polite">
      <text v-if="loading">正在加载热门话题…</text>
      <template v-else-if="loadError">
        <text>热门话题加载失败</text>
        <button class="retry-button" @tap="loadTopics">重试</button>
      </template>
      <text v-else>暂无热门话题</text>
    </view>

    <view v-if="topics.length && loadError" class="page-state" aria-live="polite">
      <text>刷新失败，当前显示上次加载的话题</text>
      <button class="retry-button" @tap="loadTopics">重试</button>
    </view>
  </view>
</template>

<script>
import { topicApi } from '@/api';
import AppIcon from '@/components/common/AppIcon.vue';

export default {
  components: { AppIcon },

  data() {
    return {
      topics: [],
      loading: true,
      loadError: false
    };
  },

  onLoad() {
    this.loadTopics();
  },

  async onPullDownRefresh() {
    try {
      await this.loadTopics();
    } finally {
      uni.stopPullDownRefresh();
    }
  },

  methods: {
    async loadTopics() {
      if (this.topicRequest) return this.topicRequest;

      this.loading = true;
      this.loadError = false;
      this.topicRequest = topicApi.getHot(6)
        .then(response => {
          if (response.code !== 0 || !Array.isArray(response.data)) {
            throw new Error('热门话题接口返回异常');
          }
          this.topics = response.data;
        })
        .catch(error => {
          console.error('加载热门话题失败:', error);
          this.loadError = true;
        })
        .finally(() => {
          this.loading = false;
          this.topicRequest = null;
        });
      return this.topicRequest;
    },

    formatNumber(value) {
      const count = Number(value) || 0;
      return count >= 10000 ? `${(count / 10000).toFixed(1)}万` : String(count);
    }
  }
};
</script>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.discover-page {
  box-sizing: border-box;
  max-width: 640px;
  margin: 0 auto;
  padding: 24rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
}

.section-heading {
  display: flex;
  align-items: center;
  gap: 12rpx;
  min-height: 88rpx;
}

.section-title {
  font-size: 36rpx;
  font-weight: 700;
  color: $text-primary;
}

.topic-list {
  border-radius: 16rpx;
  background: #fff;
  overflow: hidden;
}

.topic-item {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 20rpx;
  min-height: 112rpx;
  padding: 20rpx 24rpx;
  border-bottom: 1rpx solid #e8edf4;
}

.topic-item:last-child {
  border-bottom: 0;
}

.topic-item--pressed {
  background: #edf4ff;
}

.topic-content {
  flex: 1;
  min-width: 0;
}

.topic-name {
  color: $text-primary;
  font-size: 32rpx;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.topic-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx 24rpx;
  margin-top: 8rpx;
  color: #56647a;
  font-size: 26rpx;
}

.page-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  padding: 48rpx 20rpx;
  color: #56647a;
  text-align: center;
  font-size: 28rpx;
}

.retry-button {
  min-height: 88rpx;
  padding: 8rpx 40rpx;
  color: #1e58ad;
  background: #edf4ff;
  font-size: 28rpx;
}

.retry-button::after {
  border: 0;
}
</style>
