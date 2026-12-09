<template>
  <div class="spec-preview">
    <img v-if="imgObj.imgUrl" :src="imgObj.imgUrl" alt="商品大图" />
    <div class="event" @mousemove="handler"></div>
    <div class="big" v-if="imgObj.imgUrl">
      <img :src="imgObj.imgUrl" ref="bigRef" alt="商品放大图" />
    </div>
    <div class="mask" ref="maskRef"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { SkuImage } from '@/types/mall';

const props = withDefaults(
  defineProps<{
    skuImageList: SkuImage[];
    activeIndex?: number;
  }>(),
  {
    activeIndex: 0,
  }
);

const maskRef = ref<HTMLElement | null>(null);
const bigRef = ref<HTMLImageElement | null>(null);

const imgObj = computed<Partial<SkuImage>>(
  () => props.skuImageList[props.activeIndex] || props.skuImageList[0] || {}
);

function handler(event: MouseEvent): void {
  const mask = maskRef.value;
  const big = bigRef.value;
  if (!mask || !big) return;
  let left = event.offsetX - mask.offsetWidth / 2;
  let top = event.offsetY - mask.offsetHeight / 2;
  if (left < 0) left = 0;
  if (left > mask.offsetWidth) left = mask.offsetWidth;
  if (top < 0) top = 0;
  if (top > mask.offsetHeight) top = mask.offsetHeight;
  mask.style.left = `${left}px`;
  mask.style.top = `${top}px`;
  big.style.left = `${-2 * left}px`;
  big.style.top = `${-2 * top}px`;
}
</script>

<style lang="less" scoped>
.spec-preview {
  position: relative;
  width: 100%;
  max-width: 420px;
  aspect-ratio: 1 / 1;
  border-radius: 12px;
  border: 1px solid #eceef3;
  background: #f8f9fb;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;

  > img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }

  .event {
    width: 100%;
    height: 100%;
    position: absolute;
    top: 0;
    left: 0;
    z-index: 10;
    cursor: crosshair;
  }

  .mask {
    width: 50%;
    height: 50%;
    background-color: rgba(255, 15, 35, 0.14);
    border: 1px solid rgba(255, 15, 35, 0.45);
    border-radius: 6px;
    position: absolute;
    left: 0;
    top: 0;
    display: none;
    pointer-events: none;
  }

  .big {
    width: 100%;
    height: 100%;
    position: absolute;
    top: 0;
    left: calc(100% + 14px);
    border-radius: 12px;
    border: 1px solid #e5e7ef;
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
    overflow: hidden;
    z-index: 20;
    display: none;
    background: #ffffff;

    img {
      width: 200%;
      max-width: 200%;
      height: 200%;
      object-fit: contain;
      position: absolute;
      left: 0;
      top: 0;
    }
  }

  .event:hover ~ .mask,
  .event:hover ~ .big {
    display: block;
  }
}

@media (max-width: 960px) {
  .spec-preview .event:hover ~ .mask,
  .spec-preview .event:hover ~ .big {
    display: none;
  }
}
</style>
