<template>
  <div class="admin-audit">
    <div class="toolbar-card">
      <div class="filters">
        <input
          v-model.trim="filters.keyword"
          type="text"
          class="search-input"
          aria-label="搜索操作记录"
          placeholder="搜索操作人、商品名称或订单号"
          @keyup.enter="onSearch"
        />

        <div class="seg-tabs" role="group" aria-label="按类型筛选">
          <button
            v-for="tab in moduleTabs"
            :key="tab.value"
            type="button"
            :class="['seg-btn', { active: filters.module === tab.value }]"
            @click="filters.module = tab.value; onSearch()"
          >
            {{ tab.label }}
          </button>
        </div>

        <button type="button" class="btn-search" @click="onSearch">查询</button>
      </div>

      <div class="toolbar-right">
        <span class="count-meta">共 {{ total }} 条记录</span>
        <button type="button" class="btn-refresh" @click="loadLogs">刷新</button>
      </div>
    </div>

    <div class="table-card">
      <div class="table-scroll">
        <table class="audit-table">
          <thead>
            <tr>
              <th>操作时间</th>
              <th>操作人</th>
              <th>操作类型</th>
              <th>操作对象</th>
              <th>具体内容</th>
              <th class="col-snap">明细</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="log in records" :key="log.id">
              <tr>
                <td class="time-cell">{{ formatTime(log.createdAt) }}</td>
                <td class="actor-cell">{{ log.adminName }}</td>
                <td>
                  <div class="tag-pair">
                    <span class="mod-pill" :class="`mod-${log.module}`">{{ moduleLabel(log.module) }}</span>
                    <span class="act-pill">{{ actionLabel(log.action) }}</span>
                  </div>
                </td>
                <td class="target-cell">
                  <strong>{{ log.targetName || '—' }}</strong>
                  <span v-if="formatTargetMeta(log)">{{ formatTargetMeta(log) }}</span>
                </td>
                <td class="detail-cell">{{ log.detail }}</td>
                <td class="col-snap">
                  <button
                    v-if="hasReadableDetails(log.before) || hasReadableDetails(log.after)"
                    type="button"
                    class="snap-btn"
                    @click="toggleExpand(log.id)"
                  >
                    {{ expandedId === log.id ? '收起' : '查看详情' }}
                  </button>
                  <span v-else class="muted">—</span>
                </td>
              </tr>
              <tr v-if="expandedId === log.id" class="diff-row">
                <td colspan="6">
                  <div class="diff-grid">
                    <div class="diff-box" v-if="hasReadableDetails(log.before)">
                      <span class="diff-label before">修改前</span>
                      <dl class="kv-list">
                        <div v-for="row in formatSnapshot(log.before)" :key="row.label" class="kv-item">
                          <dt>{{ row.label }}</dt>
                          <dd>{{ row.value }}</dd>
                        </div>
                      </dl>
                    </div>
                    <div class="diff-box" v-if="hasReadableDetails(log.after)">
                      <span class="diff-label after">修改后</span>
                      <dl class="kv-list">
                        <div v-for="row in formatSnapshot(log.after)" :key="row.label" class="kv-item">
                          <dt>{{ row.label }}</dt>
                          <dd>{{ row.value }}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </td>
              </tr>
            </template>

            <tr v-if="!records.length">
              <td colspan="6" class="empty-cell">暂无操作记录</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        v-if="total > 0"
        :pageNo="filters.pageNo"
        :pageSize="filters.pageSize"
        :total="total"
        :continues="5"
        @getPageNo="onPageChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useAdminStore } from '@/stores/admin';
import { auditModuleLabel as moduleLabel, formatDateTime } from '@/utils/format';

const adminStore = useAdminStore();

const filters = reactive({
  module: 'all',
  keyword: '',
  pageNo: 1,
  pageSize: 15,
});

const expandedId = ref<number | null>(null);

const moduleTabs = [
  { value: 'all', label: '全部' },
  { value: 'product', label: '商品' },
  { value: 'order', label: '订单' },
  { value: 'user', label: '用户' },
  { value: 'review', label: '评价' },
];

const records = computed(() => adminStore.auditLogs?.records || []);
const total = computed(() => adminStore.auditLogs?.total || 0);

