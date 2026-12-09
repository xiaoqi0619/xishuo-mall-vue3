<template>
  <div class="checkout-page py-container">
    <div class="page-head">
      <div class="head-left">
        <span class="bar"></span>
        <h2>确认订单</h2>
      </div>
      <router-link v-if="!isBuyNowMode" to="/shopcart" class="back-link">返回购物车 ›</router-link>
      <router-link
        v-else-if="orderStore.buyNowItem"
        :to="`/detail/${orderStore.buyNowItem.skuId}`"
        class="back-link"
      >返回商品详情 ›</router-link>
    </div>

    <div class="empty-block" v-if="checkoutLines.length === 0">
      <p>{{ isBuyNowMode ? '当前待购买商品已提交订单或会话已结束' : '当前没有待结算的商品' }}</p>
      <div class="empty-actions">
        <router-link v-if="isBuyNowMode" to="/orders" class="go-btn">查看我的订单</router-link>
        <router-link :to="isBuyNowMode ? '/search' : '/shopcart'" class="go-btn" :class="{ outline: isBuyNowMode }">
          {{ isBuyNowMode ? '继续逛逛' : '返回购物车' }}
        </router-link>
      </div>
    </div>

    <template v-else>
      <!-- 1. 收货地址卡片 -->
      <section class="panel-card">
        <div class="panel-head">
          <h3>收货地址</h3>
          <button type="button" class="add-addr-btn" @click="toggleAddressEditor">
            {{ showNewAddress ? '收起表单' : '+ 新增收货地址' }}
          </button>
        </div>

        <div class="addr-grid">
          <div
            v-for="addr in orderStore.addresses"
            :key="addr.id"
            class="addr-card"
            :class="{ active: selectedAddressId === addr.id }"
            @click="selectedAddressId = addr.id"
          >
            <div class="addr-top">
              <strong>{{ addr.receiver }}</strong>
              <span class="addr-phone">{{ addr.phone }}</span>
              <span class="addr-tag" v-if="addr.isDefault">默认</span>
              <span class="addr-tag muted" v-else-if="addr.tag">{{ addr.tag }}</span>
            </div>
            <p class="addr-detail">{{ addr.region }} {{ addr.detail }}</p>
            <div class="addr-ops" @click.stop>
              <button
                v-if="!addr.isDefault"
                type="button"
                class="op-link"
                @click="orderStore.setDefaultAddress(addr.id)"
              >设为默认</button>
              <button
                type="button"
                class="op-link"
                @click="startEditAddress(addr)"
              >编辑</button>
              <button
                v-if="orderStore.addresses.length > 1"
                type="button"
                class="op-link danger"
                @click="handleDeleteAddress(addr.id)"
              >删除</button>
            </div>
          </div>
        </div>

        <!-- 紧凑新增 / 编辑地址表单（强制省市级联 + 11 位手机号 + 姓名非空） -->
        <form v-if="showNewAddress" class="new-addr-form" novalidate @submit.prevent="handleSaveAddress">
          <div class="form-grid">
            <div class="field" :class="{ 'has-error': Boolean(addrErrors.receiver) }">
              <label for="addr-receiver">收货人姓名 <span class="req">*</span></label>
              <input
                id="addr-receiver"
                v-model.trim="addrForm.receiver"
                maxlength="30"
                placeholder="请输入收货人姓名"
                @input="clearFieldError('receiver')"
              />
              <span class="field-err" v-if="addrErrors.receiver">{{ addrErrors.receiver }}</span>
            </div>

            <div class="field" :class="{ 'has-error': Boolean(addrErrors.phone) }">
              <label for="addr-phone">手机号码（11 位） <span class="req">*</span></label>
              <input
                id="addr-phone"
                :value="addrForm.phone"
                maxlength="11"
                inputmode="numeric"
                placeholder="请输入 11 位大陆手机号"
                @input="onPhoneInput"
              />
              <span class="field-err" v-if="addrErrors.phone">{{ addrErrors.phone }}</span>
            </div>

            <div class="field" :class="{ 'has-error': Boolean(addrErrors.province) }">
              <label for="addr-province">所在省份 / 直辖市 <span class="req">*</span></label>
              <AppSelect
                id="addr-province"
                v-model="addrForm.province"
                :options="provinceOptions"
                placeholder="请选择省份 / 直辖市"
                search-placeholder="搜索省份或直辖市..."
                searchable
                :error="Boolean(addrErrors.province)"
                aria-label="所在省份或直辖市"
                @change="onProvinceChange"
              />
              <span class="field-err" v-if="addrErrors.province">{{ addrErrors.province }}</span>
            </div>

            <div class="field" :class="{ 'has-error': Boolean(addrErrors.city) }">
              <label for="addr-city">所在城市 / 城区 <span class="req">*</span></label>
              <AppSelect
                id="addr-city"
                v-model="addrForm.city"
                :options="cityOptions"
                :placeholder="addrForm.province ? '请选择城市 / 城区' : '请先选择省份'"
                search-placeholder="搜索城市或城区..."
                searchable
                :disabled="!addrForm.province"
                :error="Boolean(addrErrors.city)"
                aria-label="所在城市或城区"
                @change="clearFieldError('city')"
              />
              <span class="field-err" v-if="addrErrors.city">{{ addrErrors.city }}</span>
            </div>

            <div class="field full" :class="{ 'has-error': Boolean(addrErrors.detail) }">
              <label for="addr-detail">详细地址 <span class="req">*</span></label>
              <input
                id="addr-detail"
                v-model.trim="addrForm.detail"
                maxlength="120"
                placeholder="街道门牌号、小区楼栋与单元室（至少 4 个字）"
                @input="clearFieldError('detail')"
              />
              <span class="field-err" v-if="addrErrors.detail">{{ addrErrors.detail }}</span>
            </div>

            <div class="field full">
              <label for="addr-tag">地址标签</label>
              <div class="tag-row">
                <button
                  v-for="preset in tagPresets"
                  :key="preset"
                  type="button"
                  class="tag-preset"
                  :class="{ active: addrForm.tag === preset }"
                  @click="addrForm.tag = preset"
                >{{ preset }}</button>
                <input
                  id="addr-tag"
                  v-model.trim="addrForm.tag"
                  maxlength="12"
                  class="tag-input"
                  placeholder="自定义标签"
                />
              </div>
            </div>
          </div>

          <p class="form-api-err" v-if="addrApiError">{{ addrApiError }}</p>

          <div class="form-foot">
            <label class="default-check">
              <input type="checkbox" v-model="addrForm.isDefault" />
              <span>设为默认地址</span>
            </label>
            <button type="submit" class="save-addr-btn" :disabled="savingAddr">
              {{ savingAddr ? '保存中...' : editingAddressId !== null ? '保存修改' : '保存并使用' }}
            </button>
          </div>
        </form>
      </section>

      <!-- 2. 支付方式 -->
      <section class="panel-card">
        <div class="panel-head">
          <h3>支付方式</h3>
        </div>
        <div class="pay-methods">
          <button
            v-for="method in paymentMethods"
            :key="method"
            type="button"
            class="pay-pill"
            :class="{ active: paymentMethod === method }"
            @click="paymentMethod = method"
          >
            {{ method }}
          </button>
        </div>
      </section>

      <!-- 3. 商品清单 -->
      <section class="panel-card">
        <div class="panel-head">
          <h3>商品清单（{{ totalCount }} 件）</h3>
        </div>
        <ul class="order-items">
          <li v-for="item in checkoutLines" :key="`${item.skuId}-${item.specLabel}`" class="order-line">
            <img :src="item.imgUrl" :alt="item.skuName" class="line-img" />
            <div class="line-info">
              <p class="line-title">{{ item.skuName }}</p>
              <div class="line-meta">
                <span class="spec-chip" v-if="item.specLabel">{{ item.specLabel }}</span>
                <span class="jd-tag jd-tag--subsidy" v-if="item.subsidyEligible">
                  国补 -¥{{ item.subsidyAmount }}
                </span>
                <span class="jd-tag jd-tag--flash" v-else-if="item.isFlashSale">
                  必抢 {{ item.flashDiscountText }}
                </span>
              </div>
            </div>
            <div class="line-price">
              <strong>¥{{ item.skuPrice }}.00</strong>
              <span class="jd-orig-price" v-if="item.originalPrice > item.skuPrice">
                ¥{{ item.originalPrice }}.00
              </span>
            </div>
            <div class="line-qty">×{{ item.skuNum }}</div>
            <div class="line-sum">¥{{ item.skuPrice * item.skuNum }}.00</div>
          </li>
        </ul>
      </section>

      <!-- 4. 费用明细与提交栏 -->
      <section class="summary-card">
        <div class="summary-rows">
          <div class="s-row">
            <span>商品原价总计</span>
            <span>¥{{ totalOriginal }}.00</span>
          </div>
          <div class="s-row discount" v-if="totalDiscount > 0">
            <span>国家补贴与限时优惠</span>
            <span>-¥{{ totalDiscount }}.00</span>
          </div>
          <div class="s-row">
            <span>运费</span>
            <span>免运费</span>
          </div>
        </div>

        <div class="submit-bar">
          <div class="bar-addr" v-if="selectedAddress">
            寄送至：{{ selectedAddress.region }} {{ selectedAddress.detail }}（{{ selectedAddress.receiver }} 收）
          </div>
          <div class="bar-right">
            <div class="payable-wrap">
              <span class="payable-label">实付总额</span>
              <div class="jd-price">
                <span class="jd-yen">¥</span>
                <span class="jd-int">{{ totalPayable }}</span>
                <span class="jd-dec">.00</span>
              </div>
            </div>
            <p class="submit-err" v-if="submitError">{{ submitError }}</p>
            <button
              type="button"
              class="submit-order-btn"
              :disabled="!selectedAddress || submitting"
              @click="showPayConfirm = true"
            >
              {{ submitting ? '提交中...' : '提交订单并支付' }}
            </button>
          </div>
        </div>
      </section>
    </template>

    <!-- 不可逆操作确认：提交订单并完成支付 -->
    <ConfirmModal
      :visible="showPayConfirm"
      title="确认提交订单并支付"
      message="确认后将生成正式订单并完成扣款，购物车中已结算商品将自动移除，订单可在「我的订单」中管理。"
      :detail="
        selectedAddress
          ? `${totalCount} 件商品 · 实付 ¥${totalPayable}.00 · ${paymentMethod} · 收货人：${selectedAddress.receiver}`
          : ''
      "
      confirm-text="确认支付"
      cancel-text="再检查一下"
      tone="primary"
      @cancel="showPayConfirm = false"
      @confirm="confirmSubmitOrder"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { reqGoodsDetail, reqRegions } from '@/api';
