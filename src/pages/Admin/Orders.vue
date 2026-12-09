<template>
  <div class="admin-orders">
    <div class="toolbar-card">
      <div class="status-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          :class="['tab-pill', { active: statusFilter === tab.value }]"
          @click="statusFilter = tab.value; onSearch()"
        >
          {{ tab.label }}
          <span
            v-if="tab.value === 'paid' && pendingShipCount > 0"
            class="tab-cnt"
          >{{ pendingShipCount }}</span>
          <span
            v-else-if="tab.value === 'refund_pending' && pendingRefundCount > 0"
            class="tab-cnt warn"
          >{{ pendingRefundCount }}</span>
        </button>
      </div>
      <div class="search-wrap">
        <span class="notice-pill" :class="{ error: noticeType === 'error' }" v-if="notice">{{ notice }}</span>
        <AdminSelect
          v-model="rangeFilter"
          :options="rangeOptions"
          aria-label="按下单时间筛选"
          @change="onSearch"
        />
        <input
          v-model.trim="keyword"
          type="text"
          aria-label="搜索订单号或买家"
          placeholder="订单号 / 买家 / 物流单号"
          @keyup.enter="onSearch"
        />
        <button type="button" class="btn-q" @click="onSearch">查询</button>
        <button type="button" class="btn-export" :disabled="exporting" @click="handleExportCsv">
          {{ exporting ? '导出中...' : '导出表格' }}
        </button>
      </div>
    </div>

    <div class="order-cards" v-if="adminStore.orders.length">
      <article v-for="order in adminStore.orders" :key="order.orderNo" class="order-card">
        <div class="order-top">
          <div class="meta">
            <strong class="mono">{{ order.orderNo }}</strong>
            <span>
              买家：{{ order.buyerName }}<template v-if="order.buyerPhone">（{{ order.buyerPhone }}）</template>
            </span>
            <span>{{ order.paymentMethod }}</span>
            <span class="mono-time">{{ formatTime(order.createdAt) }}</span>
          </div>
          <span class="st-badge" :class="`st-${order.status}`">{{ statusLabel(order.status) }}</span>
        </div>

        <!-- 物流单号追踪条 -->
        <div class="logistics-strip" v-if="order.logistics">
          <span class="log-tag">已发货</span>
          <strong>{{ order.logistics.carrier }}</strong>
          <span class="log-no">快递单号：{{ order.logistics.trackingNo }}</span>
          <span class="log-time">发货时间：{{ formatTime(order.logistics.shippedAt) }}</span>
          <span class="log-remark" v-if="order.logistics.shipRemark">· {{ order.logistics.shipRemark }}</span>
        </div>

        <!-- 买家售后退款申请条 -->
        <div
          class="refund-strip"
          v-if="order.refund && order.refund.status !== 'cancelled'"
          :class="`rs-${order.refund.status}`"
        >
          <span class="rs-tag">
            {{
              order.refund.status === 'pending'
                ? '待处理售后'
                : order.refund.status === 'approved'
                  ? '已同意退款'
                  : '已驳回售后'
            }}
          </span>
          <strong>原因：{{ order.refund.reason }}</strong>
          <span v-if="order.refund.description">· 买家说明：{{ order.refund.description }}</span>
          <span v-if="order.refund.adminNote" class="rs-note">· 处理备注：{{ order.refund.adminNote }}</span>
        </div>

        <div class="order-items">
          <div v-for="(it, idx) in order.items" :key="idx" class="item-chip">
            <div class="thumb-wrap">
              <img :src="it.imgUrl" :alt="it.skuName" />
            </div>
            <div class="it-info">
              <p>{{ it.skuName }}</p>
              <span>{{ it.specLabel }} · ¥{{ it.skuPrice }} × {{ it.skuNum }}</span>
            </div>
          </div>
        </div>

        <div class="order-foot">
          <span class="addr">
            收货：{{ order.address.receiver }} {{ order.address.phone }} · {{ order.address.region }} {{ order.address.detail }}
          </span>
          <div class="foot-right">
            <strong class="payable">实付 ¥{{ order.totalPayable.toLocaleString() }}.00</strong>
            <button
              v-if="order.status === 'paid'"
              type="button"
              class="btn-ship"
              @click="openShipModal(order)"
            >发货</button>
            <button
              v-if="order.status === 'shipped'"
              type="button"
              class="btn-done"
              @click="handleUpdateStatus(order.orderNo, 'completed')"
            >标记完成</button>
            <button
              v-if="order.status === 'paid'"
              type="button"
              class="btn-cancel"
              @click="pendingCancelOrder = order.orderNo"
            >取消订单</button>
            <template v-if="order.status === 'refund_pending'">
              <button
                type="button"
                class="btn-ship"
                @click="openRefundAudit(order, 'approve')"
              >同意退款</button>
              <button
                type="button"
                class="btn-cancel"
                @click="openRefundAudit(order, 'reject')"
              >驳回申请</button>
            </template>
          </div>
        </div>
      </article>

      <Pagination
        v-if="totalOrders > pageSize"
        :pageNo="pageNo"
        :pageSize="pageSize"
        :total="totalOrders"
        :continues="5"
        @getPageNo="onPageChange"
      />
    </div>

    <div v-else class="empty-card">暂无匹配订单</div>

    <!-- 售后退款审核弹窗 -->
    <Teleport to="body">
      <div
        v-if="refundAuditTarget"
        class="modal-mask"
        role="dialog"
        aria-modal="true"
        @click.self="refundAuditTarget = null"
      >
        <div class="modal-box audit-modal">
          <div class="modal-head">
            <div class="head-title">
              <h3>{{ refundDecision === 'approve' ? '同意售后退款' : '驳回售后申请' }}</h3>
            </div>
            <button type="button" class="close-btn" aria-label="关闭" @click="refundAuditTarget = null">×</button>
          </div>

          <form class="audit-form" @submit.prevent="confirmRefundAudit">
            <div class="summary-box">
              <p><strong>订单号：</strong>{{ refundAuditTarget.orderNo }}（实付 ¥{{ refundAuditTarget.totalPayable }}.00）</p>
              <p><strong>退款原因：</strong>{{ refundAuditTarget.refund?.reason || '—' }}</p>
              <p v-if="refundAuditTarget.refund?.description">
                <strong>买家说明：</strong>{{ refundAuditTarget.refund.description }}
              </p>
            </div>

            <p class="audit-tip">
              {{
                refundDecision === 'approve'
                  ? '确认同意后，订单将标记为「已退款」并自动退回对应商品库存。'
                  : '驳回后订单将恢复原状态，请填写原因以便买家知悉。'
              }}
            </p>

            <div class="a-field">
              <label for="audit-note">
                处理说明 {{ refundDecision === 'reject' ? '（必填）' : '（选填）' }}
              </label>
              <input
                id="audit-note"
                v-model.trim="refundAdminNote"
                maxlength="120"
                :placeholder="
                  refundDecision === 'approve'
                    ? '例如：已核实退货，款项原路退回'
                    : '请填写驳回原因，例如：定制拆封影响二次销售'
                "
              />
            </div>

            <p v-if="refundAuditError" class="form-err">{{ refundAuditError }}</p>

            <div class="modal-foot">
              <button type="button" class="btn-cancel" @click="refundAuditTarget = null">取消</button>
              <button type="submit" class="btn-submit" :class="{ danger: refundDecision === 'reject' }" :disabled="auditingRefund">
                {{ auditingRefund ? '提交中...' : refundDecision === 'approve' ? '确认同意退款' : '确认驳回' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ShipOrderModal
      :visible="Boolean(shippingOrder)"
      :order="shippingOrder"
      :submitting="shipping"
      :serverError="shipError"
      @close="closeShipModal"
      @confirm="confirmShipOrder"
    />

    <ConfirmModal
      :visible="Boolean(pendingCancelOrder)"
      title="取消订单"
      :message="`确定取消订单 ${pendingCancelOrder} 吗？取消后商品库存会自动退回，且无法恢复。`"
      confirm-text="确定取消"
      cancel-text="返回"
      tone="danger"
      @cancel="pendingCancelOrder = ''"
      @confirm="confirmCancelOrder"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useAdminStore } from '@/stores/admin';
import { useNotice } from '@/composables/useNotice';
import { formatDateTime as formatTime, orderStatusLabel as statusLabel } from '@/utils/format';
import AdminSelect from './AdminSelect.vue';
import ShipOrderModal from './ShipOrderModal.vue';
import type { AdminDateRange, AdminOrderRecord, OrderStatus } from '@/types/mall';

const route = useRoute();
const adminStore = useAdminStore();
const statusFilter = ref('all');
const rangeFilter = ref<AdminDateRange>('all');
const keyword = ref('');
const pageNo = ref(1);
const pageSize = 10;
const shippingOrder = ref<AdminOrderRecord | null>(null);
const shipping = ref(false);
const shipError = ref('');
const exporting = ref(false);
const pendingCancelOrder = ref('');

const refundAuditTarget = ref<AdminOrderRecord | null>(null);
const refundDecision = ref<'approve' | 'reject'>('approve');
const refundAdminNote = ref('');
const refundAuditError = ref('');
const auditingRefund = ref(false);

const { notice, noticeType, showNotice } = useNotice();

const totalOrders = computed(() => adminStore.orderList?.total ?? adminStore.orders.length);
const pendingShipCount = computed(() => adminStore.orderList?.pendingShipCount ?? 0);
const pendingRefundCount = computed(() => adminStore.orderList?.pendingRefundCount ?? 0);

const rangeOptions = [
  { label: '全部时间', value: 'all' },
  { label: '今日订单', value: 'today' },
  { label: '近 7 天', value: '7d' },
  { label: '近 30 天', value: '30d' },
];

function openShipModal(order: AdminOrderRecord): void {
  shipError.value = '';
  shippingOrder.value = order;
}

function closeShipModal(): void {
  shipError.value = '';
  shippingOrder.value = null;
}

const tabs = [
  { value: 'all', label: '全部' },
  { value: 'paid', label: '待发货' },
  { value: 'shipped', label: '已发货' },
  { value: 'refund_pending', label: '待售后' },
  { value: 'completed', label: '已完成' },
  { value: 'refunded', label: '已退款' },
  { value: 'cancelled', label: '已取消' },
];

function loadOrders(): void {
  adminStore
    .fetchOrders({
      status: statusFilter.value,
      keyword: keyword.value,
      range: rangeFilter.value,
      pageNo: pageNo.value,
      pageSize,
    })
    .catch(() => {});
}

function onSearch(): void {
  pageNo.value = 1;
  loadOrders();
}

function onPageChange(next: number): void {
  pageNo.value = next;
  loadOrders();
}

function openRefundAudit(order: AdminOrderRecord, decision: 'approve' | 'reject'): void {
  refundAuditTarget.value = order;
  refundDecision.value = decision;
  refundAdminNote.value = '';
  refundAuditError.value = '';
}

async function confirmRefundAudit(): Promise<void> {
  const target = refundAuditTarget.value;
  if (!target || auditingRefund.value) return;
  if (refundDecision.value === 'reject' && !refundAdminNote.value.trim()) {
    refundAuditError.value = '驳回售后申请时请填写原因说明';
    return;
  }
  auditingRefund.value = true;
  refundAuditError.value = '';
  try {
    await adminStore.resolveOrderRefund(
      target.orderNo,
      refundDecision.value,
      refundAdminNote.value.trim()
    );
    refundAuditTarget.value = null;
    showNotice(
      refundDecision.value === 'approve'
        ? `已同意订单 ${target.orderNo} 退款，库存已退回`
        : `已驳回订单 ${target.orderNo} 的售后申请`
    );
    loadOrders();
  } catch (err) {
    refundAuditError.value = err instanceof Error ? err.message : '审核操作失败';
  } finally {
    auditingRefund.value = false;
  }
}

async function confirmShipOrder(payload: {
  carrier: string;
  trackingNo: string;
  shipRemark: string;
}): Promise<void> {
  const target = shippingOrder.value;
  if (!target) return;
  shipping.value = true;
  shipError.value = '';
  try {
    await adminStore.updateOrderStatus(target.orderNo, 'shipped', payload);
    shippingOrder.value = null;
    showNotice(`已发货：${payload.carrier} ${payload.trackingNo}`);
    loadOrders();
  } catch (err) {
    shipError.value = err instanceof Error ? err.message : '发货失败，请检查快递单号';
  } finally {
    shipping.value = false;
  }
}

async function handleUpdateStatus(orderNo: string, status: OrderStatus): Promise<void> {
  await adminStore.updateOrderStatus(orderNo, status).catch(() => {});
  if (status === 'completed') showNotice(`订单 ${orderNo} 已标记完成`);
  if (status === 'cancelled') showNotice(`订单 ${orderNo} 已取消，库存已退回`);
  loadOrders();
}

async function confirmCancelOrder(): Promise<void> {
  const orderNo = pendingCancelOrder.value;
  pendingCancelOrder.value = '';
  if (!orderNo) return;
  await handleUpdateStatus(orderNo, 'cancelled');
}

async function handleExportCsv(): Promise<void> {
  exporting.value = true;
  try {
    await adminStore.exportOrdersCsv({
      status: statusFilter.value,
      keyword: keyword.value,
      range: rangeFilter.value,
    });
    showNotice('订单表格已导出');
  } finally {
    exporting.value = false;
  }
}

watch(
  () => route.query.status,
  (qStatus) => {
    if (typeof qStatus === 'string' && qStatus) {
      statusFilter.value = qStatus;
      pageNo.value = 1;
      loadOrders();
    }
  }
);

onMounted(() => {
  if (typeof route.query.status === 'string' && route.query.status) {
    statusFilter.value = route.query.status;
  }
  loadOrders();
});
</script>

<style lang="less" scoped>
.admin-orders {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.toolbar-card {
  .status-tabs {
    display: inline-flex;
    flex-wrap: wrap;
    padding: 2px;
    border-radius: 7px;
    background: #f3f4f6;
    border: 1px solid #e5e7eb;
    gap: 2px;

    .tab-pill {
      height: 26px;
      padding: 0 11px;
      border-radius: 5px;
      border: none;
      background: transparent;
      color: #6b7280;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 0;

      &:hover:not(.active) {
        color: #111827;
      }

      &.active {
        background: #ffffff;
        color: #111827;
        font-weight: 600;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }

      .tab-cnt {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 16px;
        height: 15px;
        margin-left: 4px;
        padding: 0 4px;
        border-radius: 8px;
        background: #eff6ff;
        color: #1677ff;
        font-size: 10px;
        font-weight: 600;

        &.warn {
          background: #fff7ed;
          color: #c2410c;
        }
      }
    }
  }

  .search-wrap {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    flex: 1 1 280px;
    justify-content: flex-end;
    min-width: 0;

    input {
      height: 32px;
      flex: 1 1 170px;
      max-width: 220px;
      min-width: 130px;
      padding: 0 11px;
      border-radius: 7px;
      border: 1px solid #dcdfe6;
      background: #ffffff;
      color: #111827;
      font-family: inherit;
      font-size: 12px;
      outline: none;

      &::placeholder {
        color: #9ca3af;
      }

      &:focus {
        border-color: #1677ff;
        box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.14);
      }
    }

    .btn-q,
    .btn-export {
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
      flex-shrink: 0;

      &:hover:not(:disabled) {
        background: #f9fafb;
        color: #111827;
      }
    }

    .btn-export {
      border-color: #bfdbfe;
      background: #eff6ff;
      color: #1677ff;

      &:hover:not(:disabled) {
        background: #dbeafe;
      }
    }
  }
}

.order-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;

  .order-card {
    background: #ffffff;
    border-radius: 10px;
    padding: 14px 18px;
    border: 1px solid #e6e8ef;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    min-width: 0;

    .order-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding-bottom: 10px;
      border-bottom: 1px solid #f0f1f5;

      .meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        font-size: 12px;
        color: #6b7280;

        .mono {
          font-variant-numeric: tabular-nums;
          color: #111827;
          font-weight: 600;
        }

        .mono-time {
          font-variant-numeric: tabular-nums;
          font-size: 11px;
          color: #9ca3af;
        }
      }

      .st-badge {
        padding: 2px 8px;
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

    .refund-strip {
      margin-top: 10px;
      padding: 8px 12px;
      border-radius: 6px;
      background: #fff7ed;
      border: 1px solid #fed7aa;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 12px;
      color: #9a3412;

      .rs-tag {
        padding: 1px 6px;
        border-radius: 4px;
        background: #ea580c;
        color: #ffffff;
        font-size: 11px;
        font-weight: 500;
      }

      &.rs-approved {
        background: #f5f3ff;
        border-color: #ddd6fe;
        color: #5b21b6;

        .rs-tag {
          background: #7c3aed;
        }
      }

      &.rs-rejected {
        background: #fef2f2;
        border-color: #fecaca;
        color: #991b1b;

        .rs-tag {
          background: #dc2626;
        }
      }

      .rs-note {
        font-weight: 500;
      }
    }

    .logistics-strip {
      margin-top: 10px;
      padding: 8px 12px;
      border-radius: 6px;
      background: #f5f9ff;
      border: 1px solid #dbeafe;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 12px;
      color: #1d4ed8;

      .log-tag {
        padding: 1px 6px;
        border-radius: 4px;
        background: #dbeafe;
        color: #1d4ed8;
        font-size: 11px;
        font-weight: 500;
      }

      strong {
        color: #111827;
      }

      .log-no {
        font-variant-numeric: tabular-nums;
      }

      .log-time,
      .log-remark {
        color: #6b7280;
        font-size: 11px;
      }
    }

    .order-items {
      padding: 12px 0;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;

      .item-chip {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 7px 10px;
        border-radius: 8px;
        background: #f8f9fb;
        border: 1px solid #eef0f4;
        max-width: 100%;
        flex: 0 1 340px;
        min-width: 0;

        .thumb-wrap {
          width: 40px;
          height: 40px;
          border-radius: 6px;
          background: #ffffff;
          border: 1px solid #eceef3;
          padding: 2px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;

          img {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }
        }

        .it-info {
          min-width: 0;

          p {
            font-size: 12px;
            font-weight: 500;
            color: #111827;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          span {
            font-size: 11px;
            color: #6b7280;
            font-variant-numeric: tabular-nums;
          }
        }
      }
    }

    .order-foot {
      padding-top: 10px;
      border-top: 1px solid #f0f1f5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;

      .addr {
        font-size: 12px;
        color: #6b7280;
      }

      .foot-right {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        margin-left: auto;

        .payable {
          font-size: 14px;
          font-weight: 700;
          color: #111827;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
          margin-right: 6px;
        }

        .btn-ship,
        .btn-done {
          height: 28px;
          padding: 0 12px;
          border: none;
          border-radius: 6px;
          color: #ffffff;
          font-family: inherit;
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .btn-ship {
          background: #1677ff;

          &:hover {
            background: #0958d9;
          }
        }

        .btn-done {
          background: #059669;

          &:hover {
            background: #047857;
          }
        }

        .btn-cancel {
          height: 28px;
          padding: 0 10px;
          border-radius: 6px;
          border: 1px solid #dcdfe6;
          background: #ffffff;
          color: #4b5563;
          font-family: inherit;
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          flex-shrink: 0;

          &:hover {
            border-color: #fecaca;
            background: #fef2f2;
            color: #dc2626;
          }
        }
      }
    }
  }
}

.empty-card {
  background: #ffffff;
  border: 1px solid #e6e8ef;
  border-radius: 10px;
  padding: 52px 20px;
  text-align: center;
  color: #9ca3af;
  font-size: 12px;
}

.audit-modal {
  max-width: 440px;

  .audit-form {
    padding: 16px 20px 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;

    .summary-box {
      padding: 10px 12px;
      border-radius: 7px;
      background: #f8f9fb;
      border: 1px solid #eef0f4;
      font-size: 12px;
      color: #374151;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .audit-tip {
      font-size: 12px;
      color: #6b7280;
      line-height: 1.5;
    }

    .a-field {
      display: flex;
      flex-direction: column;
      gap: 6px;

      label {
        font-size: 12px;
        font-weight: 500;
        color: #374151;
      }

      input {
        height: 34px;
        padding: 0 11px;
        border-radius: 7px;
        border: 1px solid #dcdfe6;
        font-family: inherit;
        font-size: 12px;
        outline: none;

        &:focus {
          border-color: #1677ff;
        }
      }
    }

    .btn-submit.danger {
      background: #dc2626;
      border-color: #dc2626;
    }
  }
}
</style>
