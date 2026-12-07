<template>
  <view class="discover-page" :aria-busy="loading">
    <post-card
      v-for="post in posts"
      :key="post.id"
      :post="post"
      compact
      :show-more-actions="false"
      native-share
      @like="toggleLike('post', post)"
      @favorite="toggleFavorite(post)"
      @comment="openComments(post)"
      @commentLike="toggleLike('comment', $event)"
      @userClick="openUser"
      @share="sharePost"
    />

    <view v-if="loading && (!posts.length || loadingMore)" class="page-state" aria-live="polite">
      <text>正在加载帖子…</text>
    </view>
    <view v-else-if="failedPage" class="page-state" aria-live="polite">
      <text>{{ failedPage === 1 ? '帖子加载失败' : '更多帖子加载失败' }}</text>
      <button class="retry-button" role="button" @tap="loadPosts(failedPage)">重试</button>
    </view>
    <view v-else-if="!loading && !posts.length" class="page-state" aria-live="polite">
      <text>暂无热门话题帖子</text>
    </view>
  </view>
</template>

<script>
import { favoriteApi, likeApi, topicApi } from '@/api';
import PostCard from '@/components/post/PostCard.vue';
import { useUserStore } from '@/stores';

const PAGE_SIZE = 10;

export default {
  components: { PostCard },
  setup() {
    return { userStore: useUserStore() };
  },
  data() {
    return {
      posts: [],
      page: 0,
      hasMore: false,
      loading: true,
      loadingMore: false,
      failedPage: 0,
      request: null,
      viewerToken: null,
      pendingActions: new Set()
    };
  },
  onLoad() {
    this.viewerToken = this.userStore.token;
    this.loadPosts();
  },
  onShow() {
    if (this.viewerToken !== this.userStore.token) {
      this.viewerToken = this.userStore.token;
      this.posts = [];
      this.refreshPosts();
    }
  },
  async onPullDownRefresh() {
    try {
      await this.refreshPosts();
    } finally {
      uni.stopPullDownRefresh();
    }
  },
  onReachBottom() {
    if (this.hasMore && !this.loading && !this.failedPage) {
      this.loadPosts(this.page + 1);
    }
  },
  onShareAppMessage(event) {
    const postId = event?.from === 'button' && event.target?.dataset?.postId;
    const post = postId && this.posts.find(item => String(item.id) === String(postId));
    return post
      ? { title: post.title || '校园墙帖子', path: `/pages/post/detail?id=${post.id}` }
      : { title: '校园墙', path: '/pages/discover/discover' };
  },
  methods: {
    async refreshPosts() {
      await this.request;
      return this.loadPosts();
    },
    async loadPosts(page = 1) {
      if (this.request) return this.request;

      this.loading = true;
      this.loadingMore = page > 1;
      this.failedPage = 0;
      const viewerToken = this.userStore.token;
      this.request = topicApi.getHotPosts({ page, pageSize: PAGE_SIZE })
        .then(({ code, data }) => {
          if (viewerToken !== this.userStore.token) return;
          if (code !== 0 || !Array.isArray(data?.list) || !Number.isFinite(data?.pagination?.total)) {
            throw new Error('帖子列表响应异常');
          }

          const next = data.list.map(post => this.toCard(post));
          if (page === 1) {
            this.posts = next;
          } else {
            const seen = new Set(this.posts.map(post => post.id));
            this.posts.push(...next.filter(post => !seen.has(post.id)));
          }
          this.page = page;
          this.hasMore = next.length > 0 && page * PAGE_SIZE < data.pagination.total;
        })
        .catch(error => {
          console.error('加载发现页帖子失败:', error);
          this.failedPage = page;
        })
        .finally(() => {
          this.loading = false;
          this.loadingMore = false;
          this.request = null;
        });
      return this.request;
    },
    toCard(post) {
      return {
        ...post,
        createTime: post.created_at ?? post.createdAt,
        location: post.location_name ?? post.locationName,
        tags: (post.topics || []).map(topic => topic.name).filter(Boolean),
        isLiked: Boolean(post.isLiked ?? post.is_liked),
        isFavorited: Boolean(post.isFavorited ?? post.is_favorited)
      };
    },
    openComments(post) {
      uni.navigateTo({ url: `/pages/post/detail?id=${post.id}` });
    },
    openUser(user) {
      uni.navigateTo({ url: `/pages/user/user-profile?id=${user.id}` });
    },
    toggleLike(type, target) {
      const isPost = type === 'post';
      return this.toggleAction(
        `like:${type}:${target.id}`, target,
        isPost ? 'isLiked' : 'is_liked',
        'like_count',
        active => active ? likeApi.like(type, target.id) : likeApi.unlike(type, target.id)
      );
    },
    toggleFavorite(post) {
      return this.toggleAction(
        `favorite:${post.id}`, post, 'isFavorited', 'favorite_count',
        active => active ? favoriteApi.favorite(post.id) : favoriteApi.unfavorite(post.id)
      );
    },
    async toggleAction(key, target, stateKey, countKey, update) {
      if (!this.userStore.token) {
        uni.navigateTo({ url: '/pages/auth/login/index' });
        return;
      }
      if (this.pendingActions.has(key)) return;

      this.pendingActions.add(key);
      const active = !target[stateKey];
      try {
        const result = await update(active);
        if (result.code !== 0) throw result;
        target[stateKey] = active;
        target[countKey] = Math.max(0, Number(target[countKey] || 0) + (active ? 1 : -1));
      } catch (error) {
        uni.showToast({ title: error.msg || '操作失败，请重试', icon: 'none' });
      } finally {
        this.pendingActions.delete(key);
      }
    },
    sharePost(post) {
      // #ifdef H5
      const url = new URL(`/pages/post/detail?id=${post.id}`, window.location.origin);
      uni.setClipboardData({ data: url.href });
      // #endif
    }
  }
};
</script>

<style lang="scss" scoped>
@import '@/styles/variables.scss';

.discover-page {
  box-sizing: border-box;
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  padding: 20rpx 24rpx calc(24rpx + env(safe-area-inset-bottom));
}

.page-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
  padding: 48rpx 20rpx;
  color: $text-secondary;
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