const actionLabels: Record<string, string> = {
  create: '新增',
  update: '修改',
  delete: '删除',
  on_shelf: '上架',
  off_shelf: '下架',
  batch_status: '批量上下架',
  restock: '补货/调库存',
  upload_image: '上传图片',
  ship: '订单发货',
  complete: '标记完成',
  cancel: '取消订单',
  refund_approve: '同意退款',
  refund_reject: '驳回售后',
  export_csv: '导出表格',
  disable: '禁用账号',
  enable: '启用账号',
};

const statusMap: Record<string, string> = {
  on: '已上架',
  off: '已下架',
  paid: '待发货',
  shipped: '已发货',
  completed: '已完成',
  refund_pending: '待处理售后',
  refunded: '已退款',
  cancelled: '已取消',
  active: '正常',
  disabled: '已禁用',
  all: '全部',
};

const roleMap: Record<string, string> = {
  admin: '管理员',
  user: '普通用户',
};

function actionLabel(a: string): string {
  return actionLabels[a] || a;
}

function formatTargetMeta(log: { action: string; targetId: string; targetName: string }): string {
  const tid = String(log.targetId || '').trim();
  const tname = String(log.targetName || '').trim();
  if (!tid || tid === tname) return '';
  if (log.action === 'export_csv' || log.action === 'upload_image') return '';
  if (log.action === 'batch_status') {
    const ids = tid.split(',').map((s) => s.trim()).filter(Boolean);
    if (!ids.length) return '';
    return ids.length > 4 ? `编号 ${ids.slice(0, 4).join('、')} 等 ${ids.length} 项` : `编号 ${ids.join('、')}`;
  }
  return `编号 ${tid}`;
}

const formatTime = (iso: string): string => formatDateTime(iso, true);

interface ReadablePair {
  label: string;
  value: string;
}

function formatSnapshot(snap: unknown): ReadablePair[] {
  if (!snap || typeof snap !== 'object') return [];
  const obj = snap as Record<string, unknown>;
  const rows: ReadablePair[] = [];

  for (const [key, raw] of Object.entries(obj)) {
    if (raw === null || raw === undefined || raw === '') continue;

    if (key === 'price') {
      rows.push({ label: '售价', value: `¥${Number(raw).toLocaleString()}` });
    } else if (key === 'stock') {
      rows.push({ label: '库存', value: `${raw} 件` });
    } else if (key === 'status') {
      const s = String(raw);
      rows.push({ label: '状态', value: statusMap[s] || s });
    } else if (key === 'tmName') {
      rows.push({ label: '品牌', value: String(raw) });
    } else if (key === 'phone') {
      rows.push({ label: '登录账号', value: String(raw) });
    } else if (key === 'name' || key === 'userName') {
      rows.push({ label: '用户昵称', value: String(raw) });
    } else if (key === 'rating') {
      rows.push({ label: '评价星级', value: String(raw) });
    } else if (key === 'content') {
      rows.push({ label: '评价内容', value: String(raw) });
    } else if (key === 'role') {
      const r = String(raw);
      rows.push({ label: '账号类型', value: roleMap[r] || r });
    } else if (key === 'count') {
      rows.push({ label: '数量', value: `${raw} 条` });
    } else if (key === 'ids' && Array.isArray(raw)) {
      rows.push({ label: '商品编号', value: raw.join('、') });
    } else if (key === 'size') {
      rows.push({ label: '文件大小', value: `${Math.max(1, Math.round(Number(raw) / 1024))} KB` });
    } else if (key === 'url') {
      rows.push({ label: '图片地址', value: String(raw) });
    } else if (key === 'logistics' && typeof raw === 'object') {
      const logi = raw as Record<string, unknown>;
      if (logi.carrier) rows.push({ label: '快递公司', value: String(logi.carrier) });
      if (logi.trackingNo) rows.push({ label: '快递单号', value: String(logi.trackingNo) });
      if (logi.shipRemark) rows.push({ label: '发货备注', value: String(logi.shipRemark) });
    } else if (key === 'restoredStock' && Array.isArray(raw)) {
      const sum = raw.reduce((acc, item) => acc + Number((item as { qty?: number }).qty || 0), 0);
      rows.push({ label: '退回库存', value: `+${sum} 件` });
    } else {
      rows.push({ label: key, value: typeof raw === 'object' ? JSON.stringify(raw) : String(raw) });
    }
  }
  return rows;
}

