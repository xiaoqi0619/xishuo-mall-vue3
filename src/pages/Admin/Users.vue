<template>
  <div class="admin-users">
    <!-- 顶部筛选与新增操作栏 -->
    <div class="toolbar-card">
      <div class="filters">
        <input
          v-model.trim="filters.keyword"
          type="text"
          class="search-input"
          aria-label="搜索用户账号或昵称"
          placeholder="搜索手机号 / 账号 / 昵称"
          @keyup.enter="onSearch"
        />

        <div class="seg-tabs" role="group" aria-label="按角色筛选">
          <button
            type="button"
            :class="['seg-btn', { active: filters.role === 'all' }]"
            @click="filters.role = 'all'; onSearch()"
          >全部</button>
          <button
            type="button"
            :class="['seg-btn', { active: filters.role === 'admin' }]"
            @click="filters.role = 'admin'; onSearch()"
          >管理员</button>
          <button
            type="button"
            :class="['seg-btn', { active: filters.role === 'user' }]"
            @click="filters.role = 'user'; onSearch()"
          >普通用户</button>
        </div>

        <AdminSelect
          v-model="filters.status"
          :options="statusFilterOptions"
          aria-label="按账号状态筛选"
          @change="onSearch"
        />

        <button type="button" class="btn-search" @click="onSearch">查询</button>
      </div>

      <div class="toolbar-right">
        <span class="notice-pill" :class="{ error: noticeType === 'error' }" v-if="notice">
          {{ notice }}
        </span>
        <button type="button" class="btn-add" @click="openCreate">+ 新增用户</button>
      </div>
    </div>

    <!-- 用户管理列表 -->
    <div class="table-card">
      <div class="table-meta-bar">
        <span>共 {{ totalUsers }} 位用户</span>
        <span class="meta-sep">·</span>
        <span>管理员 {{ adminCount }} 位</span>
        <span class="meta-sep">·</span>
        <span>已禁用 {{ disabledCount }} 位</span>
      </div>

      <div class="table-scroll">
        <table class="user-table">
          <thead>
            <tr>
              <th>用户</th>
              <th>登录账号</th>
              <th>账号类型</th>
              <th>状态</th>
              <th>订单 / 消费</th>
              <th>常搜关键词</th>
              <th class="col-ops">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="u in adminStore.users"
              :key="u.id"
              :class="{ 'row-disabled': u.status === 'disabled' }"
            >
              <td>
                <div class="user-cell">
                  <div class="user-info">
                    <div class="name-line">
                      <strong>{{ u.name }}</strong>
                      <span v-if="isSelf(u)" class="self-tag">当前</span>
                    </div>
                    <span class="mono-id">编号 {{ u.id }}</span>
                  </div>
                </div>
              </td>
              <td class="mono">{{ u.phone }}</td>
              <td>
                <span class="role-pill" :class="u.role">
                  {{ u.role === 'admin' ? '管理员' : '普通用户' }}
                </span>
              </td>
              <td>
                <span class="status-pill" :class="u.status">
                  <span class="s-dot"></span>
                  {{ u.status === 'disabled' ? '已禁用' : '正常' }}
                </span>
              </td>
              <td class="order-cell">
                <strong>¥{{ u.totalSpent.toLocaleString() }}</strong>
                <span>{{ u.orderCount }} 笔订单</span>
              </td>
              <td>
                <span v-if="u.topSearchKeyword" class="kw-chip">{{ u.topSearchKeyword }}</span>
                <span v-else class="muted">—</span>
              </td>
              <td class="col-ops">
                <div class="ops-group">
                  <button type="button" class="op-btn" @click="openEdit(u)">编辑</button>
                  <button
                    v-if="u.status !== 'disabled'"
                    type="button"
                    class="op-btn warn"
                    :disabled="isSelf(u)"
                    :title="isSelf(u) ? '不能禁用当前登录账号' : '禁用该用户登录'"
                    @click="pendingDisableUser = u"
                  >禁用</button>
                  <button
                    v-else
                    type="button"
                    class="op-btn success"
                    @click="handleEnableUser(u)"
                  >启用</button>
                  <button
                    type="button"
                    class="op-btn danger"
                    :disabled="isSelf(u)"
                    :title="isSelf(u) ? '不能删除当前登录账号' : '删除用户'"
                    @click="pendingDeleteUser = u"
                  >删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!adminStore.users.length">
              <td colspan="7" class="empty-cell">暂无匹配的用户记录</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        v-if="filteredTotal > filters.pageSize"
        :pageNo="filters.pageNo"
        :pageSize="filters.pageSize"
        :total="filteredTotal"
        :continues="5"
        @getPageNo="onPageChange"
      />
    </div>

    <!-- 新增 / 编辑用户弹窗 -->
    <UserFormModal
      :visible="formVisible"
      :editUser="editingUser"
      :currentAdminId="currentAdminId"
      :submitting="saving"
      :serverError="modalError"
      @close="formVisible = false"
      @create="handleCreateUser"
      @update="handleUpdateUser"
    />

    <!-- 禁用确认弹窗 -->
    <ConfirmModal
      :visible="Boolean(pendingDisableUser)"
      title="禁用用户账号"
      :message="
        pendingDisableUser
          ? `确定禁用「${pendingDisableUser.name}（${pendingDisableUser.phone}）」？禁用后该账号将立即下线且无法登录。`
          : ''
      "
      confirm-text="确认禁用"
      cancel-text="取消"
      tone="danger"
      @cancel="pendingDisableUser = null"
      @confirm="confirmDisableUser"
    />

    <!-- 删除确认弹窗 -->
    <ConfirmModal
      :visible="Boolean(pendingDeleteUser)"
      title="删除用户"
      :message="
        pendingDeleteUser
          ? `确定删除用户「${pendingDeleteUser.name}（${pendingDeleteUser.phone}）」吗？删除后该账号无法登录，且无法恢复。`
          : ''
      "
      confirm-text="确定删除"
      cancel-text="取消"
      tone="danger"
      @cancel="pendingDeleteUser = null"
      @confirm="confirmDeleteUser"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useAdminStore } from '@/stores/admin';
