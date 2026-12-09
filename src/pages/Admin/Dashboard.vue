<template>
  <div class="dashboard" v-if="overview">
    <!-- 日常待办提醒栏 + 经营时间范围筛选 -->
    <div class="todo-strip">
      <div class="todo-left">
        <span class="todo-greeting">{{ greetingText }}，{{ userStore.userName || '管理员' }}</span>
        <router-link
          to="/admin/orders?status=paid"
          class="todo-pill"
          :class="{ active: overview.kpis.pendingShipOrders > 0 }"
        >
          待发货订单 {{ overview.kpis.pendingShipOrders }} 笔
        </router-link>
        <router-link
          v-if="(overview.kpis.pendingRefundOrders || 0) > 0"
          to="/admin/orders?status=refund_pending"
          class="todo-pill refund"
        >
          待处理售后 {{ overview.kpis.pendingRefundOrders }} 笔
        </router-link>
        <router-link
          :to="overview.kpis.lowStockProducts > 0 ? '/admin/products?lowStock=1' : '/admin/products'"
          class="todo-pill"
          :class="{ warn: overview.kpis.lowStockProducts > 0 }"
        >
          {{ overview.kpis.lowStockProducts > 0 ? `库存紧张 ${overview.kpis.lowStockProducts} 款` : '商品库存充足' }}
        </router-link>
      </div>
      <div class="todo-right">
        <div class="range-tabs" role="group" aria-label="统计时间范围">
          <button
            v-for="opt in rangeOptions"
            :key="opt.value"
            type="button"
            :class="['range-btn', { active: activeRange === opt.value }]"
            @click="switchRange(opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
        <router-link to="/admin/orders" class="quick-link primary">处理订单</router-link>
      </div>
    </div>

    <!-- 核心经营指标 -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-head">
          <span class="kpi-label">{{ rangeLabel }}净成交额</span>
        </div>
        <strong class="kpi-value accent">¥{{ overview.kpis.totalRevenue.toLocaleString() }}</strong>
        <span class="kpi-sub">已剔除取消与退款 · 国补省 ¥{{ overview.kpis.totalSubsidySaved.toLocaleString() }}</span>
      </div>

      <div class="kpi-card">
        <div class="kpi-head">
          <span class="kpi-label">{{ rangeLabel }}订单数</span>
        </div>
        <strong class="kpi-value">{{ overview.kpis.totalOrders }}</strong>
        <span class="kpi-sub">
          待发货 {{ overview.kpis.pendingShipOrders }} · 待售后 {{ overview.kpis.pendingRefundOrders || 0 }}
        </span>
      </div>

      <div class="kpi-card">
        <div class="kpi-head">
          <span class="kpi-label">店铺商品</span>
        </div>
        <strong class="kpi-value">{{ overview.kpis.totalProducts }}</strong>
        <span class="kpi-sub">
          在售 {{ overview.kpis.onShelfProducts }} · 下架 {{ overview.kpis.offShelfProducts }} · 国补 {{ overview.kpis.subsidyProducts }}
        </span>
      </div>

      <div class="kpi-card">
        <div class="kpi-head">
          <span class="kpi-label">注册用户</span>
        </div>
        <strong class="kpi-value">{{ overview.kpis.totalUsers }}</strong>
        <router-link
          :to="overview.kpis.lowStockProducts > 0 ? '/admin/products?lowStock=1' : '/admin/products'"
          class="kpi-sub-link"
          :class="{ warn: overview.kpis.lowStockProducts > 0 }"
        >
          库存偏低 {{ overview.kpis.lowStockProducts }} 款 →
        </router-link>
      </div>
    </div>

    <!-- 中间两列统计区 -->
    <div class="panel-grid">
      <!-- 各分类商品统计 -->
      <section class="panel-card">
        <div class="panel-head">
          <h3>各分类商品统计</h3>
          <router-link to="/admin/products" class="head-link">查看全部 →</router-link>
        </div>
        <ul class="bar-list">
          <li v-for="cat in topCategories" :key="cat.categoryId" class="bar-row">
            <span class="bar-name">{{ cat.categoryName }}</span>
            <div class="bar-track">
              <div
                class="bar-fill"
                :style="{ width: `${Math.max(8, Math.round((cat.totalCount / maxCatCount) * 100))}%` }"
              ></div>
            </div>
            <span class="bar-stat">{{ cat.onShelfCount }}/{{ cat.totalCount }} 款</span>
            <span class="bar-avg">均价 ¥{{ cat.avgPrice }}</span>
          </li>
        </ul>
      </section>

      <!-- 订单概览与近期订单 -->
      <section class="panel-card">
        <div class="panel-head">
          <h3>订单概览与近期订单</h3>
          <router-link to="/admin/orders" class="head-link">全部订单 →</router-link>
        </div>

        <div class="status-pills">
          <div class="st-box paid">
            <span>待发货</span>
            <strong>{{ overview.statusCounts.paid }}</strong>
          </div>
          <div class="st-box shipped">
            <span>已发货</span>
            <strong>{{ overview.statusCounts.shipped }}</strong>
          </div>
          <div class="st-box completed">
            <span>已完成</span>
            <strong>{{ overview.statusCounts.completed }}</strong>
          </div>
          <div class="st-box refund" v-if="(overview.statusCounts.refund_pending || 0) + (overview.statusCounts.refunded || 0) > 0">
            <span>售后/已退</span>
            <strong>{{ (overview.statusCounts.refund_pending || 0) + (overview.statusCounts.refunded || 0) }}</strong>
          </div>
          <div class="st-box cancelled" v-else>
            <span>已取消</span>
            <strong>{{ overview.statusCounts.cancelled }}</strong>
          </div>
        </div>

        <div class="recent-wrap" v-if="overview.recentOrders.length">
          <table class="mini-table">
            <thead>
              <tr>
                <th>订单号</th>
                <th>买家</th>
                <th>实付金额</th>
                <th class="right">状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="o in overview.recentOrders" :key="o.orderNo">
                <td class="mono">{{ o.orderNo }}</td>
                <td class="buyer">{{ o.buyerName }}</td>
                <td class="price-cell">¥{{ o.totalPayable.toLocaleString() }}</td>
                <td class="right">
                  <span class="st-tag" :class="`st-${o.status}`">{{ statusText(o.status) }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="empty-note">暂无订单记录</p>
      </section>
    </div>

    <!-- 底部最近操作记录 -->
    <section class="panel-card" v-if="overview.recentAudits && overview.recentAudits.length">
      <div class="panel-head">
        <h3>最近操作记录</h3>
        <router-link to="/admin/audit-logs" class="head-link">查看全部 →</router-link>
      </div>
      <ul class="audit-mini-list">
        <li v-for="log in overview.recentAudits" :key="log.id" class="audit-mini-row">
          <span class="mod-pill" :class="`mod-${log.module}`">{{ moduleLabel(log.module) }}</span>
          <span class="audit-actor">{{ log.adminName }}</span>
          <span class="audit-detail">{{ log.detail }}</span>
          <span class="audit-time">{{ formatShortTime(log.createdAt) }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useAdminStore } from '@/stores/admin';
import { useUserStore } from '@/stores/user';
import {
  auditModuleLabel as moduleLabel,
  formatShortDateTime as formatShortTime,
  orderStatusLabel as statusText,
} from '@/utils/format';
import type { AdminDateRange } from '@/types/mall';

const adminStore = useAdminStore();
const userStore = useUserStore();
const overview = computed(() => adminStore.overview);
const activeRange = ref<AdminDateRange>('all');

const rangeOptions: { value: AdminDateRange; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'today', label: '今日' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
];

const rangeLabel = computed(() => {
  if (activeRange.value === 'today') return '今日';
  if (activeRange.value === '7d') return '近 7 天';
  if (activeRange.value === '30d') return '近 30 天';
  return '累计';
});

function switchRange(next: AdminDateRange): void {
  activeRange.value = next;
  adminStore.fetchOverview(next).catch(() => {});
}

const greetingText = computed(() => {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 12) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
});

