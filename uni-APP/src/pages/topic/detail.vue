<template>
  <view class="topic-detail-page">
    <!-- 话题封面背景 -->
    <view class="topic-cover-bg" v-if="topicCoverUrl">
      <image
        :src="topicCoverUrl"
        mode="aspectFill"
        class="cover-bg-image"
      />
      <view class="cover-overlay"></view>
    </view>

    <!-- 顶部Mini Header：滚动后显示（方案C） -->
    <view class="mini-header" :class="{ show: showMiniHeader }">
      <view class="mini-left" @tap="goBack">返回</view>
      <view class="mini-title"># {{ topicInfo.name || '话题' }}</view>
      <view class="mini-right" @tap="goToPublish">参与讨论</view>
    </view>

    <!-- 话题头部信息 -->
    <view class="topic-header" :class="{ 'has-cover': topicCoverUrl }">
      <view class="header-content">
        <!-- 话题封面和基本信息 -->
        <view class="topic-main">
          <view class="topic-cover" v-if="topicCoverUrl">
            <image
              :src="topicCoverUrl"
              mode="aspectFill"
              class="cover-image"
            />
          </view>
          <view class="topic-icon" v-else>
            <text class="topic-hash">#</text>
          </view>

          <view class="topic-info">
            <view class="topic-title-row">
              <text class="topic-name">{{ topicInfo.name || '话题详情' }}</text>
              <view class="topic-badges">
                <text class="topic-hot" v-if="topicInfo.is_hot">🔥 热门</text>
                <text class="topic-type" v-if="topicInfo.type && topicInfo.type !== 'general'">{{ getTopicTypeText(topicInfo.type) }}</text>
              </view>
            </view>
            <text class="topic-desc" v-if="topicInfo.description">{{ topicInfo.description }}</text>
          </view>
        </view>

        <!-- 话题统计信息 -->
        <view class="topic-stats">
          <view class="stat-item">
            <text class="stat-number">{{ formatNumber(topicInfo.post_count || 0) }}</text>
            <text class="stat-label">内容</text>
          </view>
          <view class="stat-item">
            <text class="stat-number">{{ formatNumber(topicInfo.view_count || 0) }}</text>
            <text class="stat-label">浏览</text>
          </view>
          <view class="stat-item">
            <text class="stat-number">{{ formatNumber(topicInfo.hot_score || 0) }}</text>
            <text class="stat-label">热度</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 内容筛选栏 -->
    <view class="filter-section" :class="{ 'with-mini': showMiniHeader }">
      <scroll-view
        class="filter-scroll"
        scroll-x
        scroll-with-animation
        :scroll-into-view="'sort-' + sortBy"
      >
        <view class="filter-list">
          <view
            v-for="sort in sortOptions"
            :key="sort.key"
            :id="'sort-' + sort.key"
            class="filter-item"
            :class="{ active: sortBy === sort.key }"
            @tap="changeSortBy(sort.key)"
          >
            {{ sort.name }}
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 帖子列表 -->
    <view class="posts-section">
      <!-- 使用PostList组件 -->
      <post-list
        :list="posts"
        :loading="loading"
        :refreshing="refreshing"
        :finished="!hasMore"
        :show-empty-action="true"
        @like="handleLike"
        @comment="handleComment"
        @favorite="handleFavorite"
        @share="handleShare"
        @edit="handleEdit"
        @delete="handleDelete"
        @commentLike="handleCommentLike"
        @userClick="handleUserClick"
        @emptyAction="goToPublish"
      ></post-list>
    </view>

    <!-- 底部悬浮发布按钮：顶部显示，滚动隐藏 -->
    <view class="bottom-publish" :class="{ hidden: !showPublishBtn }">  
      <view class="publish-btn" @tap="goToPublish">
        <text class="publish-text">参与话题讨论</text>
      </view>
    </view>
  </view>
</template>

<script>
import { topicApi } from '@/api'
import PostList from '@/components/post/PostList.vue'
import { UrlUtils } from '@/utils'

