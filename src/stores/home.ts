import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  reqBrandWall,
  reqCategoryList,
  reqFlashSale,
  reqFloorList,
  reqHeroBanners,
  reqSearchList,
} from '@/api';
import type {
  BrandCard,
  CategoryNode,
  FlashSaleData,
  FloorData,
  GoodsItem,
  HeroBanner,
} from '@/types/mall';

export const useHomeStore = defineStore('home', () => {
  const categoryList = ref<CategoryNode[]>([]);
  const banners = ref<HeroBanner[]>([]);
  const floors = ref<FloorData[]>([]);
  const brands = ref<BrandCard[]>([]);
  const flashSale = ref<FlashSaleData | null>(null);
  const homeCatalog = ref<GoodsItem[]>([]);

  // 并发请求去重：避免首页多个区块同时挂载时重复拉取同一份在售商品目录
  let catalogPending: Promise<void> | null = null;
  let brandsPending: Promise<void> | null = null;

  async function fetchCategoryList(): Promise<void> {
    if (categoryList.value.length > 0) return;
    const res = await reqCategoryList();
    if (res.code === 200 && Array.isArray(res.data)) {
      categoryList.value = res.data.slice(0, 15);
    }
  }

  async function fetchBanners(): Promise<void> {
    const res = await reqHeroBanners();
    if (res.code === 200 && Array.isArray(res.data)) {
      banners.value = res.data;
    }
  }

  async function fetchFloors(): Promise<void> {
    const res = await reqFloorList();
    if (res.code === 200 && Array.isArray(res.data)) {
      floors.value = res.data;
    }
  }

  async function fetchBrands(): Promise<void> {
    if (brandsPending) return brandsPending;
    brandsPending = (async () => {
      const res = await reqBrandWall();
      if (res.code === 200 && Array.isArray(res.data)) {
        brands.value = res.data;
      }
    })().finally(() => {
      brandsPending = null;
    });
    return brandsPending;
  }

  async function fetchFlashSale(): Promise<void> {
    const res = await reqFlashSale();
    if (res.code === 200 && res.data) {
      flashSale.value = res.data;
    }
  }

  async function fetchHomeCatalog(): Promise<void> {
    if (catalogPending) return catalogPending;
    catalogPending = (async () => {
      const res = await reqSearchList({ pageNo: 1, pageSize: 200, order: '1:desc' });
      if (res.code === 200 && res.data?.goodsList) {
        homeCatalog.value = res.data.goodsList;
      }
    })().finally(() => {
      catalogPending = null;
    });
    return catalogPending;
  }

  return {
    categoryList,
    banners,
    floors,
    brands,
    flashSale,
    homeCatalog,
    fetchCategoryList,
    fetchBanners,
    fetchFloors,
    fetchBrands,
    fetchFlashSale,
    fetchHomeCatalog,
  };
});
