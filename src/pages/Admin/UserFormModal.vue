<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-mask" role="dialog" aria-modal="true" @click.self="emit('close')">
      <div class="modal-box">
        <div class="modal-head">
          <div class="head-title">
            <span class="head-dot" aria-hidden="true"></span>
            <h3>{{ editUser ? '编辑用户' : '新增用户' }}</h3>
          </div>
          <button type="button" class="close-btn" aria-label="关闭弹窗" @click="emit('close')">×</button>
        </div>

        <form class="user-form" @submit.prevent="handleSubmit">
          <div class="form-grid">
            <div class="field">
              <label for="uf-phone">登录账号 / 手机号</label>
              <input
                id="uf-phone"
                v-model.trim="form.phone"
                type="text"
                placeholder="如：13900139000 或用户名"
                required
              />
            </div>

            <div class="field">
              <label for="uf-name">用户昵称</label>
              <input
                id="uf-name"
                v-model.trim="form.name"
                type="text"
                placeholder="显示名称"
                required
              />
            </div>

            <div class="field full">
              <label for="uf-password">
                {{ editUser ? '重置密码（留空则不修改）' : '初始密码' }}
              </label>
              <input
                id="uf-password"
                v-model="form.password"
                type="password"
                :placeholder="editUser ? '如需重置请输入至少 6 位新密码' : '请设置至少 6 位登录密码'"
                :required="!editUser"
              />
            </div>

            <div class="field">
              <label for="uf-role">账号类型</label>
              <AdminSelect
                id="uf-role"
                v-model="form.role"
                size="md"
                :options="roleOptions"
                :disabled="isEditingSelf"
                aria-label="账号类型"
              />
            </div>

            <div class="field">
              <label for="uf-status">账号状态</label>
              <AdminSelect
                id="uf-status"
                v-model="form.status"
                size="md"
                :options="statusOptions"
                :disabled="isEditingSelf"
                aria-label="账号状态"
              />
            </div>
          </div>

          <p class="self-hint" v-if="isEditingSelf">
            当前正在使用此账号登录，无法修改自身类型或禁用。
          </p>
          <p class="form-err" role="alert" v-if="displayError">{{ displayError }}</p>

          <div class="modal-foot">
            <button type="button" class="btn-cancel" @click="emit('close')">取消</button>
            <button type="submit" class="btn-submit" :disabled="submitting">
              {{ submitting ? '保存中...' : editUser ? '保存修改' : '创建用户' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import AdminSelect from './AdminSelect.vue';
import type {
  AdminUserCreatePayload,
  AdminUserRecord,
  AdminUserUpdatePayload,
  UserRole,
  UserStatus,
} from '@/types/mall';

const props = defineProps<{
  visible: boolean;
  editUser: AdminUserRecord | null;
  currentAdminId: number | null;
  submitting?: boolean;
  serverError?: string;
}>();

const emit = defineEmits<{
  close: [];
  create: [payload: AdminUserCreatePayload];
  update: [id: number, payload: AdminUserUpdatePayload];
}>();

const localError = ref('');

const roleOptions = [
  { label: '普通用户', value: 'user' },
  { label: '管理员', value: 'admin' },
];

const statusOptions = [
  { label: '正常启用', value: 'active' },
  { label: '禁止登录', value: 'disabled' },
];

const form = reactive({
  phone: '',
  name: '',
  password: '',
  role: 'user' as UserRole,
  status: 'active' as UserStatus,
});

const isEditingSelf = computed(
  () => Boolean(props.editUser && props.currentAdminId && props.editUser.id === props.currentAdminId)
);

const displayError = computed(() => localError.value || props.serverError || '');

watch(
  () => [props.visible, props.editUser] as const,
  ([vis, user]) => {
    if (!vis) return;
    localError.value = '';
    if (user) {
      form.phone = user.phone;
      form.name = user.name;
      form.password = '';
      form.role = user.role;
      form.status = user.status;
    } else {
      form.phone = '';
      form.name = '';
      form.password = '';
      form.role = 'user';
      form.status = 'active';
    }
  }
);

function handleSubmit(): void {
  localError.value = '';
  if (!form.phone.trim() || !form.name.trim()) {
    localError.value = '请填写完整的账号与昵称';
    return;
  }
  const pwd = form.password.trim();
  if (!props.editUser && pwd.length < 6) {
    localError.value = '初始密码长度不能少于 6 位';
    return;
  }
  if (props.editUser && pwd && pwd.length < 6) {
    localError.value = '新密码长度不能少于 6 位';
    return;
  }

  if (props.editUser) {
    const payload: AdminUserUpdatePayload = {
      phone: form.phone.trim(),
      name: form.name.trim(),
      role: form.role,
      status: form.status,
    };
    if (pwd) {
      payload.password = pwd;
    }
    emit('update', props.editUser.id, payload);
  } else {
    emit('create', {
      phone: form.phone.trim(),
      name: form.name.trim(),
      password: pwd,
      role: form.role,
      status: form.status,
    });
  }
}
</script>

<style lang="less" scoped>
.modal-box {
  max-width: 480px;

  .user-form {
    padding: 18px 20px 20px;

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 13px;

      .field {
        display: flex;
        flex-direction: column;
        gap: 5px;

        &.full {
          grid-column: span 2;
        }

        label {
          font-size: 12px;
          font-weight: 500;
          color: #4b5563;
        }

        input {
          height: 34px;
          line-height: 32px;
          padding: 0 11px;
          border-radius: 7px;
          border: 1px solid #dcdfe6;
          background-color: #ffffff;
          font-family: inherit;
          font-size: 13px;
          color: #111827;
          outline: none;
          color-scheme: light;
          transition: border-color 0.14s ease, box-shadow 0.14s ease;

          &::placeholder {
            color: #9ca3af;
          }

          &:focus {
            border-color: #1677ff;
            box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.14);
          }

          &:disabled {
            background-color: #f3f4f6;
            color: #9ca3af;
            cursor: not-allowed;
          }
        }
      }
    }

    .self-hint {
      margin-top: 10px;
      font-size: 11px;
      color: #6b7280;
    }
  }
}

@media (max-width: 520px) {
  .modal-box .user-form .form-grid {
    grid-template-columns: 1fr;

    .field.full {
      grid-column: span 1;
    }
  }
}
</style>