import AppSelect from '@/components/AppSelect/index.vue';
import { useCartStore } from '@/stores/cart';
import { useOrderStore } from '@/stores/order';
import type { AddressItem, RegionProvince } from '@/types/mall';

const route = useRoute();
const router = useRouter();
const cartStore = useCartStore();
const orderStore = useOrderStore();

const isBuyNowMode = computed(() => route.query.mode === 'buynow');
const selectedAddressId = ref<number>(0);
const showNewAddress = ref(false);
const editingAddressId = ref<number | null>(null);
const paymentMethods = ['在线支付', '微信支付', '支付宝', '企业对公'];
const paymentMethod = ref('在线支付');
const showPayConfirm = ref(false);
const submitting = ref(false);
const submitError = ref('');

const regionList = ref<RegionProvince[]>([]);
const tagPresets = ['家', '公司', '学校'];
const savingAddr = ref(false);
const addrApiError = ref('');

const addrForm = reactive({
  receiver: '',
  phone: '',
  province: '',
  city: '',
  detail: '',
  tag: '家',
  isDefault: false,
});

const addrErrors = reactive({
  receiver: '',
  phone: '',
  province: '',
  city: '',
  detail: '',
});

const provinceOptions = computed(() =>
  regionList.value.map((item) => ({ label: item.province, value: item.province }))
);