const topCategories = computed(() => (overview.value?.categoryStats || []).slice(0, 10));
const maxCatCount = computed(() =>
  Math.max(1, ...topCategories.value.map((c) => c.totalCount))
);

onMounted(() => {
  adminStore.fetchOverview(activeRange.value).catch(() => {});
});
</script>

<style lang="less" scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.todo-strip {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;

  .todo-left {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 13px;

    .todo-greeting {
      color: #111827;
      font-weight: 600;
    }

    .todo-pill {
      padding: 3px 10px;
      border-radius: 5px;
      background: #f3f4f6;
      color: #4b5563;
      font-size: 12px;
      transition: all 0.14s ease;

      &.active {
        background: #eff6ff;
        color: #1677ff;
        font-weight: 500;
      }

      &.warn {
        background: #fffbeb;
        color: #b45309;
        font-weight: 500;
      }

      &.refund {
        background: #fff7ed;
        color: #c2410c;
        font-weight: 500;
      }

      &:hover {
        filter: brightness(0.96);
      }
    }
  }

  .todo-right {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;

    .range-tabs {
      display: inline-flex;
      padding: 2px;
      border-radius: 6px;
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      gap: 2px;

      .range-btn {
        height: 26px;
        padding: 0 10px;
        border: none;
        border-radius: 4px;
        background: transparent;
        color: #6b7280;
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;

        &.active {
          background: #ffffff;
          color: #111827;
          font-weight: 600;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
        }
      }
    }

    .quick-link {
      height: 30px;
      padding: 0 12px;
      border-radius: 6px;
      border: 1px solid #d1d5db;
      background: #ffffff;
      color: #374151;
      font-size: 12px;
      font-weight: 500;
      display: inline-flex;
      align-items: center;
      white-space: nowrap;
      transition: all 0.14s ease;

      &:hover {
        background: #f9fafb;
        color: #111827;
      }

      &.primary {
        border-color: #1677ff;
        background: #1677ff;
        color: #ffffff;

        &:hover {
          background: #0958d9;
          border-color: #0958d9;
        }
      }
    }
  }
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;

  .kpi-card {
    background: #ffffff;
    border-radius: 8px;
    padding: 16px 18px;
    border: 1px solid #e5e7eb;
    display: flex;
    flex-direction: column;
    gap: 8px;
    transition: border-color 0.16s ease;

    &:hover {
      border-color: #cbd5e1;
    }

    .kpi-head {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .kpi-label {
        font-size: 12px;
        color: #6b7280;
        font-weight: 500;
      }
    }

    .kpi-value {
      font-size: 24px;
      font-weight: 700;
      color: #111827;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
      line-height: 1.15;

      &.accent {
        color: #1677ff;
      }
    }

    .kpi-sub {
      font-size: 12px;
      color: #6b7280;
      font-variant-numeric: tabular-nums;
    }

    .kpi-sub-link {
      font-size: 12px;
      color: #6b7280;
      font-variant-numeric: tabular-nums;

      &.warn {
        color: #d97706;
        font-weight: 600;
      }

      &:hover {
        color: #1677ff;
      }
    }
  }
}