function hasReadableDetails(snap: unknown): boolean {
  return formatSnapshot(snap).length > 0;
}

function toggleExpand(id: number): void {
  expandedId.value = expandedId.value === id ? null : id;
}

function loadLogs(): void {
  adminStore.fetchAuditLogs({ ...filters }).catch(() => {});
}

function onSearch(): void {
  filters.pageNo = 1;
  expandedId.value = null;
  loadLogs();
}

function onPageChange(page: number): void {
  filters.pageNo = page;
  expandedId.value = null;
  loadLogs();
}

onMounted(() => {
  loadLogs();
});
</script>

<style lang="less" scoped>
.admin-audit {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.toolbar-card {
  .filters .search-input {
    max-width: 260px;
  }

  .toolbar-right {
    gap: 10px;

    .count-meta {
      font-size: 12px;
      color: #6b7280;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .btn-refresh {
      height: 32px;
      padding: 0 12px;
      border-radius: 6px;
      border: 1px solid #d1d5db;
      background: #ffffff;
      color: #374151;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;

      &:hover {
        background: #f9fafb;
        color: #111827;
      }
    }
  }
}

.table-card {
  padding: 6px 16px 16px;
}

.audit-table {
  width: 100%;
  min-width: 780px;
  border-collapse: collapse;

  th {
    text-align: left;
    padding: 11px 10px;
    font-size: 12px;
    font-weight: 600;
    color: #6b7280;
    white-space: nowrap;
    border-bottom: 1px solid #eef0f4;
  }

  td {
    padding: 11px 10px;
    border-bottom: 1px solid #f3f4f8;
    font-size: 12px;
    color: #374151;
    vertical-align: middle;
  }

  tbody tr:hover td {
    background: #f9fafc;
  }

  .time-cell {
    color: #6b7280;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .actor-cell {
    white-space: nowrap;
    color: #111827;
    font-weight: 500;
  }

  .tag-pair {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    white-space: nowrap;

    .mod-pill {
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;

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

    .act-pill {
      padding: 2px 7px;
      border-radius: 4px;
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      color: #4b5563;
      font-size: 11px;
    }
  }

  .target-cell {
    max-width: 210px;

    strong {
      display: block;
      color: #111827;
      font-weight: 500;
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

  .detail-cell {
    color: #4b5563;
    line-height: 1.5;
  }

  .col-snap {
    text-align: right;
    white-space: nowrap;
  }

  .snap-btn {
    height: 24px;
    padding: 0 9px;
    border-radius: 4px;
    border: 1px solid #bfdbfe;
    background: #eff6ff;
    color: #1677ff;
    font-family: inherit;
    font-size: 11px;
    font-weight: 500;

    &:hover {
      background: #dbeafe;
    }
  }

  .muted {
    color: #9ca3af;
  }

  .empty-cell {
    text-align: center;
    padding: 44px 10px;
    color: #9ca3af;
  }

  .diff-row td {
    background: #f8f9fb;
    padding: 12px 14px;
  }

  .diff-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 10px;

    .diff-box {
      border-radius: 6px;
      border: 1px solid #e5e7eb;
      background: #ffffff;
      padding: 10px 14px;

      .diff-label {
        display: inline-block;
        margin-bottom: 8px;
        padding: 1px 7px;
        border-radius: 4px;
        font-size: 11px;
        font-weight: 500;

        &.before {
          background: #fef2f2;
          color: #dc2626;
        }

        &.after {
          background: #ecfdf5;
          color: #047857;
        }
      }

      .kv-list {
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: 5px;

        .kv-item {
          display: flex;
          align-items: baseline;
          gap: 10px;
          font-size: 12px;
          line-height: 1.5;

          dt {
            color: #6b7280;
            min-width: 68px;
            flex-shrink: 0;
          }

          dd {
            margin: 0;
            color: #111827;
            font-weight: 500;
            word-break: break-all;
          }
        }
      }
    }
  }
}
</style>