const availableCities = computed(() => {
  const matched = regionList.value.find((item) => item.province === addrForm.province);
  return matched ? matched.cities : [];
});

const cityOptions = computed(() =>
  availableCities.value.map((city) => ({ label: city, value: city }))
);

function clearFieldError(field: keyof typeof addrErrors): void {
  addrErrors[field] = '';
  addrApiError.value = '';
}

function onPhoneInput(event: Event): void {
  const input = event.target as HTMLInputElement;
  const digits = input.value.replace(/\D/g, '').slice(0, 11);
  addrForm.phone = digits;
  if (input.value !== digits) {
    input.value = digits;
  }
  clearFieldError('phone');
}

function onProvinceChange(): void {
  addrForm.city = '';
  clearFieldError('province');
  clearFieldError('city');
}

function validateAddressForm(): boolean {
  addrErrors.receiver = '';
  addrErrors.phone = '';
  addrErrors.province = '';
  addrErrors.city = '';
  addrErrors.detail = '';
  addrApiError.value = '';

  let valid = true;
  if (!addrForm.receiver.trim()) {
    addrErrors.receiver = '收货人姓名不能为空';
    valid = false;
  }
  if (!/^1[3-9]\d{9}$/.test(addrForm.phone.trim())) {
    addrErrors.phone = '请输入正确的 11 位手机号码（1 开头）';
    valid = false;
  }
  if (!addrForm.province) {
    addrErrors.province = '请选择收货省份或直辖市';
    valid = false;
  }
  if (!addrForm.city || !availableCities.value.includes(addrForm.city)) {
    addrErrors.city = '请选择对应的城市或城区';
    valid = false;
  }
  if (addrForm.detail.trim().length < 4) {
    addrErrors.detail = '请填写详细街道与门牌号（至少 4 个字）';
    valid = false;
  }
  return valid;
}

