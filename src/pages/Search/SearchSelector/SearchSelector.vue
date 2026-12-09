<template>
  <div class="selector-card">
    <div class="filter-row brand-row" v-if="searchStore.trademarkList.length">
      <div class="filter-key">品牌</div>
      <div class="filter-val">
        <ul class="brand-grid">
          <li
            v-for="trademark in searchStore.trademarkList"
            :key="trademark.tmId"
            @click="emit('trademarkInfo', trademark)"
          >
            {{ trademark.tmName }}
          </li>
        </ul>
      </div>
    </div>

    <div class="filter-row" v-for="attr in searchStore.attrsList" :key="attr.attrId">
      <div class="filter-key">{{ attr.attrName }}</div>
      <div class="filter-val">
        <ul class="attr-pills">
          <li
            v-for="(attrValue, index) in attr.attrValueList"
            :key="index"
            @click="emit('attrInfo', attr, attrValue)"
          >
            <a href="javascript:;" @click.prevent>{{ attrValue }}</a>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSearchStore } from '@/stores/search';
import type { AttrItem, TrademarkItem } from '@/types/mall';

const searchStore = useSearchStore();

const emit = defineEmits<{
  trademarkInfo: [trademark: TrademarkItem];
  attrInfo: [attr: AttrItem, attrValue: string];
}>();
</script>

<style lang="less" scoped>
.selector-card {
  background: #ffffff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);

  .filter-row {
    display: flex;
    border-bottom: 1px solid #f2f3f7;

    &:last-child {
      border-bottom: none;
    }

    .filter-key {
      width: 112px;
      flex-shrink: 0;
      background: #f8f9fc;
      padding: 12px 14px;
      font-size: 13px;
      font-weight: 600;
      color: #505259;
      display: flex;
      align-items: center;
    }

    .filter-val {
      flex: 1;
      padding: 10px 16px;
    }
  }

  .brand-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    li {
      min-width: 88px;
      height: 34px;
      padding: 0 14px;
      border-radius: 8px;
      border: 1px solid #eceef3;
      background: #ffffff;
      color: #1a1a1a;
      font-size: 13px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.18s ease;

      &:hover {
        border-color: #ff0f23;
        color: #ff0f23;
        background: #fff5f6;
      }
    }
  }

  .attr-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    li a {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 14px;
      background: #f5f6fa;
      color: #505259;
      font-size: 12px;
      transition: all 0.16s ease;

      &:hover {
        background: #fff2f3;
        color: #ff0f23;
      }
    }
  }
}

@media (max-width: 640px) {
  .selector-card .filter-row {
    flex-direction: column;

    .filter-key {
      width: 100%;
      padding: 8px 14px;
    }
  }
}
</style>
