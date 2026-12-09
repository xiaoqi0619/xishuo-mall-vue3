<template>
  <div class="pagination" v-if="totalPage > 0">
    <button type="button" :disabled="pageNo <= 1" @click="emit('getPageNo', pageNo - 1)">
      上一页
    </button>
    <button
      v-if="range.start > 1"
      type="button"
      :class="{ active: pageNo === 1 }"
      @click="emit('getPageNo', 1)"
    >1</button>
    <span class="dots" v-if="range.start > 2">...</span>

    <button
      v-for="page in pageNumbers"
      :key="page"
      type="button"
      :class="{ active: pageNo === page }"
      @click="emit('getPageNo', page)"
    >{{ page }}</button>

    <span class="dots" v-if="range.end < totalPage - 1">...</span>
    <button
      v-if="range.end < totalPage"
      type="button"
      :class="{ active: pageNo === totalPage }"
      @click="emit('getPageNo', totalPage)"
    >{{ totalPage }}</button>
    <button type="button" :disabled="pageNo >= totalPage" @click="emit('getPageNo', pageNo + 1)">
      下一页
    </button>

    <span class="total-badge">共 {{ total }} 条</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    pageNo: number;
    pageSize: number;
    total: number;
    continues?: number;
  }>(),
  {
    continues: 5,
  }
);

const emit = defineEmits<{
  getPageNo: [page: number];
}>();

const totalPage = computed(() => Math.ceil((props.total || 0) / Math.max(1, props.pageSize || 1)));

const range = computed(() => {
  const total = totalPage.value;
  let start = 1;
  let end = total;
  if (props.continues <= total) {
    const half = Math.floor(props.continues / 2);
    start = props.pageNo - half;
    end = props.pageNo + half;
    if (start < 1) {
      start = 1;
      end = props.continues;
    }
    if (end > total) {
      end = total;
      start = total - props.continues + 1;
    }
  }
  return { start, end };
});

const pageNumbers = computed(() => {
  const arr: number[] = [];
  for (let p = range.value.start; p <= range.value.end; p++) {
    if (p >= 1) arr.push(p);
  }
  return arr;
});
</script>

<style lang="less" scoped>
.pagination {
  margin-top: 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;

  button {
    min-width: 36px;
    height: 36px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid #e5e7ef;
    background: #ffffff;
    color: #505259;
    font-size: 13px;
    font-weight: 500;
    transition: all 0.16s ease;

    &:hover:not([disabled]):not(.active) {
      border-color: #ff0f23;
      color: #ff0f23;
    }

    &[disabled] {
      color: #c2c6d0;
      background: #f8f9fb;
      cursor: not-allowed;
    }

    &.active {
      background: #ff0f23;
      border-color: #ff0f23;
      color: #ffffff;
      font-weight: 700;
      cursor: default;
    }
  }

  .dots {
    color: #8c9099;
    padding: 0 4px;
  }

  .total-badge {
    margin-left: 12px;
    font-size: 13px;
    color: #8c9099;
  }
}
</style>
