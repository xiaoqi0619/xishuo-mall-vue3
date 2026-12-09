<template>
  <div class="orders-page py-container">
    <div class="orders-head">
      <div class="title-wrap">
        <span class="bar"></span>
        <h2>我的订单</h2>
      </div>
      <div class="status-tabs" role="tablist">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          role="tab"
          :aria-selected="activeStatus === tab.value"
          :class="['tab-pill', { active: activeStatus === tab.value }]"
          @click="activeStatus = tab.value; pageNo = 1"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <div class="success-banner" v-if="highlightOrderNo">
      <span>✓ 订单 {{ highlightOrderNo }} 已提交并支付成功，商家将尽快安排发货。</span>
    </div>

    <div class="order-list" v-if="pagedOrders.length > 0">
      <article
        v-for="order in pagedOrders"
        :key="order.orderNo"
        class="order-card"
        :class="{ highlight: order.orderNo === highlightOrderNo }"
      >
        <div class="order-top">
          <div class="order-meta">
            <strong>订单号：{{ order.orderNo }}</strong>
            <span>{{ formatTime(order.createdAt) }}</span>
            <span>{{ order.paymentMethod }}</span>
          </div>
          <span class="status-badge" :class="`status-${order.status}`">
            {{ statusLabel(order.status) }}
          </span>
        </div>

        <!-- 商家发货物流追踪条 -->
        <div class="logistics-banner" v-if="order.logistics">
          <span class="log-badge">物流配送</span>
          <strong>{{ order.logistics.carrier }}</strong>
          <span class="log-tracking">运单号：{{ order.logistics.trackingNo }}</span>
          <button
            type="button"
            class="copy-btn"
            @click="copyTracking(order.logistics.trackingNo)"
          >
            {{ copiedTracking === order.logistics.trackingNo ? '已复制' : '复制单号' }}
          </button>
          <span class="log-time">发货时间：{{ formatTime(order.logistics.shippedAt) }}</span>
          <span class="log-remark" v-if="order.logistics.shipRemark">· {{ order.logistics.shipRemark }}</span>
        </div>

        <!-- 售后处理进度条 -->
        <div
          class="refund-banner"
          v-if="order.refund && order.refund.status !== 'cancelled'"
          :class="`refund-${order.refund.status}`"
        >
          <span class="ref-tag">
            {{
              order.refund.status === 'pending'
                ? '售后审核中'
                : order.refund.status === 'approved'
                  ? '已同意退款'
                  : '售后已驳回'
            }}
          </span>
          <span>原因：{{ order.refund.reason }}</span>
          <span v-if="order.refund.description">· 补充：{{ order.refund.description }}</span>
          <span v-if="order.refund.adminNote" class="ref-note">
            · 商家说明：{{ order.refund.adminNote }}
          </span>
        </div>

        <ul class="item-rows">
          <li v-for="(item, idx) in order.items" :key="`${order.orderNo}-${idx}`" class="item-row">
            <router-link :to="`/detail/${item.skuId}`" class="item-thumb">
              <img :src="item.imgUrl" :alt="item.skuName" loading="lazy" />
            </router-link>
            <div class="item-main">
              <router-link :to="`/detail/${item.skuId}`" class="item-name">
                {{ item.skuName }}
              </router-link>
              <div class="item-chips">
                <span class="spec-chip" v-if="item.specLabel">{{ item.specLabel }}</span>
                <span class="jd-tag jd-tag--subsidy" v-if="item.subsidyEligible">
                  国补 -¥{{ item.subsidyAmount }}
                </span>
                <span class="jd-tag jd-tag--flash" v-else-if="item.isFlashSale">
                  {{ item.flashDiscountText }}
                </span>
              </div>
            </div>
            <div class="item-right">
              <span class="unit">¥{{ item.skuPrice }}.00 × {{ item.skuNum }}</span>
            </div>
          </li>
        </ul>

        <div class="order-foot">
          <div class="addr-text">
            收货人：{{ order.address.receiver }}（{{ order.address.phone }}） · {{ order.address.region }} {{ order.address.detail }}
          </div>
          <div class="foot-right">
            <span class="saved" v-if="order.totalDiscount > 0">已省 ¥{{ order.totalDiscount }}</span>
            <span class="paid-sum">实付 <strong>¥{{ order.totalPayable }}.00</strong></span>
            <div
              class="order-actions"
              v-if="
                order.status === 'paid' ||
                order.status === 'shipped' ||
                order.status === 'completed' ||
                order.status === 'refund_pending'
              "
            >
              <button
                v-if="order.status === 'paid'"
                type="button"
                class="btn-outline"
                @click="askAction(order.orderNo, 'cancelled')"
              >取消订单</button>
              <button
                v-if="order.status === 'shipped' || order.status === 'completed'"
                type="button"
                class="btn-outline"
                @click="openRefundModal(order)"
              >申请售后</button>
              <button
                v-if="order.status === 'shipped'"
                type="button"
                class="btn-primary"
                @click="askAction(order.orderNo, 'completed')"
              >确认收货</button>
              <router-link
                v-if="order.status === 'completed' && order.items[0]"
                :to="{ path: `/detail/${order.items[0].skuId}`, query: { tab: 'reviews' } }"
                class="btn-outline link-btn"
              >去评价</router-link>
              <button
                v-if="order.status === 'refund_pending'"
                type="button"
                class="btn-outline"
                @click="pendingCancelRefundNo = order.orderNo"
              >撤销售后</button>
            </div>
          </div>
        </div>
      </article>

      <Pagination
        v-if="filteredOrders.length > pageSize"
        :pageNo="pageNo"
        :pageSize="pageSize"
        :total="filteredOrders.length"
        :continues="5"
        @getPageNo="onPageChange"
      />
    </div>

    <div class="empty-orders" v-else-if="!orderStore.loading">
      <p>暂无订单记录</p>
      <router-link to="/search" class="shop-link">去逛逛好物 ›</router-link>
    </div>

    <!-- 申请退货退款弹窗 -->
    <Teleport to="body">
      <div
        v-if="refundTarget"
        class="refund-modal-mask"
        role="dialog"
        aria-modal="true"
        @click.self="refundTarget = null"
      >
        <div class="refund-modal-box">
          <div class="rm-head">
            <h3>申请售后退货退款</h3>
            <button type="button" class="rm-close" aria-label="关闭" @click="refundTarget = null">×</button>
          </div>
          <p class="rm-sub">订单号：{{ refundTarget.orderNo }} · 实付 ¥{{ refundTarget.totalPayable }}.00</p>

          <form class="rm-form" @submit.prevent="submitRefundRequest">
            <div class="rm-field">
              <label>退款原因</label>
              <div class="reason-pills">
                <button
                  v-for="r in refundReasons"
                  :key="r"
                  type="button"
                  :class="['reason-pill', { active: refundReason === r }]"
                  @click="refundReason = r"
                >{{ r }}</button>
              </div>
            </div>

            <div class="rm-field">
              <label for="rm-desc">问题说明（选填）</label>
              <textarea
                id="rm-desc"
                v-model.trim="refundDesc"
                rows="3"
                maxlength="200"
                placeholder="可填写具体情况说明，方便商家快速处理..."
              ></textarea>
            </div>

            <p v-if="refundErr" class="rm-err">{{ refundErr }}</p>

            <div class="rm-actions">
              <button type="button" class="rm-cancel" @click="refundTarget = null">取消</button>
              <button type="submit" class="rm-submit" :disabled="submittingRefund">
                {{ submittingRefund ? '提交中...' : '提交售后申请' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ConfirmModal
      :visible="Boolean(pendingCancelRefundNo)"
      title="撤销售后申请"
      :message="`确定撤销订单 ${pendingCancelRefundNo} 的退货退款申请吗？撤销后订单将恢复原状态。`"
      confirm-text="确认撤销"
      cancel-text="返回"
      tone="primary"
      @cancel="pendingCancelRefundNo = ''"
      @confirm="confirmCancelRefund"
    />

    <ConfirmModal
      :visible="Boolean(pendingAction)"
      :title="pendingAction?.status === 'completed' ? '确认已收到商品' : '取消当前订单'"
      :message="
        pendingAction?.status === 'completed'
          ? `确认订单 ${pendingAction.orderNo} 的商品已签收无误？确认后订单将标记为已完成。`
          : `确定取消订单 ${pendingAction?.orderNo} 吗？取消后商品库存会自动退回，订单无法恢复。`
      "
      :confirm-text="pendingAction?.status === 'completed' ? '确认收货' : '确认取消'"
      cancel-text="返回"
      :tone="pendingAction?.status === 'completed' ? 'primary' : 'danger'"
      @cancel="pendingAction = null"
      @confirm="confirmAction"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useOrderStore } from '@/stores/order';
import { formatDateTime as formatTime, orderStatusLabel } from '@/utils/format';
import type { OrderRecord, OrderStatus } from '@/types/mall';

type BuyerOrderFilter = 'all' | 'paid' | 'shipped' | 'completed' | 'aftersale' | 'cancelled';

const route = useRoute();
const orderStore = useOrderStore();

const activeStatus = ref<BuyerOrderFilter>('all');
const pageNo = ref(1);
const pageSize = 8;
const copiedTracking = ref('');
const pendingAction = ref<{ orderNo: string; status: Extract<OrderStatus, 'completed' | 'cancelled'> } | null>(null);

const refundTarget = ref<OrderRecord | null>(null);
const refundReason = ref('7天无理由退换');
const refundDesc = ref('');
const refundErr = ref('');
const submittingRefund = ref(false);
const pendingCancelRefundNo = ref('');

const refundReasons = [
  '7天无理由退换',
  '商品规格/型号拍错',
  '包装破损或商品瑕疵',
  '与页面描述不符',
  '其他原因',
];

const statusTabs: { value: BuyerOrderFilter; label: string }[] = [
  { value: 'all', label: '全部订单' },
  { value: 'paid', label: '待发货' },
  { value: 'shipped', label: '待收货' },
  { value: 'completed', label: '已完成' },
  { value: 'aftersale', label: '售后/退款' },
  { value: 'cancelled', label: '已取消' },
];

const highlightOrderNo = computed(() =>
  typeof route.query.highlight === 'string' ? route.query.highlight : ''
);

const filteredOrders = computed(() => {
  if (activeStatus.value === 'all') return orderStore.orders;
  if (activeStatus.value === 'aftersale') {
    return orderStore.orders.filter(
      (o) => o.status === 'refund_pending' || o.status === 'refunded'
    );
  }
  return orderStore.orders.filter((o) => o.status === activeStatus.value);
});

const pagedOrders = computed(() => {
  const start = (pageNo.value - 1) * pageSize;
  return filteredOrders.value.slice(start, start + pageSize);
});

const statusLabel = (status: OrderStatus): string => orderStatusLabel(status, 'buyer');

function onPageChange(next: number): void {
  pageNo.value = next;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function askAction(orderNo: string, status: Extract<OrderStatus, 'completed' | 'cancelled'>): void {
  pendingAction.value = { orderNo, status };
}

function openRefundModal(order: OrderRecord): void {
  refundTarget.value = order;
  refundReason.value = '7天无理由退换';
  refundDesc.value = '';
  refundErr.value = '';
}

async function submitRefundRequest(): Promise<void> {
  if (!refundTarget.value || submittingRefund.value) return;
  submittingRefund.value = true;
  refundErr.value = '';
  try {
    await orderStore.requestOrderRefund(refundTarget.value.orderNo, {
      reason: refundReason.value,
      description: refundDesc.value,
    });
    refundTarget.value = null;
  } catch (err) {
    refundErr.value = err instanceof Error ? err.message : '提交售后申请失败';
  } finally {
    submittingRefund.value = false;
  }
}

async function confirmCancelRefund(): Promise<void> {
  const no = pendingCancelRefundNo.value;
  pendingCancelRefundNo.value = '';
  if (!no) return;
  await orderStore.cancelOrderRefund(no).catch(() => {});
}

function copyTracking(trackingNo: string): void {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(trackingNo).catch(() => {});
  }
  copiedTracking.value = trackingNo;
  setTimeout(() => {
    if (copiedTracking.value === trackingNo) copiedTracking.value = '';
  }, 2000);
}

async function confirmAction(): Promise<void> {
  const act = pendingAction.value;
  pendingAction.value = null;
  if (!act) return;
  await orderStore.updateOrderStatus(act.orderNo, act.status).catch(() => {});
}

onMounted(() => {
  orderStore.fetchOrders().catch(() => {});
});
</script>

<style lang="less" scoped>
.orders-page {
  margin-top: 20px;
  margin-bottom: 40px;

  .orders-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;

    .title-wrap {
      display: flex;
      align-items: center;
      gap: 10px;

      .bar {
        width: 4px;
        height: 20px;
        border-radius: 2px;
        background: #ff0f23;
      }

      h2 {
        font-size: 20px;
        font-weight: 700;
        color: #1a1a1a;
      }
    }

    .status-tabs {
      display: flex;
      gap: 6px;
      background: #ffffff;
      padding: 4px;
      border-radius: 20px;
      border: 1px solid #eceef3;

      .tab-pill {
        border: none;
        background: transparent;
        padding: 5px 14px;
        border-radius: 16px;
        font-size: 13px;
        color: #505259;

        &.active {
          background: #ff0f23;
          color: #ffffff;
          font-weight: 600;
        }
      }
    }
  }

  .success-banner {
    margin-bottom: 14px;
    padding: 12px 18px;
    border-radius: 12px;
    background: #ecfdf5;
    border: 1px solid #a7f3d0;
    color: #047857;
    font-size: 13px;
    font-weight: 600;
  }

  .order-list {
    display: flex;
    flex-direction: column;
    gap: 14px;

    .order-card {
      background: #ffffff;
      border-radius: 16px;
      padding: 18px 22px;
      border: 1px solid #eceef3;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);

      &.highlight {
        border-color: #10b981;
      }

      .order-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding-bottom: 12px;
        border-bottom: 1px solid #f2f3f7;

        .order-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          font-size: 12px;
          color: #6b7280;

          strong {
            color: #1a1a1a;
            font-size: 13px;
          }
        }

        .status-badge {
          padding: 3px 10px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 600;

          &.status-paid {
            background: #ecfdf5;
            color: #047857;
          }

          &.status-shipped {
            background: #fef3c7;
            color: #b45309;
          }

          &.status-completed {
            background: #eff6ff;
            color: #2563eb;
          }

          &.status-refund_pending {
            background: #fff7ed;
            color: #c2410c;
          }

          &.status-refunded {
            background: #f5f3ff;
            color: #6d28d9;
          }

          &.status-cancelled {
            background: #f3f4f6;
            color: #6b7280;
          }
        }
      }

      .refund-banner {
        margin-top: 10px;
        padding: 9px 14px;
        border-radius: 10px;
        background: #fff7ed;
        border: 1px solid #fed7aa;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 12px;
        color: #9a3412;

        .ref-tag {
          padding: 2px 8px;
          border-radius: 4px;
          background: #ea580c;
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
        }

        &.refund-approved {
          background: #f5f3ff;
          border-color: #ddd6fe;
          color: #5b21b6;

          .ref-tag {
            background: #7c3aed;
          }
        }

        &.refund-rejected {
          background: #fef2f2;
          border-color: #fecaca;
          color: #991b1b;

          .ref-tag {
            background: #dc2626;
          }
        }

        .ref-note {
          font-weight: 600;
        }
      }

      .logistics-banner {
        margin-top: 12px;
        padding: 9px 14px;
        border-radius: 10px;
        background: #f5f7ff;
        border: 1px solid #dbe4ff;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        font-size: 12px;
        color: #374151;

        .log-badge {
          padding: 2px 7px;
          border-radius: 4px;
          background: #4f46e5;
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
        }

        strong {
          color: #111827;
        }

        .log-tracking {
          font-variant-numeric: tabular-nums;
          color: #1f2937;
        }

        .copy-btn {
          height: 22px;
          padding: 0 8px;
          border-radius: 5px;
          border: 1px solid #c7d2fe;
          background: #ffffff;
          color: #4f46e5;
          font-size: 11px;
          font-weight: 600;

          &:hover {
            background: #eef2ff;
          }
        }

        .log-time,
        .log-remark {
          color: #6b7280;
          font-size: 11px;
        }
      }

      .item-rows {
        .item-row {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px 0;
          border-bottom: 1px solid #f7f8fb;

          &:last-child {
            border-bottom: none;
          }

          .item-thumb {
            width: 64px;
            height: 64px;
            flex-shrink: 0;
            border-radius: 8px;
            background: #f8f9fb;
            border: 1px solid #eceef3;
            padding: 4px;
            display: flex;
            align-items: center;
            justify-content: center;

            img {
              max-width: 100%;
              max-height: 100%;
              object-fit: contain;
            }
          }

          .item-main {
            flex: 1;
            min-width: 0;

            .item-name {
              font-size: 14px;
              font-weight: 500;
              color: #1a1a1a;
              display: block;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            }

            .item-chips {
              margin-top: 6px;
              display: flex;
              flex-wrap: wrap;
              gap: 6px;

              .spec-chip {
                padding: 1px 8px;
                border-radius: 4px;
                background: #f3f4f6;
                color: #6b7280;
                font-size: 11px;
              }
            }
          }

          .item-right {
            flex-shrink: 0;
            font-size: 13px;
            font-weight: 600;
            color: #1a1a1a;
          }
        }
      }

      .order-foot {
        padding-top: 12px;
        border-top: 1px solid #f2f3f7;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;

        .addr-text {
          font-size: 12px;
          color: #6b7280;
        }

        .foot-right {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
          margin-left: auto;

          .saved {
            font-size: 12px;
            color: #047857;
            font-weight: 600;
          }

          .paid-sum {
            font-size: 13px;
            color: #505259;

            strong {
              font-size: 18px;
              color: #ff0f23;
              margin-left: 4px;
            }
          }

          .order-actions {
            display: flex;
            gap: 8px;

            .btn-outline {
              height: 32px;
              line-height: 30px;
              padding: 0 14px;
              border-radius: 16px;
              border: 1px solid #dfe2ea;
              background: #ffffff;
              color: #505259;
              font-size: 12px;
              font-weight: 600;
              display: inline-flex;
              align-items: center;

              &:hover {
                border-color: #ff0f23;
                color: #ff0f23;
              }
            }

            .btn-primary {
              height: 32px;
              padding: 0 16px;
              border: none;
              border-radius: 16px;
              background: #059669;
              color: #ffffff;
              font-size: 12px;
              font-weight: 600;

              &:hover {
                opacity: 0.92;
              }
            }
          }
        }
      }
    }
  }

  .empty-orders {
    background: #ffffff;
    border-radius: 16px;
    padding: 64px 20px;
    text-align: center;

    p {
      font-size: 15px;
      color: #6b7280;
      margin-bottom: 16px;
    }

    .shop-link {
      display: inline-block;
      height: 38px;
      line-height: 38px;
      padding: 0 24px;
      border-radius: 19px;
      background: #ff0f23;
      color: #ffffff;
      font-weight: 600;
    }
  }
}

