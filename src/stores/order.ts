import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  reqAddresses,
  reqCreateAddress,
  reqCreateOrder,
  reqDeleteAddress,
  reqOrderRefund,
  reqOrders,
  reqSetDefaultAddress,
  reqUpdateAddress,
  reqUpdateOrderStatus,
} from '@/api';
import type {
  AddressItem,
  BuyNowPayload,
  OrderRecord,
  OrderStatus,
} from '@/types/mall';

const BUY_NOW_KEY = 'XISHUO_BUYNOW_ITEM';

function loadBuyNow(): BuyNowPayload | null {
  try {
    const raw = sessionStorage.getItem(BUY_NOW_KEY);
    return raw ? (JSON.parse(raw) as BuyNowPayload) : null;
  } catch {
    return null;
  }
}

export const useOrderStore = defineStore('order', () => {
  const addresses = ref<AddressItem[]>([]);
  const orders = ref<OrderRecord[]>([]);
  const buyNowItem = ref<BuyNowPayload | null>(loadBuyNow());
  const loading = ref(false);

  function setBuyNowItem(item: BuyNowPayload | null): void {
    buyNowItem.value = item;
    if (item) {
      sessionStorage.setItem(BUY_NOW_KEY, JSON.stringify(item));
    } else {
      sessionStorage.removeItem(BUY_NOW_KEY);
    }
  }

  async function fetchAddresses(): Promise<void> {
    const res = await reqAddresses();
    if (res.code === 200 && Array.isArray(res.data)) {
      addresses.value = res.data;
    }
  }

  async function addAddress(payload: Omit<AddressItem, 'id'>): Promise<AddressItem> {
    const res = await reqCreateAddress(payload);
    if (res.code === 200 && res.data) {
      await fetchAddresses();
      return res.data;
    }
    throw new Error(res.message || '新增地址失败');
  }

  async function updateAddress(id: number, payload: Omit<AddressItem, 'id'>): Promise<void> {
    const res = await reqUpdateAddress(id, payload);
    if (res.code === 200 && Array.isArray(res.data)) {
      addresses.value = res.data;
      return;
    }
    throw new Error(res.message || '修改地址失败');
  }

  async function setDefaultAddress(id: number): Promise<void> {
    const res = await reqSetDefaultAddress(id);
    if (res.code === 200 && Array.isArray(res.data)) {
      addresses.value = res.data;
    }
  }

  async function deleteAddress(id: number): Promise<void> {
    const res = await reqDeleteAddress(id);
    if (res.code === 200 && Array.isArray(res.data)) {
      addresses.value = res.data;
    }
  }

  async function fetchOrders(): Promise<void> {
    loading.value = true;
    try {
      const res = await reqOrders();
      if (res.code === 200 && Array.isArray(res.data)) {
        orders.value = res.data;
      }
    } finally {
      loading.value = false;
    }
  }

  async function submitOrder(payload: {
    addressId: number;
    paymentMethod: string;
    buyNow?: boolean;
  }): Promise<OrderRecord> {
    if (payload.buyNow && !buyNowItem.value) {
      throw new Error('待购买商品会话已结束，请返回商品页重新下单');
    }
    const directItem = payload.buyNow ? buyNowItem.value : null;
    const res = await reqCreateOrder({
      addressId: payload.addressId,
      paymentMethod: payload.paymentMethod,
      buyNowItem: directItem
        ? {
            skuId: directItem.skuId,
            skuNum: directItem.skuNum,
            colorName: directItem.colorName,
            versionName: directItem.versionName,
          }
        : null,
    });
    if (res.code === 200 && res.data) {
      if (payload.buyNow) {
        setBuyNowItem(null);
      }
      return res.data;
    }
    throw new Error(res.message || '提交订单失败');
  }

  async function updateOrderStatus(
    orderNo: string,
    status: Extract<OrderStatus, 'completed' | 'cancelled'>
  ): Promise<void> {
    const res = await reqUpdateOrderStatus(orderNo, status);
    if (res.code === 200) {
      await fetchOrders();
      return;
    }
    throw new Error(res.message || '更新订单状态失败');
  }

  async function requestOrderRefund(
    orderNo: string,
    payload: { reason: string; description?: string }
  ): Promise<void> {
    const res = await reqOrderRefund(orderNo, {
      action: 'request',
      reason: payload.reason,
      description: payload.description || '',
    });
    if (res.code === 200) {
      await fetchOrders();
      return;
    }
    throw new Error(res.message || '申请售后失败');
  }

  async function cancelOrderRefund(orderNo: string): Promise<void> {
    const res = await reqOrderRefund(orderNo, { action: 'cancel' });
    if (res.code === 200) {
      await fetchOrders();
      return;
    }
    throw new Error(res.message || '撤销售后申请失败');
  }

  return {
    addresses,
    orders,
    buyNowItem,
    loading,
    setBuyNowItem,
    fetchAddresses,
    addAddress,
    updateAddress,
    setDefaultAddress,
    deleteAddress,
    fetchOrders,
    submitOrder,
    updateOrderStatus,
    requestOrderRefund,
    cancelOrderRefund,
  };
});