const checkoutLines = computed(() => {
  if (isBuyNowMode.value) {
    return orderStore.buyNowItem ? [orderStore.buyNowItem] : [];
  }
  return cartStore.checkedItems.map((item) => ({
    skuId: item.skuId,
    skuName: item.skuName,
    imgUrl: item.imgUrl,
    specLabel: item.specLabel,
    skuPrice: item.skuPrice,
    originalPrice: item.originalPrice || item.skuPrice,
    skuNum: item.skuNum,
    subsidyEligible: Boolean(item.subsidyEligible),
    subsidyAmount: item.subsidyAmount || 0,
    isFlashSale: Boolean(item.isFlashSale),
    flashDiscountText: item.flashDiscountText || '',
  }));
});

const totalCount = computed(() => checkoutLines.value.reduce((s, i) => s + i.skuNum, 0));
const totalOriginal = computed(() =>
  checkoutLines.value.reduce((s, i) => s + i.originalPrice * i.skuNum, 0)
);
const totalPayable = computed(() =>
  checkoutLines.value.reduce((s, i) => s + i.skuPrice * i.skuNum, 0)
);
const totalDiscount = computed(() => Math.max(0, totalOriginal.value - totalPayable.value));

const selectedAddress = computed(
  () =>
    orderStore.addresses.find((a) => a.id === selectedAddressId.value) ||
    orderStore.addresses.find((a) => a.isDefault) ||
    orderStore.addresses[0] ||
    null
);

function resetAddrForm(): void {
  editingAddressId.value = null;
  addrForm.receiver = '';
  addrForm.phone = '';
  addrForm.province = '';
  addrForm.city = '';
  addrForm.detail = '';
  addrForm.tag = '家';
  addrForm.isDefault = false;
  addrApiError.value = '';
}

function toggleAddressEditor(): void {
  if (showNewAddress.value) {
    showNewAddress.value = false;
    resetAddrForm();
  } else {
    resetAddrForm();
    showNewAddress.value = true;
  }
}

function startEditAddress(addr: AddressItem): void {
  editingAddressId.value = addr.id;
  const parts = (addr.region || '').trim().split(/\s+/);
  addrForm.receiver = addr.receiver;
  addrForm.phone = addr.phone;
  addrForm.province = addr.province || parts[0] || '';
  addrForm.city = addr.city || parts[1] || '';
  addrForm.detail = addr.detail;
  addrForm.tag = addr.tag || '家';
  addrForm.isDefault = addr.isDefault;
  addrApiError.value = '';
  showNewAddress.value = true;
}

