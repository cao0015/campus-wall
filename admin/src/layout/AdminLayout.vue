<template>
  <div class="admin-layout" :class="{ 'is-collapsed': menuCollapsed }">
    <!-- 侧边栏 -->
    <aside id="admin-sidebar" class="sidebar-container" :class="{ 'is-open': mobileNavOpen }">
      <div class="logo-container">
        <img src="@/assets/vue.svg" alt="" class="logo">
        <h2 v-if="!menuCollapsed">校园墙管理系统</h2>
      </div>
      <nav class="sidebar-scroll" aria-label="管理导航">
      <el-menu
        :default-active="activeMenu"
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#409EFF"
        :collapse="menuCollapsed"
        :collapse-transition="false"
        router
        @select="closeMobileNav"
      >
        <el-menu-item index="/dashboard" aria-label="仪表盘">
          <el-icon><Odometer /></el-icon>
          <template #title>仪表盘</template>
        </el-menu-item>
        
        <el-sub-menu index="/user">
          <template #title>
            <el-icon><User /></el-icon>
            <span>用户管理</span>
          </template>
          <el-menu-item index="/user/list">用户列表</el-menu-item>
          <el-menu-item index="/user/audit">用户审核</el-menu-item>
          <el-menu-item index="/user/rejection-logs">拒绝记录</el-menu-item>
        </el-sub-menu>
        
        <el-sub-menu index="/content">
          <template #title>
            <el-icon><Document /></el-icon>
            <span>内容管理</span>
          </template>
          <el-menu-item index="/content/posts">帖子管理</el-menu-item>
          <el-menu-item index="/content/comments">评论管理</el-menu-item>
          <el-menu-item index="/content/audit">内容审核</el-menu-item>
          <el-menu-item index="/content/audit-logs">审核日志</el-menu-item>
          <el-menu-item index="/content/banners">轮播图管理</el-menu-item>
        </el-sub-menu>
        
        <el-sub-menu index="/topics">
          <template #title>
            <el-icon><ChatDotRound /></el-icon>
            <span>话题管理</span>
          </template>
          <el-menu-item index="/topics/list">话题列表</el-menu-item>
          <el-menu-item index="/topics/pending-images">待审核图片</el-menu-item>
        </el-sub-menu>
        
        <el-menu-item index="/event/list" aria-label="活动管理">
          <el-icon><Calendar /></el-icon>
          <template #title>活动管理</template>
        </el-menu-item>
        
        <el-menu-item index="/label/tags" aria-label="标签管理">
          <el-icon><PriceTag /></el-icon>
          <template #title>标签管理</template>
        </el-menu-item>
        
        <el-sub-menu index="/emoji">
          <template #title>
            <el-icon><Picture /></el-icon>
            <span>表情管理</span>
          </template>
          <el-menu-item index="/emoji/packs">表情包管理</el-menu-item>
          <el-menu-item index="/emoji/audit">表情审核</el-menu-item>
        </el-sub-menu>
        
        <el-menu-item index="/message" aria-label="系统通知">
          <el-icon><Message /></el-icon>
          <template #title>系统通知</template>
        </el-menu-item>
        
        <el-menu-item index="/category" aria-label="分类管理">
          <el-icon><Collection /></el-icon>
          <template #title>分类管理</template>
        </el-menu-item>
        
        <el-menu-item index="/statistics" aria-label="数据统计">
          <el-icon><TrendCharts /></el-icon>
          <template #title>数据统计</template>
        </el-menu-item>
        
        <el-menu-item index="/settings" aria-label="系统设置">
          <el-icon><Setting /></el-icon>
          <template #title>系统设置</template>
        </el-menu-item>
        
        <el-menu-item index="/logs" aria-label="操作日志">
          <el-icon><List /></el-icon>
          <template #title>操作日志</template>
        </el-menu-item>
      </el-menu>
      </nav>
    </aside>
    
    <!-- 主体区域 -->
      <el-header height="var(--header-height)" class="header">
        <div class="header-left">
          <button
            ref="sidebarToggle"
            type="button"
            class="sidebar-toggle"
            :aria-label="sidebarExpanded ? '收起导航' : '展开导航'"
            aria-controls="admin-sidebar"
            :aria-expanded="sidebarExpanded"
            @click="toggleSidebar"
          >
            <el-icon><component :is="sidebarExpanded ? Fold : Expand" /></el-icon>
          </button>
          <el-breadcrumb separator="/" aria-label="当前位置">
            <el-breadcrumb-item
              v-for="(item, index) in breadcrumbs"
              :key="item.path"
              :to="index < breadcrumbs.length - 1 ? item.path : undefined"
            >
              {{ item.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-dropdown trigger="click" @command="handleCommand">
            <button type="button" class="avatar-container" aria-label="管理员菜单">
              <el-avatar :size="32" :icon="UserFilled" />
              <span class="username">管理员</span>
              <el-icon><CaretBottom /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      
      <el-main ref="mainContent" class="main-content" tabindex="-1">
        <router-view />
      </el-main>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useUserStore } from '@/stores/user';
import { 
  Odometer, User, Document, Collection, 
  TrendCharts, Setting, List, Fold, Expand,
  CaretBottom, ChatDotRound, Calendar, PriceTag,
  Picture, Message, UserFilled
} from '@element-plus/icons-vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const mobileMedia = window.matchMedia('(max-width: 768px)');
const isMobile = ref(mobileMedia.matches);
const desktopCollapsed = ref(false);
const mobileNavOpen = ref(false);
const mainContent = ref(null);
const sidebarToggle = ref(null);
const menuCollapsed = computed(() => !isMobile.value && desktopCollapsed.value);
const sidebarExpanded = computed(() => isMobile.value ? mobileNavOpen.value : !desktopCollapsed.value);

const toggleSidebar = () => {
  if (isMobile.value) {
    mobileNavOpen.value = !mobileNavOpen.value;
  } else {
    desktopCollapsed.value = !desktopCollapsed.value;
  }
};

const closeMobileNav = () => {
  if (!mobileNavOpen.value) return;
  mobileNavOpen.value = false;
  sidebarToggle.value?.focus();
};

const handleViewportChange = ({ matches }) => {
  isMobile.value = matches;
  closeMobileNav();
};

const handleEscape = (event) => {
  if (event.key === 'Escape' && !event.defaultPrevented) closeMobileNav();
};

onMounted(() => {
  mobileMedia.addEventListener('change', handleViewportChange);
  window.addEventListener('keydown', handleEscape);
});

onUnmounted(() => {
  mobileMedia.removeEventListener('change', handleViewportChange);
  window.removeEventListener('keydown', handleEscape);
});

watch(() => route.path, () => {
  closeMobileNav();
  if (mainContent.value) mainContent.value.$el.scrollTop = 0;
}, { flush: 'post' });

const activeMenu = computed(() => route.meta.activeMenu || route.path);

// 面包屑导航
const breadcrumbs = computed(() => {
  const { path, matched } = route;
  // 根据路由meta信息生成面包屑
  const result = [
    { path: '/dashboard', title: '首页' }
  ];
  
  if (path !== '/dashboard') {
    // 处理嵌套路由的面包屑
    matched.forEach((match) => {
      if (match.meta && match.meta.title && match.path !== '/') {
        // 避免重复添加相同的面包屑
        const last = result.at(-1);
        if (last.title === match.meta.title) {
          last.path = match.path;
        } else {
          result.push({ path: match.path, title: match.meta.title });
        }
      }
    });
  }
  
  return result;
});

// 用户操作处理
const handleCommand = (command) => {
  if (command === 'logout') {
    // 清除登录状态
    userStore.logout();
    
    // 显示退出成功提示
    ElMessage.success('退出登录成功');
    
    // 跳转到登录页
    router.push('/login');
  }
};
</script>

<style scoped>
.admin-layout {
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  grid-template-rows: var(--header-height) minmax(0, 1fr);
  height: 100vh;
  height: 100dvh;
  width: 100%;
  overflow: hidden;
}

.admin-layout.is-collapsed {
  grid-template-columns: var(--sidebar-collapsed-width) minmax(0, 1fr);
}

.sidebar-container {
  grid-column: 1;
  grid-row: 1 / 3;
  background-color: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}

.sidebar-scroll {
  flex: 1 1 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #65758b transparent;
}

.sidebar-scroll :deep(.el-menu) {
  border-right: none;
  width: 100%;
}

.sidebar-scroll :deep(.el-menu-item:focus-visible),
.sidebar-scroll :deep(.el-sub-menu__title:focus-visible) {
  outline: 2px solid #fff;
  outline-offset: -3px;
}

.logo-container {
  flex: 0 0 var(--header-height);
  height: var(--header-height);
  padding: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background-color: #2b3649;
}

.logo {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
}

.logo-container h2 {
  color: #fff;
  font-size: 16px;
  margin: 0;
  font-weight: 600;
  white-space: nowrap;
}

/* Header styles */
.header {
  grid-column: 2;
  grid-row: 1;
  min-width: 0;
  background-color: var(--header-bg);
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 var(--content-padding-right) 0 var(--content-padding);
  position: relative;
  height: var(--header-height);
}

.header-left {
  display: flex;
  align-items: center;
  min-width: 0;
  flex: 1 1 auto;
  gap: 12px;
}

.header-left :deep(.el-breadcrumb) {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  line-height: 1.6;
  min-width: 0;
  overflow: hidden;
}

.sidebar-toggle {
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: 0 0 44px;
  font-size: 20px;
  cursor: pointer;
  border: 0;
  padding: 0;
  color: var(--text-primary);
  background: transparent;
  border-radius: 4px;
}

.sidebar-toggle:hover {
  background: var(--bg-color);
}

.sidebar-toggle:focus-visible {
  outline: 2px solid var(--primary-color);
}

.header-right {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  margin-left: 12px;
}

.avatar-container {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 4px;
  color: var(--text-regular);
  border: 0;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
}

.avatar-container:focus-visible {
  outline: 2px solid var(--primary-color);
}

.username {
  margin: 0 8px;
  color: var(--text-regular);
  white-space: nowrap;
}

/* Main content area */
.main-content {
  grid-column: 2;
  grid-row: 2;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

.main-content :deep(.el-table) {
  container-type: inline-size;
}

/* 窄表格让操作列跟随水平滚动，避免固定列遮住数据。 */
@container (max-width: 760px) {
  .main-content :deep(.el-table tr > :is(.el-table-fixed-column--left, .el-table-fixed-column--right)) {
    position: relative !important;
    inset-inline: auto !important;
    z-index: auto;
  }

  .main-content :deep(.el-table tr > :is(.el-table-fixed-column--left, .el-table-fixed-column--right)::before) {
    display: none;
  }
}

@media (max-width: 768px) {
  .admin-layout,
  .admin-layout.is-collapsed {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: var(--header-height) auto minmax(0, 1fr);
  }

  .header {
    grid-column: 1;
    grid-row: 1;
  }

  .sidebar-container {
    display: none;
    grid-column: 1;
    grid-row: 2;
    height: min(45vh, 420px);
    height: min(45dvh, 420px);
  }

  .sidebar-container.is-open {
    display: flex;
  }

  .main-content {
    grid-column: 1;
    grid-row: 3;
  }

  .username {
    display: none;
  }

  .header-left {
    gap: 4px;
  }

  .logo-container {
    display: none;
  }
}
</style>
