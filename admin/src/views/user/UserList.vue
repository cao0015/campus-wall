<template>
  <div class="user-list-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <h3>用户列表</h3>
          <el-input
            v-model="searchQuery"
            placeholder="搜索账号/昵称/邮箱"
            aria-label="搜索账号、昵称或邮箱"
            class="search-input"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
          >
            <template #append>
              <el-button :icon="Search" aria-label="搜索" @click="handleSearch" />
            </template>
          </el-input>
        </div>
      </template>
      <el-table :data="userList" style="width: 100%" v-loading="loading">
        <el-table-column label="ID" width="100">
          <template #default="scope">
            <el-tooltip :content="scope.row.id" placement="top">
              <span class="user-id-display">{{ formatUserId(scope.row.id) }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="username" label="账号" min-width="120" show-overflow-tooltip />
        <el-table-column prop="nickname" label="昵称" min-width="120" show-overflow-tooltip />
        <el-table-column prop="email" label="邮箱" min-width="180" show-overflow-tooltip />
        <el-table-column prop="bio" label="简介" min-width="120" show-overflow-tooltip>
          <template #default="scope">
            {{ scope.row.bio || '暂无简介' }}
          </template>
        </el-table-column>
        <el-table-column label="在线状态" width="120">
          <template #default="scope">
            <div class="online-status">
              <span v-if="scope.row.lastActiveTime && isUserActive(scope.row.lastActiveTime)" class="status-indicator online">
                <span class="status-dot"></span>在线
              </span>
              <span v-else class="status-indicator offline">
                <span class="status-dot"></span>{{ formatLastActive(scope.row.lastActiveTime) || '未知' }}
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="角色" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.role === 'admin' ? 'danger' : 'info'">
              {{ formatRole(scope.row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="scope">
            <el-tag :type="!scope.row.is_disabled ? 'success' : 'danger'">
              {{ !scope.row.is_disabled ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="216">
          <template #default="scope">
            <el-button size="small" @click="handleDetail(scope.row)" type="primary" plain>详情</el-button>
            <el-button size="small" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button
              size="small"
              type="danger"
              @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页控件 -->
      <div class="pagination-container">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
      
      <!-- 没有结果时显示 -->
      <el-empty v-if="userList.length === 0 && !loading" description="没有找到匹配的用户" />
    </el-card>

    <!-- 子组件 -->
    <UserEditDialog
      v-model:visible="dialogVisible"
      :form="editForm"
      :rules="editFormRules"
      :loading="saveLoading"
      @submit="saveUser"
    />

    <UserDetailDialog
      v-model:visible="detailDialogVisible"
      :user="currentUser"
      @edit="handleEdit"
    />

  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { Search } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import api from '@/utils/api';
import { formatRole as utilFormatRole, formatId } from '@/utils/format';

// Components
import UserEditDialog from '@/components/user/UserEditDialog.vue';
import UserDetailDialog from '@/components/user/UserDetailDialog.vue';

// 加载状态
const loading = ref(false);
const saveLoading = ref(false);

// 搜索相关
const searchQuery = ref('');

// 分页相关
const currentPage = ref(1);
const pageSize = ref(10);
const total = ref(0);

// 用户列表数据
const userList = ref([]);

// 编辑对话框
const dialogVisible = ref(false);
const editForm = ref({
  id: null,
  username: '',
  nickname: '',
  phone: '',
  email: '',
  gender: '',
  school: '',
  department: '',
  bio: '',
  password: '',
  role: 'student',
  is_disabled: false
});

// 编辑表单验证规则
const editFormRules = {
  nickname: [
    { max: 50, message: '昵称长度不能超过50个字符', trigger: 'blur' }
  ],
  phone: [
    {
      validator: (rule, value, callback) => {
        if (!value || value.trim() === '') {
          // 允许为空
          callback();
        } else if (!/^1[3-9]\d{9}$/.test(value)) {
          callback(new Error('请输入正确的手机号格式（11位数字，1开头）'));
        } else {
          callback();
        }
      },
      trigger: 'blur'
    }
  ],
  email: [
    {
      validator: (rule, value, callback) => {
        if (!value || value.trim() === '') {
          // 允许为空
          callback();
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          callback(new Error('请输入正确的邮箱格式'));
        } else {
          callback();
        }
      },
      trigger: 'blur'
    }
  ]
};

// 用户详情
const detailDialogVisible = ref(false);
const currentUser = ref(null);

// 初始化
onMounted(() => {
  fetchUsers();
});

// 获取用户列表
const fetchUsers = async () => {
  loading.value = true;
  try {
    const response = await api.users.getList({
      page: currentPage.value,
      limit: pageSize.value,
      query: searchQuery.value,
      status: 'active' // 只显示已激活的用户，过滤掉待审核用户
    });

    if (response.success) {
      userList.value = response.data.items || [];
      total.value = response.data.total || 0;
    } else {
      ElMessage.error(response.message || '获取用户列表失败');
    }
  } catch (error) {
    console.error('获取用户列表出错:', error);
    ElMessage.error('获取用户列表失败');
  } finally {
    loading.value = false;
  }
};

// 搜索处理函数
const handleSearch = () => {
  currentPage.value = 1; // 重置到第一页
  fetchUsers();
};

// 分页处理函数
const handleSizeChange = (size) => {
  pageSize.value = size;
  fetchUsers();
};

const handleCurrentChange = (page) => {
  currentPage.value = page;
  fetchUsers();
};

// 格式化角色
const formatRole = utilFormatRole;

// 格式化用户ID显示
const formatUserId = formatId;

// 判断用户是否在线
const isUserActive = (lastActiveTime) => {
  if (!lastActiveTime) return false;
  
  const now = new Date();
  const lastActive = new Date(lastActiveTime);
  // 30分钟内有活动的用户视为在线
  return (now - lastActive) < 30 * 60 * 1000;
};

// 格式化最后活跃时间
const formatLastActive = (lastActiveTime) => {
  if (!lastActiveTime) return '未知';
  
  const now = new Date();
  const lastActive = new Date(lastActiveTime);
  const diffMs = now - lastActive;
  
  // 计算时间差（分钟、小时、天、月）
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffMonths = Math.floor(diffDays / 30);
  
  // 根据时间差返回不同的显示文本
  if (diffMinutes < 60) {
    return `${diffMinutes}分钟前`;
  } else if (diffHours < 24) {
    return `${diffHours}小时前`;
  } else if (diffDays < 30) {
    return `${diffDays}天前`;
  } else {
    return `${diffMonths}月前`;
  }
};

// 编辑用户
const handleEdit = (row) => {
  // 复制用户数据到编辑表单，null 值转为空字符串以便编辑
  editForm.value = {
    id: row.id,
    username: row.username,
    nickname: row.nickname || '',        // null 转为空字符串
    phone: row.phone || '',              // null 转为空字符串  
    email: row.email || '',              // null 转为空字符串
    gender: row.gender || '',            // null 转为空字符串
    school: row.school || '',            // null 转为空字符串
    department: row.department || '',    // null 转为空字符串
    bio: row.bio || '',                  // null 转为空字符串
    password: '',                        // 密码总是空，需要用户主动填写
    role: row.role || 'student',
    is_disabled: row.is_disabled || false
  };

  dialogVisible.value = true;
};

// 保存用户信息
const saveUser = async () => {
  saveLoading.value = true;
  try {
    // 准备提交数据，对空字符串进行处理
    const updateData = {
      nickname: editForm.value.nickname?.trim() || null,
      phone: editForm.value.phone?.trim() || null, // 空值转为 null
      email: editForm.value.email?.trim() || null, // 空值转为 null
      gender: editForm.value.gender || null,
      school: editForm.value.school?.trim() || null,
      department: editForm.value.department?.trim() || null,
      bio: editForm.value.bio?.trim() || null,
      role: editForm.value.role,
      is_disabled: editForm.value.is_disabled
    };
    
    // 只有非空密码才发送
    if (editForm.value.password?.trim()) {
      updateData.password = editForm.value.password.trim();
    }
    
    const res = await api.users.update(editForm.value.id, updateData);
    
    if (res.success) {
      ElMessage.success('用户信息更新成功');
      dialogVisible.value = false;
      fetchUsers(); // 刷新列表
    } else {
      ElMessage.error(res.message || '更新用户信息失败');
    }
  } catch (error) {
    console.error('更新用户信息错误:', error);
    ElMessage.error(error.message || '更新用户信息失败，请稍后再试');
  } finally {
    saveLoading.value = false;
  }
};

// 删除用户
const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除用户"${row.nickname || row.username}"吗？此操作不可恢复！`,
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const res = await api.users.delete(row.id);
      
      if (res.success) {
        ElMessage.success('用户删除成功');
        fetchUsers(); // 刷新列表
      } else {
        ElMessage.error(res.message || '删除用户失败');
      }
    } catch (error) {
      console.error('删除用户错误:', error);
      ElMessage.error(error.message || '删除用户失败，请稍后再试');
    }
  }).catch(() => {
    // 用户取消删除
  });
};

// 查看用户详情
const handleDetail = async (row) => {
  try {
    // 先设置基本信息，让对话框快速显示
    currentUser.value = { ...row };
    detailDialogVisible.value = true;
    
    // 然后异步获取完整的用户信息
    const res = await api.users.getOne(row.id);
    if (res.success) {
      currentUser.value = res.data;
    } else {
      ElMessage.error(res.message || '获取用户详情失败');
    }
  } catch (error) {
    console.error('获取用户详情错误:', error);
    ElMessage.error(error.message || '获取用户详情失败，请稍后再试');
  }
};

</script>

<style scoped>
.user-list-container {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.card-header h3 {
  margin: 0;
  font-size: 18px;
}

.search-input {
  width: min(100%, 300px);
}

/* 用户ID显示样式 */
.user-id-display {
  font-family: 'Courier New', monospace;
  font-size: 12px;
  color: #666;
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 3px;
  background-color: #f5f5f5;
}

.user-id-display:hover {
  background-color: #e6f7ff;
  color: #1890ff;
}

.online-status {
  display: flex;
  align-items: center;
}

.status-indicator {
  display: flex;
  align-items: center;
  font-size: 14px;
}

.status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
}

.online .status-dot {
  background-color: var(--online-color, #00dc82);
  box-shadow: 0 0 5px var(--online-color, #00dc82);
}

.offline .status-dot {
  background-color: #909399;
}

.online {
  color: var(--online-color, #00dc82);
}

.offline {
  color: var(--text-secondary, #909399);
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

</style>