export default {
  components: {
    PostList
  },
  data() {
    return {
      topicId: '',
      topicInfo: {},
      posts: [],
      loading: false,
      refreshing: false,
      sortBy: 'latest',
      currentPage: 1,
      pageSize: 10,
      hasMore: true,
      sortOptions: [
        { key: 'latest', name: '最新' },
        { key: 'hot', name: '最热' }
      ],

      // 底部悬浮发布按钮显示控制：仅在顶部显示，滚动后隐藏
      showPublishBtn: true,

      // 顶部 mini header：滚动后显示，回到顶部隐藏
      showMiniHeader: false
    }
  },

  computed: {
    // 话题封面图片URL
    topicCoverUrl() {
      if (!this.topicInfo) return ''

      // 优先使用已审核通过的封面图片
      if (this.topicInfo.cover_image && this.topicInfo.image_status === 'approved') {
        return this.getFullImageUrl(this.topicInfo.cover_image)
      }

      return ''
    }
  },

  onLoad(options) {
    if (options.id) {
      // 确保ID是字符串或数字，不是对象
      let id = options.id;
      if (typeof id === 'object') {
        // 如果是对象，尝试获取其id属性
        id = id.id || id.toString();
      }
      this.topicId = String(id); // 强制转换为字符串
      this.loadTopicInfo()
      this.loadPosts()
      this.recordTopicView()
    } else {
      uni.showToast({
        title: '参数错误',
        icon: 'none'
      })
    }
  },
  
  onReachBottom() {
    if (this.hasMore && !this.loading) {
      this.loadMore()
    }
  },
  
  onPullDownRefresh() {
    this.refreshData()
  },

  onPageScroll(e) {
    const top = e && typeof e.scrollTop === 'number' ? e.scrollTop : 0

    // 底部悬浮发布按钮：只在顶部显示
    const shouldShowPublish = top <= 10
    if (shouldShowPublish !== this.showPublishBtn) {
      this.showPublishBtn = shouldShowPublish
    }

    // 顶部 mini header：使用滞回阈值避免轻微滚动导致闪烁
    // 向下滚动超过 SHOW_AT 显示；回到 HIDE_AT 以下隐藏
    const SHOW_AT = 160
    const HIDE_AT = 80

    if (!this.showMiniHeader && top > SHOW_AT) {
      this.showMiniHeader = true
    } else if (this.showMiniHeader && top < HIDE_AT) {
      this.showMiniHeader = false
    }
  },
  
  methods: {
    // PostList组件事件处理
    handleLike(post) {
      // 检查登录状态
      const token = uni.getStorageSync('token');
      if (!token) {
        uni.showToast({ title: '请先登录', icon: 'none' });
        uni.navigateTo({ url: '/pages/auth/login/index' });
        return;
      }

      // 乐观更新UI
      const originalState = post.isLiked;
      const originalCount = post.likeCount || post.like_count || 0;
      const newState = !post.isLiked;
      
      post.isLiked = newState;
      // 更新实际存在的字段
      if (post.like_count !== undefined) {
        post.like_count += newState ? 1 : -1;
      }
      if (post.likeCount !== undefined) {
        post.likeCount += newState ? 1 : -1;
      }

      // 调用API
      const apiPromise = newState
        ? this.$api.like.like('post', post.id)
        : this.$api.like.unlike('post', post.id);

      apiPromise
        .then(res => {
          uni.showToast({ 
            title: newState ? '点赞成功' : '取消点赞', 
            icon: 'success' 
          });
        })
        .catch(err => {
          console.error('点赞操作失败:', err);
          // 恢复原始状态
          post.isLiked = originalState;
          // 恢复实际存在的字段
          if (post.like_count !== undefined) {
            post.like_count = originalCount;
          }
          if (post.likeCount !== undefined) {
            post.likeCount = originalCount;
          }
          uni.showToast({ 
            title: '操作失败，请稍后重试', 
            icon: 'none' 
          });
        });
    },

    handleComment(post) {
      // 跳转到帖子详情页面
      uni.navigateTo({
        url: `/pages/post/detail?id=${post.id}`
      })
    },

    handleFavorite(post) {
      // 检查登录状态
      const token = uni.getStorageSync('token');
      if (!token) {
        uni.showToast({ title: '请先登录', icon: 'none' });
        uni.navigateTo({ url: '/pages/auth/login/index' });
        return;
      }

      // 乐观更新UI
      const originalState = post.isFavorited;
      const originalCount = post.favoriteCount || post.favorite_count || 0;
      const newState = !post.isFavorited;
      
      post.isFavorited = newState;
      // 更新实际存在的字段
      if (post.favorite_count !== undefined) {
        post.favorite_count += newState ? 1 : -1;
      }
      if (post.favoriteCount !== undefined) {
        post.favoriteCount += newState ? 1 : -1;
      }

      // 调用API
      const apiPromise = newState
        ? this.$api.favorite.favorite(post.id)
        : this.$api.favorite.unfavorite(post.id);

      apiPromise
        .then(res => {
          uni.showToast({ 
            title: newState ? '收藏成功' : '取消收藏', 
            icon: 'success' 
          });
        })
        .catch(err => {
          console.error('收藏操作失败:', err);
          // 恢复原始状态
          post.isFavorited = originalState;
          // 恢复实际存在的字段
          if (post.favorite_count !== undefined) {
            post.favorite_count = originalCount;
          }
          if (post.favoriteCount !== undefined) {
            post.favoriteCount = originalCount;
          }
          
          // 处理特定错误
          if (err.code === 100 && err.data && err.data.details) {
            const detail = err.data.details[0];
            if (detail && detail.field === 'favorites_user_id_post_id') {
              uni.showToast({ 
                title: '请刷新后重试', 
                icon: 'none' 
              });
              return;
            }
          }
          
          uni.showToast({ 
            title: '操作失败，请稍后重试', 
            icon: 'none' 
          });
        });
    },

    handleShare(post) {
      // 处理分享

    },

    handleEdit(post) {
      // 编辑帖子

    },

    handleDelete(post) {
      // 删除帖子

    },

    handleCommentLike(comment) {
      // 检查登录状态
      const token = uni.getStorageSync('token');
      if (!token) {
        uni.showToast({ title: '请先登录', icon: 'none' });
        uni.navigateTo({ url: '/pages/auth/login/index' });
        return;
      }

      // 乐观更新UI
      const originalState = comment.is_liked;
      const originalCount = comment.like_count || 0;
      const newState = !comment.is_liked;
      
      comment.is_liked = newState;
      comment.like_count += newState ? 1 : -1;

      // 调用API
      const apiPromise = newState
        ? this.$api.like.like('comment', comment.id)
        : this.$api.like.unlike('comment', comment.id);

      apiPromise
        .then(res => {
          uni.showToast({ 
            title: newState ? '点赞成功' : '取消点赞', 
            icon: 'success' 
          });
        })
        .catch(err => {
          console.error('评论点赞操作失败:', err);
          // 恢复原始状态
          comment.is_liked = originalState;
          comment.like_count = originalCount;
          uni.showToast({ 
            title: '操作失败，请稍后重试', 
            icon: 'none' 
          });
        });
    },

    handleUserClick(user) {
      // 跳转到用户页面
      uni.navigateTo({
        url: `/pages/user/user-profile?id=${user.id}`
      })
    },

    // 跳转到发布页面
    goToPublish() {
      uni.navigateTo({
        url: `/pages/publish/publish?topicId=${this.topicId}&topicName=${this.topicInfo.name}`
      })
    },
    // 加载话题信息
    async loadTopicInfo() {
      try {
        const result = await topicApi.getDetail(this.topicId)
        if (result.code === 0 && result.data) {
          this.topicInfo = result.data
          
          // 设置页面标题
          uni.setNavigationBarTitle({
            title: `# ${this.topicInfo.name}`
          })
        }
      } catch (error) {
        console.error('获取话题详情失败:', error)
        uni.showToast({
          title: '获取话题详情失败',
          icon: 'none'
        })
      }
    },
    
    // 加载帖子列表
    async loadPosts(isRefresh = false) {
      if (this.loading) return

      this.loading = true

      try {
        if (isRefresh) {
          this.currentPage = 1
          this.hasMore = true
        }

        const params = {
          page: this.currentPage,
          pageSize: this.pageSize,
          orderBy: this.sortBy === 'latest' ? 'created_at' : 'like_count',
          orderDirection: 'DESC'
        }

        const result = await topicApi.getPosts(this.topicId, params)

        if (result.code === 0 && result.data) {
          const rawPosts = result.data.list || []


          // 格式化帖子数据，确保与首页数据格式一致
          const newPosts = rawPosts.map(post => ({
            // 确保关键字段存在
            id: post.id,
            title: post.title || '',
            content: post.content || '',
            createTime: post.created_at || post.createdAt || post.create_time,
            created_at: post.created_at || post.createdAt || post.create_time,
            // 确保作者信息结构正确
            author: {
              id: post.author?.id || post.user_id,
              username: post.author?.username || post.username,
              nickname: post.author?.nickname || post.author?.username || post.nickname || post.username || '未知用户',
              avatar: post.author?.avatar || post.avatar,
            },
            // 位置信息
            location: post.location_name || post.locationName || '',
            // 计数信息
            likeCount: post.like_count || post.likeCount || 0,
            like_count: post.like_count || post.likeCount || 0,
            commentCount: post.comment_count || post.commentCount || 0,
            comment_count: post.comment_count || post.commentCount || 0,
            favoriteCount: post.favorite_count || post.favoriteCount || 0,
            // 交互状态
            isLiked: post.is_liked || post.isLiked || false,
            is_liked: post.is_liked || post.isLiked || false,
            isFavorited: post.is_favorited || post.isFavorited || false,
            is_favorited: post.is_favorited || post.isFavorited || false,
            // 热门评论
            hot_comments: post.hot_comments || [],
            // 图片
            images: post.images || [],
            // 话题
            topics: post.topics || post.topicList || []
          }))

          if (isRefresh || this.currentPage === 1) {
            this.posts = newPosts
          } else {
            this.posts = [...this.posts, ...newPosts]
          }

          this.hasMore = newPosts.length >= this.pageSize
        }
        
      } catch (error) {
        console.error('加载帖子失败:', error)
        uni.showToast({
          title: '加载失败，请重试',
          icon: 'none'
        })
      } finally {
        this.loading = false
        if (isRefresh) {
          uni.stopPullDownRefresh()
        }
      }
    },

    // 记录话题浏览量
    async recordTopicView() {
      try {
        await topicApi.recordView(this.topicId)
      } catch (error) {
        console.error('记录浏览量失败:', error)
      }
    },

    // 刷新数据
    refreshData() {
      this.loadTopicInfo()
      this.loadPosts(true)
    },
    
    // 加载更多
    loadMore() {
      if (this.hasMore && !this.loading) {
        this.currentPage++
        this.loadPosts()
      }
    },
    
    // 切换排序方式
    changeSortBy(sortBy) {
      if (this.sortBy === sortBy) return
      
      this.sortBy = sortBy
      this.currentPage = 1
      this.loadPosts(true)
    },
    
    // 获取话题渐变色
    getTopicGradient() {
      const colors = [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
        'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
        'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
        'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)'
      ]

      const hash = this.topicInfo.name ? this.topicInfo.name.charCodeAt(0) : 0
      return colors[hash % colors.length]
    },

    // 格式化数字
    formatNumber(num) {
      if (num < 1000) return num.toString()
      if (num < 10000) return (num / 1000).toFixed(1) + 'k'
      if (num < 100000) return (num / 10000).toFixed(1) + 'w'
      return (num / 10000).toFixed(0) + 'w'
    },

    // 获取完整图片URL
    getFullImageUrl(imagePath) {
      if (!imagePath) return ''

      // 使用URL工具函数，避免硬编码服务器地址
      return UrlUtils.ensureAbsoluteUrl(imagePath)
    },

    // 获取话题类型文本
    getTopicTypeText(type) {
      const typeMap = {
        'general': '普通',
        'academic': '学术',
        'life': '生活',
        'entertainment': '娱乐',
        'sports': '体育',
        'technology': '科技',
        'news': '新闻',
        'discussion': '讨论'
      }
      return typeMap[type] || type
    },

    // 分享话题
    shareTopic() {
      uni.showActionSheet({
        itemList: ['分享到微信', '分享到朋友圈', '复制链接'],
        success: (res) => {
          switch (res.tapIndex) {
            case 0:
              this.shareToWeChat()
              break
            case 1:
              this.shareToMoments()
              break
            case 2:
              this.copyLink()
              break
          }
        }
      })
    },

    // 分享到微信
    shareToWeChat() {
      uni.showToast({
        title: '分享功能开发中',
        icon: 'none'
      })
    },

    // 分享到朋友圈
    shareToMoments() {
      uni.showToast({
        title: '分享功能开发中',
        icon: 'none'
      })
    },

    // 复制链接
    copyLink() {
      uni.setClipboardData({
        data: `https://campuswall.com/topic/${this.topicId}`,
        success: () => {
          uni.showToast({
            title: '链接已复制',
            icon: 'success'
          })
        }
      })
    },
    
    // 格式化时间
    formatTime(time) {
      return formatTimeAgo(time)
    },
    
    // 预览图片
    previewImage(images, current) {
      uni.previewImage({
        urls: images,
        current: current
      })
    },
    
    // 跳转到帖子详情
    navigateToPost(postId) {
      // 确保postId是字符串或数字，不是对象
      const id = typeof postId === 'object' ? postId.id : postId;

      if (!id) {
        console.error('Invalid post ID:', postId);
        return;
      }

      uni.navigateTo({
        url: `/pages/post/detail?id=${id}`
      })
    },
    
    // 创建帖子（兼容旧方法名）
    createPost() {
      this.goToPublish()
    },
    
    // 返回
    goBack() {
      uni.navigateBack()
    }
  }
}
</script>

