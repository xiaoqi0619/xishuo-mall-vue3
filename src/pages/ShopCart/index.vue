<template>
  <div class="cart-page py-container">
    <div class="cart-card">
      <div class="cart-header">
        <div class="title-wrap">
          <span class="bar"></span>
          <h4>购物车</h4>
          <span class="count-pill">{{ cartStore.items.length }}</span>
          <InfoTip
            text="已同步至当前登录账号，支持同商品多规格分别加入并实时核验库存"
            placement="right"
          />
        </div>
        <div class="header-right">
          <span class="toast-msg" :class="{ error: noticeTone === 'error' }" v-if="statusNotice">
            {{ statusNotice }}
          </span>
          <button
            v-if="cartStore.checkedItems.length > 0"
            type="button"
            class="batch-del-btn"
            @click="showBatchDeleteConfirm = true"
          >
            删除选中 ({{ cartStore.checkedItems.length }})
          </button>
        </div>
      </div>

      <template v-if="cartStore.items.length > 0">
        <div class="cart-main">
          <div class="cart-th">
            <div class="col-check">
              <label class="check-label">
                <input
                  type="checkbox"
                  :checked="cartStore.isAllChecked"
                  @change="onToggleAll"
                />
                <span>全选</span>
              </label>
            </div>
            <div class="col-goods">商品</div>
            <div class="col-price">单价</div>
            <div class="col-qty">数量</div>
            <div class="col-sum">小计</div>
            <div class="col-op">操作</div>
          </div>

          <div class="cart-body">
            <div
              class="cart-row"
              v-for="cart in cartStore.items"
              :key="cart.id"
              :class="{
                checked: Number(cart.isChecked) === 1 && cart.isAvailable !== false,
                unavailable: cart.isAvailable === false,
              }"
            >
              <div class="col-check">
                <input
                  type="checkbox"
                  :aria-label="`选择 ${cart.skuName}`"
                  :checked="Number(cart.isChecked) === 1 && cart.isAvailable !== false"
                  :disabled="cart.isAvailable === false"
                  @change="onToggleItem(cart, $event)"
                />
              </div>

              <div class="col-goods">
                <router-link :to="`/detail/${cart.skuId}`" class="thumb-link">
                  <img :src="cart.imgUrl" :alt="cart.skuName" loading="lazy" />
                </router-link>
                <div class="item-info">
                  <router-link :to="`/detail/${cart.skuId}`" class="item-msg">
                    {{ cart.skuName }}
                  </router-link>
                  <div class="item-tags">
                    <span class="spec-chip" v-if="cart.specLabel">{{ cart.specLabel }}</span>
                    <span class="stock-tag invalid" v-if="cart.isAvailable === false">
                      {{ cart.unavailableReason || '已失效' }}
                    </span>
                    <span
                      class="stock-tag low"
                      v-else-if="cart.stock !== undefined && cart.skuNum > getMaxQtyForRow(cart)"
                    >
                      {{
                        getOtherSpecsQty(cart) > 0
                          ? `同款合计超出库存（余 ${cart.stock} 件）`
                          : `超出库存（余 ${cart.stock} 件）`
                      }}
                    </span>
                    <span
                      class="stock-tag low"
                      v-else-if="cart.stock !== undefined && cart.stock <= 20"
                    >
                      仅剩 {{ cart.stock }} 件
                    </span>
                    <span class="jd-tag jd-tag--subsidy" v-if="cart.isAvailable !== false && cart.subsidyEligible">
                      国补 -¥{{ cart.subsidyAmount }}
                    </span>
                    <span class="jd-tag jd-tag--flash" v-else-if="cart.isAvailable !== false && cart.isFlashSale">
                      必抢 {{ cart.flashDiscountText }}
                    </span>
                  </div>
                </div>
              </div>

              <div class="col-price">
                <span class="unit-price">¥{{ cart.skuPrice }}.00</span>
                <span
                  class="jd-orig-price"
                  v-if="cart.originalPrice && cart.originalPrice > cart.skuPrice"
                >¥{{ cart.originalPrice }}.00</span>
              </div>

              <div class="col-qty">
                <div class="qty-stepper" :class="{ disabled: cart.isAvailable === false }">
                  <button
                    type="button"
                    class="step-btn"
                    aria-label="减少数量"
                    :disabled="cart.isAvailable === false || cart.skuNum <= 1"
                    @click="adjustQty('minus', -1, cart)"
                  >-</button>
                  <input
                    autocomplete="off"
                    type="text"
                    class="itxt"
                    aria-label="商品数量"
                    :value="cart.skuNum"
                    :disabled="cart.isAvailable === false"
                    @change="onInputQty($event, cart)"
                  />
                  <button
                    type="button"
                    class="step-btn"
                    aria-label="增加数量"
                    :disabled="
                      cart.isAvailable === false ||
                      (cart.stock !== undefined && cart.skuNum >= getMaxQtyForRow(cart))
                    "
                    @click="adjustQty('add', 1, cart)"
                  >+</button>
                </div>
              </div>

              <div class="col-sum">
                <span class="row-sum">¥{{ cart.skuNum * cart.skuPrice }}.00</span>
              </div>

              <div class="col-op">
                <button type="button" class="sindelet" @click="pendingDeleteCart = cart">
                  删除
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部结算条 -->
        <div class="cart-tool">
          <label class="select-all">
            <input
              type="checkbox"
              :checked="cartStore.isAllChecked"
              @change="onToggleAll"
            />
            <span>全选</span>
          </label>

          <div class="money-box">
            <div class="chosed">
              已选 <span>{{ cartStore.checkedCount }}</span> 件
            </div>
            <div class="saved-badge" v-if="cartStore.totalSaved > 0">
              已省 ¥{{ cartStore.totalSaved }}
            </div>
            <div class="sumprice">
              <div class="jd-price">
                <span class="jd-yen">¥</span>
                <span class="jd-int">{{ cartStore.totalPayable }}</span>
                <span class="jd-dec">.00</span>
              </div>
            </div>
            <button
              type="button"
              class="sum-btn"
              :disabled="cartStore.checkedCount === 0"
              @click="goCheckout"
            >
              去结算
            </button>
          </div>
        </div>
      </template>

      <div class="empty-cart" v-else>
        <div class="empty-icon" aria-hidden="true">🛒</div>
        <h5>购物车为空</h5>
        <router-link to="/search" class="go-shop-btn">去逛逛 ›</router-link>
      </div>
    </div>

    <!-- 不可逆操作确认：删除单个商品 -->
    <ConfirmModal
      :visible="Boolean(pendingDeleteCart)"
      title="移除购物车商品"
      :message="
        pendingDeleteCart
          ? `确定将「${pendingDeleteCart.skuName}（${pendingDeleteCart.specLabel}）」从购物车中永久移除？`
          : ''
      "
      confirm-text="确认删除"
      cancel-text="取消"
      tone="danger"
      @cancel="pendingDeleteCart = null"
      @confirm="confirmDelete"
    />

    <!-- 不可逆操作确认：批量删除已选商品 -->
    <ConfirmModal
      :visible="showBatchDeleteConfirm"
      title="批量移除已选商品"
      :message="`确定永久移除当前勾选的 ${cartStore.checkedItems.length} 项商品？移除后无法恢复。`"
      confirm-text="确认批量删除"
      cancel-text="取消"
      tone="danger"
      @cancel="showBatchDeleteConfirm = false"
      @confirm="confirmBatchDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useCartStore } from '@/stores/cart';
