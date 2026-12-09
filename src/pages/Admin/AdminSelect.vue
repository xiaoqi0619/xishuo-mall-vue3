<template>
  <div class="admin-select" :class="[`size-${size}`, { 'is-open': isOpen, 'is-disabled': disabled }]" ref="rootRef">
    <button
      :id="id"
      ref="triggerRef"
      type="button"
      class="select-trigger"
      role="combobox"
      :aria-label="ariaLabel"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      :disabled="disabled"
      @click="toggleOpen"
      @keydown.esc.stop.prevent="close"
      @keydown.down.prevent="openMenu"
    >
      <span class="trigger-text">{{ selectedLabel }}</span>
      <svg class="chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M4.5 6.25L8 9.75L11.5 6.25"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>

    <Teleport to="body">
      <Transition name="dropdown-fade">
        <ul
          v-if="isOpen"
          ref="menuRef"
          class="admin-select-menu"
          role="listbox"
          :style="menuStyle"
        >
          <li
            v-for="opt in options"
            :key="String(opt.value)"
            role="option"
            :aria-selected="String(opt.value) === String(modelValue)"
            class="menu-option"
            :class="{ selected: String(opt.value) === String(modelValue) }"
            @mousedown.prevent="selectOption(opt.value)"
          >
            <span class="opt-label">{{ opt.label }}</span>
            <svg
              v-if="String(opt.value) === String(modelValue)"
              class="check-icon"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3.5 8.5L6.5 11.5L12.5 5"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </li>
        </ul>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

export interface SelectOption {
  label: string;
  value: string | number;
}

const props = withDefaults(
  defineProps<{
    modelValue: string | number;
    options: SelectOption[];
    placeholder?: string;
    disabled?: boolean;
    size?: 'sm' | 'md';
    id?: string;
    ariaLabel?: string;
  }>(),
  {
    placeholder: '请选择',
    disabled: false,
    size: 'sm',
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string | number];
  change: [value: string | number];
}>();

const rootRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLUListElement | null>(null);
const isOpen = ref(false);
const menuStyle = ref<Record<string, string>>({});

const selectedLabel = computed(() => {
  const matched = props.options.find((o) => String(o.value) === String(props.modelValue));
  return matched ? matched.label : props.placeholder;
});

function updatePosition(): void {
  const el = triggerRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const estHeight = Math.min(240, props.options.length * 32 + 12);
  const spaceBelow = window.innerHeight - rect.bottom;
  const openUpward = spaceBelow < estHeight + 12 && rect.top > estHeight + 12;

  menuStyle.value = {
    position: 'fixed',
    left: `${Math.max(8, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 130) - 8))}px`,
    width: `${Math.max(rect.width, 120)}px`,
    top: openUpward ? `${Math.max(8, rect.top - estHeight - 4)}px` : `${rect.bottom + 4}px`,
  };
}

function openMenu(): void {
  if (props.disabled) return;
  isOpen.value = true;
  nextTick(updatePosition);
}

function close(): void {
  isOpen.value = false;
}

function toggleOpen(): void {
  if (isOpen.value) {
    close();
  } else {
    openMenu();
  }
}

function selectOption(val: string | number): void {
  emit('update:modelValue', val);
  emit('change', val);
  close();
}

function handleOutside(e: MouseEvent): void {
  if (!isOpen.value) return;
  const target = e.target as Node;
  if (rootRef.value?.contains(target) || menuRef.value?.contains(target)) return;
  close();
}

function handleReposition(): void {
  if (isOpen.value) {
    updatePosition();
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleOutside);
  window.addEventListener('resize', handleReposition);
  window.addEventListener('scroll', handleReposition, true);
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutside);
  window.removeEventListener('resize', handleReposition);
  window.removeEventListener('scroll', handleReposition, true);
});
</script>

<style lang="less" scoped>
.admin-select {
  position: relative;
  display: inline-flex;
  min-width: 102px;
  flex-shrink: 0;

  &.size-md {
    width: 100%;
    min-width: 0;
  }

  .select-trigger {
    width: 100%;
    height: 32px;
    padding: 0 10px 0 11px;
    border-radius: 7px;
    border: 1px solid #dcdfe6;
    background: #ffffff;
    color: #111827;
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    white-space: nowrap;
    outline: none;
    transition: border-color 0.14s ease, box-shadow 0.14s ease, background 0.14s ease;

    &:hover:not(:disabled) {
      border-color: #c5cad6;
      background: #fafbfc;
    }

    &:focus-visible {
      border-color: #1677ff;
      box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.14);
    }

    &:disabled {
      background: #f3f4f6;
      color: #9ca3af;
      opacity: 0.72;
      cursor: not-allowed;
    }

    .trigger-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .chevron {
      width: 13px;
      height: 13px;
      color: #6b7280;
      flex-shrink: 0;
      transition: transform 0.16s ease, color 0.16s ease;
    }
  }

  &.size-md .select-trigger {
    height: 34px;
    font-size: 13px;
    font-weight: 400;
    background: #ffffff;
  }

  &.is-open .select-trigger {
    border-color: #1677ff;
    box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.14);

    .chevron {
      transform: rotate(180deg);
      color: #1677ff;
    }
  }
}
</style>

<style lang="less">
.admin-select-menu {
  z-index: 2300;
  max-height: 240px;
  overflow-y: auto;
  padding: 4px;
  margin: 0;
  list-style: none;
  border-radius: 9px;
  background: #ffffff;
  border: 1px solid #e5e7ef;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.05);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
    'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;

  &::-webkit-scrollbar {
    width: 5px;
  }

  &::-webkit-scrollbar-thumb {
    background: #d8dce6;
    border-radius: 3px;
  }

  .menu-option {
    height: 30px;
    padding: 0 9px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    color: #374151;
    cursor: pointer;
    user-select: none;
    transition: background 0.12s ease, color 0.12s ease;

    .opt-label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .check-icon {
      width: 13px;
      height: 13px;
      color: #1677ff;
      flex-shrink: 0;
    }

    &:hover {
      background: #f5f6fa;
      color: #111827;
    }

    &.selected {
      background: #eff6ff;
      color: #1677ff;
      font-weight: 600;
    }
  }
}

.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: opacity 0.12s ease, transform 0.12s ease;
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(-3px);
}
</style>