<style lang="scss">
@import '@/styles/variables.scss';
@import '@/styles/mixins.scss';

.topic-detail-page {
  min-height: 100vh;
  background-color: $bg-page;
  display: flex;
  flex-direction: column;
  position: relative;
}

// 顶部 Mini Header
.mini-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 88rpx;
  padding: 0 $spacing-md;
  padding-top: env(safe-area-inset-top);
  background-color: rgba($bg-card, 0.95);
  backdrop-filter: blur(20rpx);
  border-bottom: 1rpx solid $border-light;
  z-index: 1000;

  display: flex;
  align-items: center;
  justify-content: space-between;

  transform: translateY(-120%);
  transition: transform 0.35s ease;

  &.show {
    transform: translateY(0);
  }

  .mini-left,
  .mini-right {
    font-size: $font-size-md;
    color: $text-secondary;
    padding: $spacing-sm;
  }

  .mini-title {
    font-size: $font-size-lg;
    font-weight: 600;
    color: $text-primary;
    // 省略号
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 0 $spacing-sm;
    flex: 1;
    text-align: center;
  }

  .mini-right {
    color: $primary-color;
    font-weight: 500;
  }
}

// 话题封面背景
.topic-cover-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 400rpx;
  z-index: 0;
  overflow: hidden;

  .cover-bg-image {
    width: 100%;
    height: 100%;
    filter: blur(20rpx);
    transform: scale(1.1);
  }

  .cover-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(180deg,
      rgba(0, 0, 0, 0.3) 0%,
      rgba(0, 0, 0, 0.1) 50%,
      rgba($bg-page, 0.8) 90%,
      $bg-page 100%
    );
  }
}