import { useOrderStore } from '@/stores/order';
import { throttle } from '@/utils/throttle';
import type { CartItem } from '@/types/mall';

const router = useRouter();
const cartStore = useCartStore();
const orderStore = useOrderStore();

const pendingDeleteCart = ref<CartItem | null>(null);
const showBatchDeleteConfirm = ref(false);
const statusNotice = ref('');
const noticeTone = ref<'success' | 'error'>('success');

function flashNotice(msg: string, tone: 'success' | 'error' = 'success'): void {
  statusNotice.value = msg;
  noticeTone.value = tone;
  setTimeout(() => {
    if (statusNotice.value === msg) statusNotice.value = '';
  }, 2600);
}

function getOtherSpecsQty(cart: CartItem): number {
  return cartStore.items.reduce((sum, item) => {
    if (Number(item.skuId) !== Number(cart.skuId) || Number(item.id) === Number(cart.id)) {
      return sum;
    }
    return sum + Math.max(0, Number(item.skuNum || 0));
  }, 0);
}

function getMaxQtyForRow(cart: CartItem): number {
  const totalStock = Math.max(0, Number(cart.stock ?? 0));
  return Math.max(0, totalStock - getOtherSpecsQty(cart));
}

const adjustQty = throttle(async (type: 'add' | 'minus' | 'change', delta: number, cart: CartItem) => {
  if (cart.isAvailable === false) return;
  const disNum = delta;
  if (type === 'minus' && cart.skuNum <= 1) return;
  if (disNum === 0) return;
  const maxForRow = getMaxQtyForRow(cart);
  if (disNum > 0 && cart.stock !== undefined && cart.skuNum + disNum > maxForRow) {
    const other = getOtherSpecsQty(cart);
    flashNotice(
      other > 0
        ? `库存不足，该商品共余 ${cart.stock} 件（其他规格已选 ${other} 件）`
        : `库存不足，当前最多可购买 ${cart.stock} 件`,
      'error'
    );
    return;
  }
  try {
    await cartStore.addToCart({
      skuId: cart.skuId,
      skuNum: disNum,
      colorName: cart.colorName,
      versionName: cart.versionName,
      cartItemId: cart.id,
    });
  } catch (err) {
    flashNotice(err instanceof Error ? err.message : '更新数量失败', 'error');
  }
}, 320);

