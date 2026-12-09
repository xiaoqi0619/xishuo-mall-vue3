<template>
  <div
    ref="rootRef"
    class="app-select"
    :class="{
      'is-open': isOpen,
      'is-disabled': disabled,
      'is-error': error,
    }"
  >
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
      <span class="trigger-text" :class="{ 'is-placeholder': !hasValue }">
        {{ selectedLabel }}
      </span>
      <svg class="chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M4.25 6.25L8 10L11.75 6.25"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>

    <Teleport to="body">
      <Transition name="app-select-fade">
        <div
          v-if="isOpen"
          ref="menuRef"
          class="app-select-popover"
          :style="menuStyle"
        >
          <div v-if="searchable && options.length > 8" class="popover-search">
            <input
              ref="searchInputRef"
              v-model.trim="query"
              type="text"
              class="search-input"
              :placeholder="searchPlaceholder"
              @keydown.esc.stop.prevent="close"
            />
          </div>

          <ul class="popover-list" role="listbox">
            <li
              v-for="opt in filteredOptions"
              :key="String(opt.value)"
              role="option"
              :aria-selected="String(opt.value) === String(modelValue)"
              class="popover-option"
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
                  d="M3.5 8.25L6.5 11.25L12.5 5"
                  stroke="currentColor"
                  stroke-width="1.7"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </li>
            <li v-if="filteredOptions.length === 0" class="popover-empty">
              无匹配项
            </li>
          </ul>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

export interface AppSelectOption {
  label: string;
  value: string;
}

const props = withDefaults(
  defineProps<{
    modelValue: string;
    options: AppSelectOption[];
    placeholder?: string;
    searchPlaceholder?: string;
    searchable?: boolean;
    disabled?: boolean;
    error?: boolean;
    id?: string;
    ariaLabel?: string;
  }>(),
  {
    placeholder: '请选择',
    searchPlaceholder: '输入关键字快速筛选...',
    searchable: false,
    disabled: false,
    error: false,
  }
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
}>();

const rootRef = ref<HTMLElement | null>(null);
const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);
const isOpen = ref(false);
const query = ref('');
const menuStyle = ref<Record<string, string>>({});

const matchedOption = computed(() =>
  props.options.find((o) => o.value === props.modelValue)
);

const hasValue = computed(() => Boolean(matchedOption.value));

const selectedLabel = computed(() =>
  matchedOption.value ? matchedOption.value.label : props.placeholder
);

const filteredOptions = computed(() => {
  const kw = query.value.toLowerCase();
  if (!kw) return props.options;
  return props.options.filter((o) => o.label.toLowerCase().includes(kw));
});

function updatePosition(): void {
  const el = triggerRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const hasSearch = props.searchable && props.options.length > 8;
  const estHeight = Math.min(268, props.options.length * 34 + (hasSearch ? 48 : 12));
  const spaceBelow = window.innerHeight - rect.bottom;
  const openUpward = spaceBelow < estHeight + 14 && rect.top > estHeight + 14;
  const menuWidth = Math.max(rect.width, 160);

  menuStyle.value = openUpward
    ? {
        position: 'fixed',
        left: `${Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8))}px`,
        width: `${menuWidth}px`,
        bottom: `${Math.max(8, window.innerHeight - rect.top + 6)}px`,
      }
    : {
        position: 'fixed',
        left: `${Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8))}px`,
        width: `${menuWidth}px`,
        top: `${rect.bottom + 6}px`,
      };
}

function openMenu(): void {
  if (props.disabled) return;
  query.value = '';
  isOpen.value = true;
  nextTick(() => {
    updatePosition();
    if (props.searchable && props.options.length > 8) {
      searchInputRef.value?.focus({ preventScroll: true });
    }
    const activeEl = menuRef.value?.querySelector('.popover-option.selected') as HTMLElement | null;
    activeEl?.scrollIntoView({ block: 'nearest' });
  });
}

function close(): void {
  isOpen.value = false;
  query.value = '';
}

function toggleOpen(): void {
  if (isOpen.value) {
    close();
  } else {
    openMenu();
  }
}

function selectOption(val: string): void {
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
.app-select {
  position: relative;
  width: 100%;

  .select-trigger {
    width: 100%;
    height: 38px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid #dfe2ea;
    background: #ffffff;
    color: #1a1a1a;
    font-family: inherit;
    font-size: 13px;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    outline: none;
    cursor: pointer;
    transition: border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;

    &:hover:not(:disabled) {
      border-color: #c5cad6;
    }

    &:focus-visible {
      border-color: #ff0f23;
      box-shadow: 0 0 0 3px rgba(255, 15, 35, 0.08);
    }

    &:disabled {
      background: #f3f4f6;
      border-color: #e5e7eb;
      color: #9ca3af;
      cursor: not-allowed;
    }

    .trigger-text {
      flex: 1;
      min-width: 0;
      text-align: left;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;

      &.is-placeholder {
        color: #9ca3af;
        font-weight: 400;
      }
    }

    .chevron {
      width: 15px;
      height: 15px;
      color: #8c9099;
      flex-shrink: 0;
      transition: transform 0.18s ease, color 0.18s ease;
    }
  }

  &.is-open .select-trigger {
    border-color: #ff0f23;
    box-shadow: 0 0 0 3px rgba(255, 15, 35, 0.08);

    .chevron {
      transform: rotate(180deg);
      color: #ff0f23;
    }
  }

  &.is-error .select-trigger {
    border-color: #ef4444;
    background-color: #fffafa;
  }
}
</style>

<style lang="less">
.app-select-popover {
  z-index: 2400;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e5e7ef;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.05);
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
    'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;

  .popover-search {
    padding: 8px 8px 6px;
    border-bottom: 1px solid #f0f1f5;

    .search-input {
      width: 100%;
      height: 30px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid #e5e7ef;
      background: #f8f9fc;
      color: #1a1a1a;
      font-size: 12px;
      outline: none;
      transition: border-color 0.14s ease, background 0.14s ease;

      &:focus {
        border-color: #ff0f23;
        background: #ffffff;
      }
    }
  }

  .popover-list {
    max-height: 220px;
    overflow-y: auto;
    padding: 5px;
    margin: 0;
    list-style: none;

    &::-webkit-scrollbar {
      width: 5px;
    }

    &::-webkit-scrollbar-thumb {
      background: #d8dce6;
      border-radius: 3px;
    }

    &::-webkit-scrollbar-track {
      background: transparent;
    }
  }

  .popover-option {
    height: 34px;
    padding: 0 10px;
    border-radius: 7px;
    font-size: 13px;
    color: #26282e;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: pointer;
    user-select: none;
    transition: background-color 0.12s ease, color 0.12s ease;

    &:hover {
      background: #f5f6fa;
      color: #1a1a1a;
    }

    &.selected {
      background: #fff2f3;
      color: #ff0f23;
      font-weight: 600;
    }

    .opt-label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .check-icon {
      width: 14px;
      height: 14px;
      color: #ff0f23;
      flex-shrink: 0;
    }
  }

  .popover-empty {
    padding: 18px 10px;
    text-align: center;
    font-size: 12px;
    color: #9ca3af;
  }
}

.app-select-fade-enter-active,
.app-select-fade-leave-active {
  transition: opacity 0.14s ease, transform 0.14s ease;
}

.app-select-fade-enter-from,
.app-select-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