// 话题头部
.topic-header {
  background-color: $bg-card;
  padding: $spacing-lg;
  margin: $spacing-md;
  border-radius: $radius-lg;
  box-shadow: $shadow-sm;
  position: relative;
  z-index: 1;

  &.has-cover {
    margin-top: 200rpx;
    background: rgba($bg-card, 0.95);
    backdrop-filter: blur(20rpx);
  }

  .header-content {
    .topic-main {
      display: flex;
      align-items: flex-start;
      margin-bottom: $spacing-lg;

      .topic-cover {
        width: 120rpx;
        height: 120rpx;
        border-radius: $radius-md;
        overflow: hidden;
        margin-right: $spacing-md;
        box-shadow: 0 8rpx 20rpx rgba(0, 0, 0, 0.15);

        .cover-image {
          width: 100%;
          height: 100%;
        }
      }

      .topic-icon {
        width: 120rpx;
        height: 120rpx;
        background: #ffffff;
        border: 2rpx solid #ddd;
        border-radius: $radius-md;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-right: $spacing-md;
        box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.1);

        .topic-hash {
          color: #333333;
          font-size: 48rpx;
          font-weight: bold;
        }
      }

      .topic-info {
        flex: 1;

        .topic-title-row {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: $spacing-xs;

          .topic-name {
            font-size: $font-size-xl;
            font-weight: 600;
            color: $text-primary;
            flex: 1;
            margin-right: $spacing-sm;
          }

          .topic-badges {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: $spacing-xs;

            .topic-hot {
              font-size: $font-size-xs;
              color: $accent-yellow;
              font-weight: 500;
              background: rgba($accent-yellow, 0.1);
              padding: 4rpx 8rpx;
              border-radius: $radius-xs;
            }

            .topic-type {
              font-size: $font-size-xs;
              color: $primary-color;
              background: rgba($primary-color, 0.1);
              padding: 4rpx 8rpx;
              border-radius: $radius-xs;
            }
          }
        }

        .topic-desc {
          font-size: $font-size-md;
          color: $text-secondary;
          line-height: 1.6;
          margin-bottom: $spacing-xs;
          display: block;
        }
      }
    }

    .topic-stats {
      display: flex;
      justify-content: space-around;
      padding: $spacing-md 0;
      border-top: 1rpx solid $border-light;

      .stat-item {
        text-align: center;

        .stat-number {
          font-size: $font-size-lg;
          font-weight: 600;
          color: $text-primary;
          display: block;
          margin-bottom: $spacing-xs;
        }

        .stat-label {
          font-size: $font-size-sm;
          color: $text-tertiary;
        }
      }
    }
  }
}