function onInputQty(event: Event, cart: CartItem): void {
  const target = event.target as HTMLInputElement;
  if (cart.isAvailable === false) {
    target.value = String(cart.skuNum);
    return;
  }
  const val = Number(target.value);
  if (Number.isNaN(val) || val < 1) {
    target.value = String(cart.skuNum);
    return;
  }
  let desired = Math.floor(val);
  const maxForRow = getMaxQtyForRow(cart);
  if (cart.stock !== undefined && desired > maxForRow) {
    desired = Math.max(1, maxForRow);
    target.value = String(desired);
    const other = getOtherSpecsQty(cart);
    flashNotice(
      other > 0
        ? `库存不足，该商品共余 ${cart.stock} 件（其他规格已选 ${other} 件）`
        : `库存不足，当前最多可购买 ${cart.stock} 件`,
      'error'
    );
  }
  const diff = desired - cart.skuNum;
  if (diff !== 0) {
    adjustQty('change', diff, cart);
  }
}

async function confirmDelete(): Promise<void> {
  const target = pendingDeleteCart.value;
  pendingDeleteCart.value = null;
  if (!target) return;
  try {
    await cartStore.removeItem(target.id);
    flashNotice('已移除商品');
  } catch (err) {
    flashNotice(err instanceof Error ? err.message : '移除商品失败', 'error');
  }
}

async function confirmBatchDelete(): Promise<void> {
  showBatchDeleteConfirm.value = false;
  const ids = cartStore.checkedItems.map((i) => i.id);
  try {
    await cartStore.batchRemove(ids);
    flashNotice(`已移除 ${ids.length} 项商品`);
  } catch (err) {
    flashNotice(err instanceof Error ? err.message : '批量移除失败', 'error');
  }
}

async function onToggleItem(cart: CartItem, event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const checked = input.checked;
  try {
    await cartStore.toggleCheck(cart.id, checked);
  } catch (err) {
    input.checked = !checked;
    flashNotice(err instanceof Error ? err.message : '更新勾选失败', 'error');
  }
}