async function handleSaveAddress(): Promise<void> {
  if (!validateAddressForm() || savingAddr.value) return;
  savingAddr.value = true;
  addrApiError.value = '';
  try {
    const payload = {
      receiver: addrForm.receiver.trim(),
      phone: addrForm.phone.trim(),
      province: addrForm.province,
      city: addrForm.city,
      region: `${addrForm.province} ${addrForm.city}`,
      detail: addrForm.detail.trim(),
      tag: addrForm.tag.trim() || '家',
      isDefault: addrForm.isDefault,
    };
    if (editingAddressId.value !== null) {
      const updatedId = editingAddressId.value;
      await orderStore.updateAddress(updatedId, payload);
      selectedAddressId.value = updatedId;
    } else {
      const created = await orderStore.addAddress(payload);
      selectedAddressId.value = created.id;
    }
    resetAddrForm();
    showNewAddress.value = false;
  } catch (err) {
    addrApiError.value = err instanceof Error ? err.message : '保存收货地址失败';
  } finally {
    savingAddr.value = false;
  }
}

async function handleDeleteAddress(id: number): Promise<void> {
  await orderStore.deleteAddress(id);
  if (editingAddressId.value === id) {
    resetAddrForm();
    showNewAddress.value = false;
  }
  if (selectedAddressId.value === id && orderStore.addresses[0]) {
    selectedAddressId.value = orderStore.addresses[0].id;
  }
}

async function refreshBuyNowSnapshot(): Promise<void> {
  if (!isBuyNowMode.value || !orderStore.buyNowItem) return;
  const snap = orderStore.buyNowItem;
  try {
    const res = await reqGoodsDetail(snap.skuId);
    if (res.code !== 200 || !res.data?.skuInfo) {
      submitError.value = '该商品已下架或不存在，请返回重新选择';
      return;
    }
    const info = res.data.skuInfo;
    const specKey = `${snap.colorName}__${snap.versionName}`;
    const liveVariant = (info.priceMatrix && info.priceMatrix[specKey]) || info;
    const liveStock = Math.max(0, Number(info.stock ?? 0));
    if (liveStock <= 0) {
      submitError.value = `「${info.skuName}」当前暂时缺货`;
    }
    const clampedQty = liveStock > 0 ? Math.min(snap.skuNum, liveStock) : snap.skuNum;
    orderStore.setBuyNowItem({
      ...snap,
      skuName: info.skuName,
      imgUrl: info.skuDefaultImg,
      specLabel: liveVariant.specLabel || snap.specLabel,
      skuPrice: liveVariant.price,
      originalPrice: liveVariant.originalPrice,
      skuNum: clampedQty,
      subsidyEligible: Boolean(liveVariant.subsidyEligible),
      subsidyAmount: liveVariant.subsidyAmount || 0,
      isFlashSale: Boolean(liveVariant.isFlashSale),
      flashDiscountText: liveVariant.flashDiscountText || '',
    });
  } catch {
    // ignore network error
  }
}

async function confirmSubmitOrder(): Promise<void> {
  showPayConfirm.value = false;
  if (!selectedAddress.value) return;
  submitting.value = true;
  submitError.value = '';
  try {
    const order = await orderStore.submitOrder({
      addressId: selectedAddress.value.id,
      paymentMethod: paymentMethod.value,
      buyNow: isBuyNowMode.value,
    });
    await cartStore.fetchCart().catch(() => {});
    router.replace({ name: 'orders', query: { highlight: order.orderNo } });
  } catch (err) {
    submitError.value = err instanceof Error ? err.message : '订单提交失败';
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  await Promise.all([
    orderStore.fetchAddresses().catch(() => {}),
    isBuyNowMode.value ? refreshBuyNowSnapshot() : cartStore.fetchCart().catch(() => {}),
    reqRegions()
      .then((res) => {
        if (res.code === 200 && Array.isArray(res.data)) {
          regionList.value = res.data;
        }
      })
      .catch(() => {}),
  ]);
  const def = orderStore.addresses.find((a) => a.isDefault) || orderStore.addresses[0];
  if (def) selectedAddressId.value = def.id;
});
</script>