import { useUserStore } from '@/stores/user';
import { useNotice } from '@/composables/useNotice';
import AdminSelect from './AdminSelect.vue';
import UserFormModal from './UserFormModal.vue';
import type {
  AdminUserCreatePayload,
  AdminUserRecord,
  AdminUserUpdatePayload,
  UserRole,
  UserStatus,
} from '@/types/mall';

const adminStore = useAdminStore();
const userStore = useUserStore();

const filters = reactive({
  keyword: '',
  role: 'all' as 'all' | UserRole,
  status: 'all' as 'all' | UserStatus,
  pageNo: 1,
  pageSize: 12,
});

const statusFilterOptions = [
  { label: '全部状态', value: 'all' },
  { label: '正常', value: 'active' },
  { label: '已禁用', value: 'disabled' },
];

const formVisible = ref(false);
const editingUser = ref<AdminUserRecord | null>(null);
const saving = ref(false);
const modalError = ref('');
const pendingDisableUser = ref<AdminUserRecord | null>(null);
const pendingDeleteUser = ref<AdminUserRecord | null>(null);
const { notice, noticeType, showNotice } = useNotice();

const currentAdminId = computed(() => userStore.userInfo?.id ?? null);
const totalUsers = computed(() => adminStore.userList?.summary.totalAll ?? adminStore.users.length);
const filteredTotal = computed(() => adminStore.userList?.total ?? adminStore.users.length);
const adminCount = computed(() => adminStore.userList?.summary.adminCount ?? 0);
const disabledCount = computed(() => adminStore.userList?.summary.disabledCount ?? 0);

function isSelf(u: AdminUserRecord): boolean {
  return currentAdminId.value !== null && u.id === currentAdminId.value;
}

function loadUsers(): void {
  adminStore.fetchUsers({ ...filters }).catch(() => {});
}

function onSearch(): void {
  filters.pageNo = 1;
  loadUsers();
}

function onPageChange(page: number): void {
  filters.pageNo = page;
  loadUsers();
}

function openCreate(): void {
  editingUser.value = null;
  modalError.value = '';
  formVisible.value = true;
}

function openEdit(u: AdminUserRecord): void {
  editingUser.value = u;
  modalError.value = '';
  formVisible.value = true;
}

async function handleCreateUser(payload: AdminUserCreatePayload): Promise<void> {
  saving.value = true;
  modalError.value = '';
  try {
    const created = await adminStore.createUser(payload);
    formVisible.value = false;
    showNotice(`已新增用户 ${created.name}`);
    loadUsers();
  } catch (err) {
    modalError.value = err instanceof Error ? err.message : '新增用户失败';
  } finally {
    saving.value = false;
  }
}

