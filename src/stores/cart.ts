import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  reqAddOrUpdateCart,
  reqBatchDeleteCart,
  reqCartList,
  reqCheckAllCart,
  reqCheckCartItem,
  reqDeleteCartItem,
} from '@/api';
import { getToken } from '@/utils/token';
import type { CartItem } from '@/types/mall';

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([]);
  const loading = ref(false);

  const totalCount = computed(() =>
    items.value.reduce((sum, item) => sum + Number(item.skuNum || 0), 0)
  );

  const availableItems = computed(() =>
    items.value.filter((item) => item.isAvailable !== false)
  );

  const checkedItems = computed(() =>
    availableItems.value.filter((item) => Number(item.isChecked) === 1)
  );

  const checkedCount = computed(() =>
    checkedItems.value.reduce((sum, item) => sum + Number(item.skuNum || 0), 0)
  );

  const totalPayable = computed(() =>
    checkedItems.value.reduce((sum, item) => sum + Number(item.skuNum) * Number(item.skuPrice), 0)
  );

  const totalOriginal = computed(() =>
    checkedItems.value.reduce(
      (sum, item) => sum + Number(item.skuNum) * Number(item.originalPrice || item.skuPrice),
      0
    )
  );

  const totalSaved = computed(() => Math.max(0, totalOriginal.value - totalPayable.value));

  const isAllChecked = computed(
    () =>
      availableItems.value.length > 0 &&
      availableItems.value.every((item) => Number(item.isChecked) === 1)
  );

  function clearCart(): void {
    items.value = [];
  }

  async function fetchCart(): Promise<void> {
    if (!getToken()) {
      items.value = [];
      return;
    }
    loading.value = true;
    try {
      const res = await reqCartList();
      if (res.code === 200 && Array.isArray(res.data) && res.data[0]) {
        items.value = res.data[0].cartInfoList || [];
      } else {
        items.value = [];
      }
    } finally {
      loading.value = false;
    }
  }

  async function addToCart(payload: {
    skuId: number | string;
    skuNum: number;
    colorName?: string;
    versionName?: string;
    cartItemId?: number;
  }): Promise<void> {
    const res = await reqAddOrUpdateCart(payload.skuId, payload.skuNum, {
      colorName: payload.colorName,
      versionName: payload.versionName,
      cartItemId: payload.cartItemId,
    });
    if (res.code !== 200) {
      throw new Error(res.message || '操作购物车失败');
    }
    await fetchCart();
  }

  async function removeItem(itemId: number): Promise<void> {
    const res = await reqDeleteCartItem(itemId);
    if (res.code !== 200) throw new Error(res.message || '删除失败');
    await fetchCart();
  }

  async function batchRemove(itemIds: number[]): Promise<void> {
    if (itemIds.length === 0) return;
    const res = await reqBatchDeleteCart(itemIds);
    if (res.code !== 200) throw new Error(res.message || '批量删除失败');
    await fetchCart();
  }

  async function toggleCheck(itemId: number, checked: boolean): Promise<void> {
    const res = await reqCheckCartItem(itemId, checked ? 1 : 0);
    if (res.code !== 200) throw new Error(res.message || '更新勾选失败');
    await fetchCart();
  }

  async function toggleAll(checked: boolean): Promise<void> {
    const res = await reqCheckAllCart(checked ? 1 : 0);
    if (res.code !== 200) throw new Error(res.message || '更新全选失败');
    await fetchCart();
  }

  return {
    items,
    loading,
    totalCount,
    checkedItems,
    checkedCount,
    totalPayable,
    totalOriginal,
    totalSaved,
    isAllChecked,
    clearCart,
    fetchCart,
    addToCart,
    removeItem,
    batchRemove,
    toggleCheck,
    toggleAll,
  };
});