.panel-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
  gap: 14px;
}

.panel-card {
  background: #ffffff;
  border-radius: 8px;
  padding: 18px 20px;
  border: 1px solid #e5e7eb;
  min-width: 0;

  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    h3 {
      font-size: 14px;
      font-weight: 600;
      color: #111827;
    }

    .head-link {
      font-size: 12px;
      color: #6b7280;
      transition: color 0.14s ease;

      &:hover {
        color: #1677ff;
      }
    }
  }
}

.bar-list {
  display: flex;
  flex-direction: column;
  gap: 11px;

  .bar-row {
    display: grid;
    grid-template-columns: 74px 1fr 62px 74px;
    align-items: center;
    gap: 10px;
    font-size: 12px;

    .bar-name {
      color: #374151;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bar-track {
      height: 6px;
      border-radius: 999px;
      background: #eef0f5;
      overflow: hidden;

      .bar-fill {
        height: 100%;
        border-radius: 999px;
        background: #1677ff;
      }
    }

    .bar-stat {
      text-align: right;
      color: #111827;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }

    .bar-avg {
      text-align: right;
      color: #6b7280;
      font-variant-numeric: tabular-nums;
    }
  }
}

.status-pills {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 16px;

  .st-box {
    border-radius: 8px;
    padding: 10px 8px;
    text-align: center;
    background: #f8f9fb;
    border: 1px solid #e6e8ef;

    span {
      display: block;
      font-size: 11px;
      color: #6b7280;
    }

    strong {
      display: block;
      margin-top: 4px;
      font-size: 18px;
      font-weight: 700;
      color: #374151;
      font-variant-numeric: tabular-nums;
    }

    &.paid {
      background: #ecfdf5;
      border-color: #a7f3d0;
      strong { color: #047857; }
    }

    &.shipped {
      background: #fffbeb;
      border-color: #fde68a;
      strong { color: #b45309; }
    }

    &.completed {
      background: #eff6ff;
      border-color: #bfdbfe;
      strong { color: #1677ff; }
    }

    &.refund {
      background: #fff7ed;
      border-color: #fed7aa;
      strong { color: #c2410c; }
    }
  }
}

.recent-wrap {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.mini-table {
  width: 100%;
  min-width: 360px;
  font-size: 12px;
  border-collapse: collapse;

  th {
    text-align: left;
    padding: 8px 6px;
    color: #6b7280;
    font-weight: 500;
    white-space: nowrap;
    border-bottom: 1px solid #eef0f4;

    &.right {
      text-align: right;
    }
  }

  td {
    padding: 10px 6px;
    border-bottom: 1px solid #f3f4f8;
    color: #374151;
    white-space: nowrap;

    &.mono {
      font-family: inherit;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.01em;
      font-size: 11px;
      color: #6b7280;
    }

    &.buyer {
      color: #111827;
      font-weight: 500;
    }

    &.price-cell {
      font-weight: 600;
      color: #111827;
      font-variant-numeric: tabular-nums;
    }

    &.right {
      text-align: right;
    }
  }

  tbody tr:hover td {
    background: #f9fafc;
  }

  .st-tag {
    display: inline-block;
    padding: 2px 7px;
    border-radius: 5px;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;

    &.st-paid {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #047857;
    }

    &.st-shipped {
      background: #fffbeb;
      border: 1px solid #fde68a;
      color: #b45309;
    }

    &.st-completed {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1677ff;
    }

    &.st-refund_pending {
      background: #fff7ed;
      border: 1px solid #fed7aa;
      color: #c2410c;
    }

    &.st-refunded {
      background: #f5f3ff;
      border: 1px solid #ddd6fe;
      color: #6d28d9;
    }

    &.st-cancelled {
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      color: #6b7280;
    }
  }
}

.audit-mini-list {
  display: flex;
  flex-direction: column;

  .audit-mini-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 4px;
    border-bottom: 1px solid #f3f4f8;
    font-size: 12px;

    &:last-child {
      border-bottom: none;
    }

    .mod-pill {
      padding: 1px 7px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 0;

      &.mod-product {
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        color: #1677ff;
      }

      &.mod-order {
        background: #fffbeb;
        border: 1px solid #fde68a;
        color: #b45309;
      }

      &.mod-user {
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        color: #047857;
      }

      &.mod-review {
        background: #fdf2f8;
        border: 1px solid #fbcfe8;
        color: #be185d;
      }
    }

    .audit-actor {
      color: #111827;
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .audit-detail {
      flex: 1;
      min-width: 0;
      color: #4b5563;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .audit-time {
      color: #9ca3af;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      flex-shrink: 0;
    }
  }
}

.empty-note {
  padding: 28px 0;
  text-align: center;
  color: #9ca3af;
  font-size: 12px;
}

@media (max-width: 1120px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .panel-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .kpi-grid {
    grid-template-columns: 1fr;
  }

  .status-pills {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .bar-list .bar-row {
    grid-template-columns: 64px 1fr 54px;

    .bar-avg {
      display: none;
    }
  }
}
</style>
