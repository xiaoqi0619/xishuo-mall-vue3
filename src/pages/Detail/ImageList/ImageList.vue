<template>
  <div class="thumb-strip">
    <button
      v-for="(slide, index) in skuImageList"
      :key="slide.id"
      type="button"
      class="thumb-item"
      :class="{ active: activeIndex === index }"
      @click="emit('select', index)"
    >
      <img :src="slide.imgUrl" alt="商品缩略图" />
    </button>
  </div>
</template>

<script setup lang="ts">
import type { SkuImage } from '@/types/mall';

withDefaults(
  defineProps<{
    skuImageList: SkuImage[];
    activeIndex?: number;
  }>(),
  {
    activeIndex: 0,
  }
);

const emit = defineEmits<{
  select: [index: number];
}>();
</script>

<style lang="less" scoped>
.thumb-strip {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 4px;

  .thumb-item {
    width: 68px;
    height: 68px;
    flex-shrink: 0;
    border-radius: 8px;
    border: 2px solid #eceef3;
    background: #f8f9fb;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: border-color 0.16s ease;

    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }

    &:hover,
    &.active {
      border-color: #ff0f23;
      background: #ffffff;
    }
  }
}
</style>