.refund-modal-mask {
  position: fixed;
  inset: 0;
  z-index: 2100;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;

  .refund-modal-box {
    width: 100%;
    max-width: 480px;
    background: #ffffff;
    border-radius: 16px;
    padding: 22px 24px;
    box-shadow: 0 20px 48px rgba(15, 23, 42, 0.22);

    .rm-head {
      display: flex;
      align-items: center;
      justify-content: space-between;

      h3 {
        font-size: 17px;
        font-weight: 700;
        color: #1a1a1a;
      }

      .rm-close {
        border: none;
        background: transparent;
        font-size: 22px;
        color: #9ca3af;
        line-height: 1;
      }
    }

    .rm-sub {
      margin-top: 6px;
      font-size: 12px;
      color: #6b7280;
    }

    .rm-form {
      margin-top: 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;

      .rm-field {
        display: flex;
        flex-direction: column;
        gap: 8px;

        label {
          font-size: 13px;
          font-weight: 600;
          color: #374151;
        }

        .reason-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;

          .reason-pill {
            height: 32px;
            padding: 0 12px;
            border-radius: 16px;
            border: 1px solid #dfe2ea;
            background: #ffffff;
            color: #505259;
            font-size: 12px;

            &.active {
              border-color: #ff0f23;
              background: #fff2f3;
              color: #ff0f23;
              font-weight: 600;
            }
          }
        }

        textarea {
          width: 100%;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid #dfe2ea;
          font-family: inherit;
          font-size: 13px;
          resize: vertical;
          outline: none;

          &:focus {
            border-color: #ff0f23;
          }
        }
      }

      .rm-err {
        padding: 8px 12px;
        border-radius: 8px;
        background: #fef2f2;
        color: #dc2626;
        font-size: 12px;
      }

      .rm-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;

        .rm-cancel {
          height: 36px;
          padding: 0 18px;
          border-radius: 18px;
          border: 1px solid #dfe2ea;
          background: #ffffff;
          color: #505259;
          font-size: 13px;
          font-weight: 600;
        }

        .rm-submit {
          height: 36px;
          padding: 0 20px;
          border: none;
          border-radius: 18px;
          background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
          color: #ffffff;
          font-size: 13px;
          font-weight: 600;
        }
      }
    }
  }
}
</style>
