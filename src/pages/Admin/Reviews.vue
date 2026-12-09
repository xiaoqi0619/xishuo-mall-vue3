<template>
  <div class="admin-reviews">
    <div class="toolbar-card">
      <div class="filters">
        <input
          v-model.trim="filters.keyword"
          type="text"
          class="search-input"
          aria-label="搜索评价"
          placeholder="搜索商品名称、买家昵称或评价内容"
          @keyup.enter="onSearch"
        />

        <div class="seg-tabs" role="group" aria-label="按星级筛选">
          <button
            v-for="tab in ratingTabs"
            :key="tab.value"
            type="button"
            :class="['seg-btn', { active: filters.rating === tab.value }]"
            @click="filters.rating = tab.value; onSearch()"
          >
            {{ tab.label }}
          </button>
        </div>

        <button type="button" class="btn-search" @click="onSearch">查询</button>
      </div>

      <div class="toolbar-right">
        <span class="notice-pill" :class="{ error: noticeType === 'error' }" v-if="notice">
          {{ notice }}
        </span>
        <span class="count-meta">共 {{ total }} 条用户评价</span>
      </div>
    </div>

    <div class="table-card">
      <div class="table-scroll">
        <table class="review-table">
          <thead>
            <tr>
              <th>评价商品</th>
              <th>评价用户</th>
              <th>评分 / 规格</th>
              <th>评价内容</th>
              <th>评价时间</th>
              <th class="col-ops">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rev in records" :key="rev.id">
              <td>
                <div class="prod-cell">
                  <img :src="rev.productImg" :alt="rev.productTitle" class="prod-thumb" />
                  <div class="prod-meta">
                    <strong :title="rev.productTitle">{{ rev.productTitle }}</strong>
                    <span>商品编号 {{ rev.skuId }}</span>
                  </div>
                </div>
              </td>
              <td>
                <div class="user-meta">
                  <strong>{{ rev.userName }}</strong>
                  <span v-if="rev.userId">用户编号 {{ rev.userId }}</span>
                </div>
              </td>
              <td>
                <div class="rate-cell">
                  <span class="stars" :class="{ low: rev.rating <= 2 }">
                    {{ '★'.repeat(rev.rating) }}{{ '☆'.repeat(5 - rev.rating) }}
                  </span>
                  <span class="spec-tag">{{ rev.spec }}</span>
                </div>
              </td>
              <td class="content-cell">{{ rev.content }}</td>
              <td class="time-cell">{{ formatTime(rev.createdAt) }}</td>
              <td class="col-ops">
                <button
                  type="button"
                  class="op-btn danger"
                  @click="pendingDelete = rev"
                >删除</button>
              </td>
            </tr>
            <tr v-if="!records.length">
              <td colspan="6" class="empty-cell">暂无匹配的真实用户评价</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        v-if="total > filters.pageSize"
        :pageNo="filters.pageNo"
        :pageSize="filters.pageSize"
        :total="total"
        :continues="5"
        @getPageNo="onPageChange"
      />
    </div>

    <ConfirmModal
      :visible="Boolean(pendingDelete)"
      title="删除评价"
      :message="
        pendingDelete
          ? `确定删除用户「${pendingDelete.userName}」对「${pendingDelete.productTitle}」发表的评价吗？删除后将无法恢复。`
          : ''
      "
      confirm-text="确定删除"
      cancel-text="取消"
      tone="danger"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useAdminStore } from '@/stores/admin';
import { useNotice } from '@/composables/useNotice';
import { formatDateTime as formatTime } from '@/utils/format';
import type { AdminReviewRecord } from '@/types/mall';

const adminStore = useAdminStore();
const { notice, noticeType, showNotice } = useNotice();

const filters = reactive({
  keyword: '',
  rating: 'all' as 'all' | 'good' | 'mid' | 'bad',
  pageNo: 1,
  pageSize: 12,
});

const ratingTabs: { value: 'all' | 'good' | 'mid' | 'bad'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'good', label: '好评 (4-5星)' },
  { value: 'mid', label: '中评 (3星)' },
  { value: 'bad', label: '差评 (1-2星)' },
];

const pendingDelete = ref<AdminReviewRecord | null>(null);

const records = computed(() => adminStore.reviewList?.records || []);
const total = computed(() => adminStore.reviewList?.total || 0);

function loadReviews(): void {
  adminStore.fetchReviews({ ...filters }).catch(() => {});
}

function onSearch(): void {
  filters.pageNo = 1;
  loadReviews();
}

function onPageChange(page: number): void {
  filters.pageNo = page;
  loadReviews();
}

async function confirmDelete(): Promise<void> {
  const target = pendingDelete.value;
  pendingDelete.value = null;
  if (!target) return;
  try {
    await adminStore.deleteReview(target.id);
    showNotice('已删除该条评价');
    if (records.value.length <= 1 && filters.pageNo > 1) {
      filters.pageNo -= 1;
    }
    loadReviews();
  } catch (err) {
    showNotice(err instanceof Error ? err.message : '删除失败', 'error');
  }
}

onMounted(() => {
  loadReviews();
});
</script>

<style lang="less" scoped>
.admin-reviews {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.toolbar-card {
  .filters .search-input {
    max-width: 260px;
  }

  .count-meta {
    font-size: 12px;
    color: #6b7280;
    font-variant-numeric: tabular-nums;
  }
}

.table-card {
  padding: 12px 16px 16px;
}

.review-table {
  width: 100%;
  min-width: 780px;
  border-collapse: collapse;

  th {
    text-align: left;
    padding: 10px;
    font-size: 11px;
    font-weight: 600;
    color: #6b7280;
    white-space: nowrap;
    border-bottom: 1px solid #eef0f4;
  }

  td {
    padding: 12px 10px;
    border-bottom: 1px solid #f3f4f8;
    font-size: 12px;
    color: #374151;
    vertical-align: middle;
  }

  tbody tr:hover td {
    background: #f9fafc;
  }

  .empty-cell {
    text-align: center;
    padding: 44px 10px;
    color: #9ca3af;
  }

  .prod-cell {
    display: flex;
    align-items: center;
    gap: 10px;
    max-width: 240px;

    .prod-thumb {
      width: 38px;
      height: 38px;
      border-radius: 6px;
      border: 1px solid #eceef3;
      background: #ffffff;
      padding: 2px;
      object-fit: contain;
      flex-shrink: 0;
    }

    .prod-meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;

      strong {
        font-size: 12px;
        font-weight: 600;
        color: #111827;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      span {
        font-size: 11px;
        color: #9ca3af;
        font-variant-numeric: tabular-nums;
      }
    }
  }

  .user-meta {
    display: flex;
    flex-direction: column;
    gap: 2px;
    white-space: nowrap;

    strong {
      font-size: 12px;
      font-weight: 600;
      color: #111827;
    }

    span {
      font-size: 11px;
      color: #9ca3af;
    }
  }

  .rate-cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    white-space: nowrap;

    .stars {
      color: #f59e0b;
      font-size: 12px;
      letter-spacing: 1px;

      &.low {
        color: #dc2626;
      }
    }

    .spec-tag {
      align-self: flex-start;
      padding: 1px 7px;
      border-radius: 4px;
      background: #f3f4f6;
      color: #4b5563;
      font-size: 11px;
    }
  }

  .content-cell {
    max-width: 320px;
    line-height: 1.55;
    color: #1f2937;
    word-break: break-word;
  }

  .time-cell {
    white-space: nowrap;
    font-size: 11px;
    color: #6b7280;
    font-variant-numeric: tabular-nums;
  }

  .col-ops {
    width: 72px;
    text-align: right;
  }
}
</style>
