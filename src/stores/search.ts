import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { reqSearchList } from '@/api';
import type { SearchQueryParams, SearchResponse } from '@/types/mall';

export const useSearchStore = defineStore('search', () => {
  const result = ref<SearchResponse | null>(null);
  const loading = ref(false);

  const goodsList = computed(() => result.value?.goodsList || []);
  const trademarkList = computed(() => result.value?.trademarkList || []);
  const attrsList = computed(() => result.value?.attrsList || []);
  const total = computed(() => result.value?.total || 0);
  const flashMeta = computed(() => result.value?.flashMeta || null);

  async function fetchSearchList(params: SearchQueryParams): Promise<void> {
    loading.value = true;
    try {
      const res = await reqSearchList(params);
      if (res.code === 200 && res.data) {
        result.value = res.data;
      }
    } finally {
      loading.value = false;
    }
  }

  return {
    result,
    loading,
    goodsList,
    trademarkList,
    attrsList,
    total,
    flashMeta,
    fetchSearchList,
  };
});