async function handleUpdateUser(id: number, payload: AdminUserUpdatePayload): Promise<void> {
  saving.value = true;
  modalError.value = '';
  try {
    const updated = await adminStore.updateUser(id, payload);
    formVisible.value = false;
    showNotice(`已保存 ${updated.name} 的信息`);
    loadUsers();
    if (currentAdminId.value === id) {
      userStore.fetchUserInfo().catch(() => {});
    }
  } catch (err) {
    modalError.value = err instanceof Error ? err.message : '更新用户失败';
  } finally {
    saving.value = false;
  }
}

async function confirmDisableUser(): Promise<void> {
  const target = pendingDisableUser.value;
  pendingDisableUser.value = null;
  if (!target) return;
  try {
    await adminStore.toggleUserStatus(target.id, 'disabled');
    showNotice(`已禁用账号 ${target.phone}`);
    loadUsers();
  } catch (err) {
    showNotice(err instanceof Error ? err.message : '禁用失败', 'error');
  }
}

async function handleEnableUser(u: AdminUserRecord): Promise<void> {
  try {
    await adminStore.toggleUserStatus(u.id, 'active');
    showNotice(`已恢复启用 ${u.phone}`);
    loadUsers();
  } catch (err) {
    showNotice(err instanceof Error ? err.message : '启用失败', 'error');
  }
}

async function confirmDeleteUser(): Promise<void> {
  const target = pendingDeleteUser.value;
  pendingDeleteUser.value = null;
  if (!target) return;
  try {
    await adminStore.deleteUser(target.id);
    showNotice(`已删除用户 ${target.name}`);
    loadUsers();
  } catch (err) {
    showNotice(err instanceof Error ? err.message : '删除失败', 'error');
  }
}

onMounted(() => {
  loadUsers();
});
</script>

<style lang="less" scoped>
.admin-users {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.table-card {
  padding: 12px 16px 14px;

  .table-meta-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 0 10px 10px;
    font-size: 11px;
    color: #6b7280;
    font-variant-numeric: tabular-nums;

    .meta-sep {
      color: #d1d5db;
    }
  }
}

.user-table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;

  th {
    text-align: left;
    padding: 10px;
    font-size: 11px;
    font-weight: 600;
    color: #6b7280;
    white-space: nowrap;
    border-top: 1px solid #eef0f4;
    border-bottom: 1px solid #eef0f4;
  }

  td {
    padding: 11px 10px;
    border-bottom: 1px solid #f3f4f8;
    font-size: 12px;
    color: #374151;
    vertical-align: middle;

    &.mono {
      font-family: inherit;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.01em;
      color: #1f2937;
      white-space: nowrap;
    }
  }

  tbody tr:hover td {
    background: #f9fafc;
  }

  tr.row-disabled {
    .user-cell,
    .mono {
      opacity: 0.58;
    }
  }

  .empty-cell {
    text-align: center;
    padding: 40px 10px;
    color: #9ca3af;
  }

  .user-cell {
    display: flex;
    align-items: center;
    white-space: nowrap;

    .user-info {
      display: flex;
      flex-direction: column;
      gap: 2px;

      .name-line {
        display: flex;
        align-items: center;
        gap: 6px;

        strong {
          font-size: 13px;
          font-weight: 600;
          color: #111827;
        }

        .self-tag {
          padding: 0 5px;
          border-radius: 4px;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          color: #1677ff;
          font-size: 10px;
          font-weight: 500;
          line-height: 16px;
          white-space: nowrap;
        }
      }

      .mono-id {
        font-family: inherit;
        font-variant-numeric: tabular-nums;
        font-size: 11px;
        color: #9ca3af;
      }
    }
  }

  .role-pill {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 5px;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;

    &.admin {
      background: #eef0fd;
      border: 1px solid #d5daf9;
      color: #434eb8;
    }

    &.user {
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      color: #4b5563;
    }
  }

  .status-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: 5px;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;

    .s-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    &.active {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #047857;

      .s-dot { background: #10b981; }
    }

    &.disabled {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #dc2626;

      .s-dot { background: #ef4444; }
    }
  }

  .order-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;

    strong {
      font-size: 13px;
      font-weight: 600;
      color: #111827;
    }

    span {
      font-size: 11px;
      color: #6b7280;
    }
  }

  .kw-chip {
    display: inline-block;
    padding: 2px 7px;
    border-radius: 4px;
    background: #f3f4f6;
    border: 1px solid #e5e7eb;
    color: #374151;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
  }

  .muted {
    color: #9ca3af;
  }

  .col-ops {
    text-align: right;
    white-space: nowrap;
  }
}
</style>