<style lang="less" scoped>
.checkout-page {
  margin-top: 20px;
  margin-bottom: 40px;

  .page-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    .head-left {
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

    .back-link {
      font-size: 13px;
      color: #666;
    }
  }

  .empty-block {
    background: #ffffff;
    border-radius: 16px;
    padding: 60px 20px;
    text-align: center;

    p {
      color: #6b7280;
      margin-bottom: 16px;
    }

    .empty-actions {
      display: flex;
      justify-content: center;
      gap: 12px;
    }

    .go-btn {
      display: inline-block;
      height: 38px;
      line-height: 38px;
      padding: 0 24px;
      border-radius: 19px;
      background: #ff0f23;
      color: #ffffff;
      font-weight: 600;

      &.outline {
        background: #ffffff;
        border: 1px solid #dfe2ea;
        color: #505259;
        line-height: 36px;
      }
    }
  }

  .panel-card,
  .summary-card {
    background: #ffffff;
    border-radius: 16px;
    padding: 22px 24px;
    margin-bottom: 16px;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
  }

  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    h3 {
      font-size: 16px;
      font-weight: 700;
      color: #1a1a1a;
    }

    .add-addr-btn {
      height: 30px;
      padding: 0 12px;
      border-radius: 8px;
      border: 1px solid #dfe2ea;
      background: #ffffff;
      color: #505259;
      font-size: 12px;
      font-weight: 600;

      &:hover {
        border-color: #ff0f23;
        color: #ff0f23;
      }
    }
  }

  .addr-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;

    .addr-card {
      padding: 14px 16px;
      border-radius: 12px;
      border: 1.5px solid #eceef3;
      background: #fafbfc;
      cursor: pointer;
      transition: all 0.16s ease;

      &.active {
        border-color: #ff0f23;
        background: #fff8f8;
      }

      .addr-top {
        display: flex;
        align-items: center;
        gap: 8px;

        strong {
          font-size: 14px;
          color: #1a1a1a;
        }

        .addr-phone {
          font-size: 13px;
          color: #6b7280;
        }

        .addr-tag {
          padding: 1px 7px;
          border-radius: 4px;
          background: #ff0f23;
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;

          &.muted {
            background: #e5e7ef;
            color: #505259;
          }
        }
      }

      .addr-detail {
        margin-top: 8px;
        font-size: 13px;
        color: #505259;
      }

      .addr-ops {
        margin-top: 10px;
        display: flex;
        gap: 12px;

        .op-link {
          border: none;
          background: transparent;
          font-size: 12px;
          color: #6b7280;
          padding: 0;

          &:hover {
            color: #ff0f23;
          }

          &.danger:hover {
            color: #dc2626;
          }
        }
      }
    }
  }

  .new-addr-form {
    margin-top: 16px;
    padding: 16px;
    border-radius: 12px;
    background: #f8f9fc;
    border: 1px solid #eceef3;

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;

      .field {
        display: flex;
        flex-direction: column;
        gap: 6px;

        &.full {
          grid-column: span 2;
        }

        label {
          font-size: 12px;
          font-weight: 600;
          color: #505259;

          .req {
            color: #ff0f23;
          }
        }

        input {
          height: 38px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid #dfe2ea;
          background: #ffffff;
          color: #1a1a1a;
          font-size: 13px;
          outline: none;
          transition: border-color 0.16s ease, box-shadow 0.16s ease;

          &:focus {
            border-color: #ff0f23;
            box-shadow: 0 0 0 3px rgba(255, 15, 35, 0.08);
          }

          &:disabled {
            background: #f3f4f6;
            color: #9ca3af;
            cursor: not-allowed;
          }
        }

        &.has-error input {
          border-color: #ef4444;
          background-color: #fffafa;
        }

        .field-err {
          font-size: 11px;
          color: #dc2626;
          line-height: 1.4;
        }

        .tag-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;

          .tag-preset {
            height: 32px;
            padding: 0 14px;
            border-radius: 16px;
            border: 1px solid #dfe2ea;
            background: #ffffff;
            color: #505259;
            font-size: 12px;
            font-weight: 600;

            &.active {
              border-color: #ff0f23;
              background: #fff2f3;
              color: #ff0f23;
            }
          }

          .tag-input {
            width: 140px;
            height: 32px;
            font-size: 12px;
          }
        }
      }
    }

    .form-api-err {
      margin-top: 10px;
      padding: 8px 12px;
      border-radius: 8px;
      background: #fef2f2;
      color: #dc2626;
      font-size: 12px;
      font-weight: 500;
    }

    .form-foot {
      margin-top: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;

      .default-check {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #505259;

        input {
          accent-color: #ff0f23;
        }
      }

      .save-addr-btn {
        height: 34px;
        padding: 0 18px;
        border: none;
        border-radius: 17px;
        background: #ff0f23;
        color: #ffffff;
        font-size: 13px;
        font-weight: 600;

        &:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }
      }
    }
  }

  .pay-methods {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;

    .pay-pill {
      height: 38px;
      padding: 0 18px;
      border-radius: 10px;
      border: 1.5px solid #e2e5ed;
      background: #ffffff;
      color: #26282e;
      font-size: 13px;
      font-weight: 600;

      &.active {
        border-color: #ff0f23;
        background: #fff2f3;
        color: #ff0f23;
      }
    }
  }

  .order-items {
    .order-line {
      display: grid;
      grid-template-columns: 68px minmax(0, 1fr) 110px 60px 110px;
      align-items: center;
      gap: 14px;
      padding: 12px 0;
      border-bottom: 1px solid #f2f3f7;

      &:last-child {
        border-bottom: none;
      }

      .line-img {
        width: 68px;
        height: 68px;
        object-fit: contain;
        border-radius: 8px;
        background: #f8f9fb;
        padding: 4px;
        border: 1px solid #eceef3;
      }

      .line-info {
        min-width: 0;

        .line-title {
          font-size: 14px;
          font-weight: 500;
          color: #1a1a1a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .line-meta {
          margin-top: 6px;
          display: flex;
          align-items: center;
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

      .line-price {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        font-size: 13px;
      }

      .line-qty {
        text-align: center;
        color: #6b7280;
      }

      .line-sum {
        text-align: right;
        font-size: 15px;
        font-weight: 700;
        color: #ff0f23;
      }
    }
  }

  .summary-card {
    .summary-rows {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-bottom: 16px;
      border-bottom: 1px solid #f0f1f5;

      .s-row {
        display: flex;
        justify-content: space-between;
        font-size: 13px;
        color: #505259;

        &.discount {
          color: #047857;
          font-weight: 600;
        }
      }
    }

    .submit-bar {
      padding-top: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;

      .bar-addr {
        font-size: 12px;
        color: #6b7280;
      }

      .bar-right {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 18px;
        margin-left: auto;

        .payable-wrap {
          display: flex;
          align-items: baseline;
          gap: 8px;

          .payable-label {
            font-size: 13px;
            color: #505259;
          }
        }

        .submit-err {
          font-size: 12px;
          color: #ff0f23;
        }

        .submit-order-btn {
          height: 44px;
          padding: 0 32px;
          border: none;
          border-radius: 22px;
          background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
          color: #ffffff;
          font-size: 15px;
          font-weight: 700;
          box-shadow: 0 6px 18px rgba(255, 15, 35, 0.25);

          &:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
        }
      }
    }
  }
}

@media (max-width: 760px) {
  .checkout-page {
    .addr-grid,
    .new-addr-form .form-grid {
      grid-template-columns: 1fr;

      .field.full {
        grid-column: span 1;
      }
    }

    .order-items .order-line {
      grid-template-columns: 60px 1fr;

      .line-price,
      .line-qty,
      .line-sum {
        grid-column: 2;
        text-align: left;
        align-items: flex-start;
      }
    }
  }
}
</style>