// 筛选栏
.filter-section {
  background-color: $bg-card;
  padding: $spacing-sm 0;
  margin: 0 $spacing-md $spacing-md;
  border-radius: $radius-lg;
  box-shadow: $shadow-sm;
  position: sticky;
  top: 0;
  z-index: 10;

  &.with-mini {
    top: 88rpx;
  }
}

.filter-scroll {
  width: 100%;
  display: flex;
  justify-content: center;
}

.filter-list {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: $spacing-md;
  padding: 0 $spacing-md;
}

.filter-item {
  display: inline-block;
  font-size: $font-size-md;
  color: $text-tertiary;
  padding: $spacing-xs $spacing-md;
  border-radius: $radius-xl;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;

  &.active {
    color: #333333;
    background: #ffffff;
    border: 2rpx solid #ddd;
    font-weight: bold;
    box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);
    transform: translateY(-2rpx);
  }
}

// 帖子列表区域
.posts-section {
  flex: 1;
  padding: 0 $spacing-md;
  position: relative;
  z-index: 1;
  // 底部留白，避免内容被悬浮按钮遮挡
  padding-bottom: 160rpx;
}

// 底部发布按钮
.bottom-publish {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;

  // 视觉上悬浮，不占据文档流
  padding: $spacing-md;
  padding-bottom: calc(#{$spacing-md} + env(safe-area-inset-bottom));
  background: transparent;

  // 滑入/滑出动画（从底部慢慢滑入消失）
  transform: translateY(0);
  opacity: 1;
  transition: transform 0.35s ease, opacity 0.35s ease;

  &.hidden {
    transform: translateY(120%);
    opacity: 0;
    pointer-events: none;
  }

  .publish-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #ffffff;
    border: 2rpx solid #ddd;
    border-radius: $radius-xl;
    padding: $spacing-md;
    box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.1);

    .publish-text {
      font-size: $font-size-md;
      color: #333333;
      font-weight: 500;
    }
  }
}
</style>
