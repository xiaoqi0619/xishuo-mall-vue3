<template>
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="visible"
        class="confirm-mask"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        @click.self="emit('cancel')"
      >
        <div class="confirm-dialog">
          <div class="dialog-head">
            <span class="dialog-icon" :class="`icon-${tone}`" aria-hidden="true">
              {{ tone === 'danger' ? '!' : '✓' }}
            </span>
            <h4 :id="titleId">{{ title }}</h4>
          </div>
          <p class="dialog-message">{{ message }}</p>
          <div class="dialog-summary" v-if="detail">{{ detail }}</div>
          <div class="dialog-actions">
            <button type="button" class="btn-cancel" @click="emit('cancel')">
              {{ cancelText }}
            </button>
            <button
              type="button"
              class="btn-confirm"
              :class="`btn-${tone}`"
              @click="emit('confirm')"
            >
              {{ confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useId } from 'vue';

withDefaults(
  defineProps<{
    visible?: boolean;
    title?: string;
    message?: string;
    detail?: string;
    confirmText?: string;
    cancelText?: string;
    tone?: 'danger' | 'primary';
  }>(),
  {
    visible: false,
    title: '确认操作',
    message: '',
    detail: '',
    confirmText: '确认',
    cancelText: '取消',
    tone: 'danger',
  }
);

const emit = defineEmits<{
  cancel: [];
  confirm: [];
}>();

const titleId = `confirm-dialog-title-${useId()}`;
</script>

<style lang="less" scoped>
.confirm-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.confirm-dialog {
  width: 100%;
  max-width: 420px;
  background: #ffffff;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 20px 48px rgba(15, 23, 42, 0.22);

  .dialog-head {
    display: flex;
    align-items: center;
    gap: 10px;

    .dialog-icon {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      font-size: 14px;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      &.icon-danger {
        background: #fff0f1;
        color: #ff0f23;
      }

      &.icon-primary {
        background: #e8fbf3;
        color: #009e60;
      }
    }

    h4 {
      font-size: 17px;
      font-weight: 700;
      color: #1a1a1a;
    }
  }

  .dialog-message {
    margin-top: 12px;
    font-size: 14px;
    line-height: 1.6;
    color: #505259;
  }

  .dialog-summary {
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 8px;
    background: #f6f7fb;
    font-size: 13px;
    font-weight: 600;
    color: #1a1a1a;
  }

  .dialog-actions {
    margin-top: 22px;
    display: flex;
    justify-content: flex-end;
    gap: 10px;

    button {
      height: 38px;
      padding: 0 18px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      transition: all 0.16s ease;
    }

    .btn-cancel {
      border: 1px solid #dfe2ea;
      background: #ffffff;
      color: #505259;

      &:hover {
        border-color: #b8becb;
        color: #1a1a1a;
      }
    }

    .btn-confirm {
      border: none;
      color: #ffffff;

      &.btn-danger {
        background: #ff0f23;

        &:hover {
          background: #e60018;
        }
      }

      &.btn-primary {
        background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);

        &:hover {
          opacity: 0.92;
        }
      }
    }
  }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.18s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
