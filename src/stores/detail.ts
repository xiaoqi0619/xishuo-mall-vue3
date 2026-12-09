import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  reqAddFavorite,
  reqCreateProductReview,
  reqGoodsDetail,
  reqRemoveFavorite,
} from '@/api';
import type { SkuDetailResponse } from '@/types/mall';

export const useDetailStore = defineStore('detail', () => {
  const detail = ref<SkuDetailResponse | null>(null);
  const loading = ref(false);

  const categoryView = computed(() => detail.value?.categoryView || null);
  const skuInfo = computed(() => detail.value?.skuInfo || null);
  const spuSaleAttrList = computed(() => detail.value?.spuSaleAttrList || []);
  const specs = computed(() => detail.value?.specs || []);
  const reviews = computed(() => detail.value?.reviews || null);
  const relatedGoods = computed(() => detail.value?.relatedGoods || []);
  const isFavorited = computed(() => Boolean(detail.value?.isFavorited));
  const reviewEligibility = computed(() => detail.value?.reviewEligibility || null);

  async function fetchDetail(skuId: number | string): Promise<void> {
    loading.value = true;
    try {
      const res = await reqGoodsDetail(skuId);
      if (res.code === 200 && res.data) {
        detail.value = res.data;
      } else {
        detail.value = null;
      }
    } finally {
      loading.value = false;
    }
  }

  async function submitReview(
    skuId: number | string,
    payload: { rating: number; content: string; spec?: string }
  ): Promise<void> {
    const res = await reqCreateProductReview(skuId, payload);
    if (res.code !== 200 || !res.data) {
      throw new Error(res.message || '发表评价失败');
    }
    if (detail.value) {
      detail.value = {
        ...detail.value,
        reviews: res.data.reviews,
        reviewEligibility: res.data.reviewEligibility,
      };
    }
  }

  async function toggleFavorite(skuId: number | string): Promise<boolean> {
    const nextState = !isFavorited.value;
    const res = nextState ? await reqAddFavorite(skuId) : await reqRemoveFavorite(skuId);
    if (res.code !== 200 || !res.data) {
      throw new Error(res.message || '操作收藏失败');
    }
    if (detail.value) {
      detail.value = {
        ...detail.value,
        isFavorited: res.data.isFavorited,
      };
    }
    return res.data.isFavorited;
  }

  return {
    detail,
    loading,
    categoryView,
    skuInfo,
    spuSaleAttrList,
    specs,
    reviews,
    relatedGoods,
    isFavorited,
    reviewEligibility,
    fetchDetail,
    submitReview,
    toggleFavorite,
  };
});