async function onToggleAll(event: Event): Promise<void> {
  const checked = (event.target as HTMLInputElement).checked;
  try {
    await cartStore.toggleAll(checked);
  } catch (err) {
    flashNotice(err instanceof Error ? err.message : '更新全选失败', 'error');
  }
}

function goCheckout(): void {
  if (cartStore.checkedCount === 0) return;
  const overStock = cartStore.checkedItems.find(
    (item) => item.stock !== undefined && item.skuNum > item.stock
  );
  if (overStock) {
    flashNotice(`「${overStock.skuName}」超出库存，当前仅剩 ${overStock.stock} 件`, 'error');
    return;
  }
  orderStore.setBuyNowItem(null);
  router.push({ name: 'checkout' });
}

onMounted(() => {
  cartStore.fetchCart().catch(() => {});
});
</script>

<style lang="less" scoped>
.cart-page {
  margin-top: 20px;
  margin-bottom: 36px;

  .cart-card {
    background: #ffffff;
    border-radius: 16px;
    padding: 24px;
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
  }

  .cart-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    padding-bottom: 16px;
    border-bottom: 1px solid #f0f1f5;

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

      h4 {
        font-size: 20px;
        font-weight: 700;
        color: #1a1a1a;
      }

      .count-pill {
        min-width: 24px;
        height: 22px;
        padding: 0 8px;
        border-radius: 11px;
        background: #fff2f3;
        color: #ff0f23;
        font-size: 12px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 12px;

      .toast-msg {
        padding: 4px 12px;
        border-radius: 14px;
        background: #ecfdf5;
        color: #047857;
        font-size: 12px;
        font-weight: 600;

        &.error {
          background: #fef2f2;
          color: #dc2626;
        }
      }

      .batch-del-btn {
        height: 30px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid #fecdd3;
        background: #fff5f6;
        color: #e11d48;
        font-size: 12px;
        font-weight: 600;

        &:hover {
          background: #ff0f23;
          border-color: #ff0f23;
          color: #ffffff;
        }
      }
    }
  }

  .cart-th,
  .cart-row {
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) 128px 132px 128px 80px;
    align-items: center;
    gap: 12px;
  }

  .cart-th {
    padding: 12px 14px;
    margin-top: 12px;
    border-radius: 10px;
    background: #f7f8fb;
    font-size: 12px;
    font-weight: 600;
    color: #7c828d;

    .check-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
    }

    .col-price,
    .col-qty,
    .col-sum,
    .col-op {
      text-align: center;
    }
  }

  .cart-body {
    margin-top: 10px;
    display: flex;
    flex-direction: column;
    gap: 10px;

    .cart-row {
      padding: 14px;
      border-radius: 12px;
      border: 1px solid #eceef3;
      background: #ffffff;
      transition: background 0.16s ease, border-color 0.16s ease;

      &.checked {
        background: #fffafb;
        border-color: rgba(255, 15, 35, 0.24);
      }

      &.unavailable {
        background: #fafafa;
        border-color: #e5e7eb;
        opacity: 0.72;
      }

      input[type='checkbox'] {
        width: 16px;
        height: 16px;
        accent-color: #ff0f23;
        cursor: pointer;
      }

      .col-goods {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;

        .thumb-link {
          width: 80px;
          height: 80px;
          flex-shrink: 0;
          border-radius: 10px;
          background: #f8f9fb;
          border: 1px solid #eceef3;
          padding: 6px;
          display: flex;
          align-items: center;
          justify-content: center;

          img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
        }

        .item-info {
          min-width: 0;

          .item-msg {
            font-size: 14px;
            font-weight: 500;
            color: #1f1f1f;
            line-height: 21px;
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            overflow: hidden;

            &:hover {
              color: #ff0f23;
            }
          }

          .item-tags {
            margin-top: 6px;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px;

            .spec-chip {
              display: inline-block;
              padding: 1px 8px;
              border-radius: 4px;
              background: #f3f4f6;
              color: #6b7280;
              font-size: 11px;
              line-height: 18px;
            }

            .stock-tag {
              display: inline-block;
              padding: 1px 8px;
              border-radius: 4px;
              font-size: 11px;
              font-weight: 600;
              line-height: 18px;

              &.invalid {
                background: #fee2e2;
                color: #dc2626;
              }

              &.low {
                background: #fef3c7;
                color: #b45309;
              }
            }
          }
        }
      }

      .col-price {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;

        .unit-price {
          font-size: 14px;
          font-weight: 600;
          color: #1a1a1a;
          font-variant-numeric: tabular-nums;
        }
      }

      .col-qty {
        display: flex;
        justify-content: center;

        .qty-stepper {
          display: inline-flex;
          align-items: center;
          height: 32px;
          border: 1px solid #dfe2ea;
          border-radius: 8px;
          overflow: hidden;
          background: #ffffff;

          .step-btn {
            width: 30px;
            height: 100%;
            border: none;
            background: #f8f9fb;
            font-size: 15px;
            font-weight: 600;

            &:disabled {
              color: #c2c6d0;
              cursor: not-allowed;
            }
          }

          .itxt {
            width: 42px;
            height: 100%;
            border: none;
            border-left: 1px solid #eceef3;
            border-right: 1px solid #eceef3;
            text-align: center;
            font-size: 13px;
            font-weight: 600;
            outline: none;
          }
        }
      }

      .col-sum {
        text-align: center;

        .row-sum {
          font-size: 16px;
          font-weight: 700;
          color: #ff0f23;
          font-variant-numeric: tabular-nums;
        }
      }

      .col-op {
        text-align: center;

        .sindelet {
          border: none;
          background: transparent;
          color: #8c9099;
          font-size: 13px;

          &:hover {
            color: #ff0f23;
          }
        }
      }
    }
  }

  .cart-tool {
    margin-top: 18px;
    padding: 14px 18px;
    border-radius: 12px;
    background: #f8f9fc;
    border: 1px solid #eceef3;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;

    .select-all {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;

      input {
        width: 16px;
        height: 16px;
        accent-color: #ff0f23;
      }
    }

    .money-box {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;

      .chosed {
        font-size: 13px;
        color: #505259;

        span {
          color: #ff0f23;
          font-weight: 700;
        }
      }

      .saved-badge {
        padding: 3px 10px;
        border-radius: 12px;
        background: #ecfdf5;
        color: #047857;
        font-size: 12px;
        font-weight: 700;
      }

      .sum-btn {
        height: 42px;
        padding: 0 32px;
        border: none;
        border-radius: 21px;
        background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
        color: #ffffff;
        font-size: 15px;
        font-weight: 700;
        box-shadow: 0 6px 16px rgba(255, 15, 35, 0.25);

        &:disabled {
          opacity: 0.45;
          cursor: not-allowed;
          box-shadow: none;
        }
      }
    }
  }

  .empty-cart {
    padding: 64px 20px;
    text-align: center;

    .empty-icon {
      font-size: 46px;
      margin-bottom: 12px;
    }

    h5 {
      font-size: 16px;
      color: #505259;
      margin-bottom: 18px;
    }

    .go-shop-btn {
      display: inline-block;
      height: 40px;
      line-height: 40px;
      padding: 0 28px;
      border-radius: 20px;
      background: #ff0f23;
      color: #ffffff;
      font-weight: 700;
    }
  }
}

@media (max-width: 820px) {
  .cart-page {
    .cart-th {
      display: none;
    }

    .cart-body .cart-row {
      grid-template-columns: 28px 1fr;

      .col-price,
      .col-qty,
      .col-sum,
      .col-op {
        grid-column: 2;
        justify-content: flex-start;
        text-align: left;
      }
    }
  }
}
</style>
