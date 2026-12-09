<template>
  <span class="info-tip" tabindex="0" :aria-label="text">
    <span class="info-icon" aria-hidden="true">i</span>
    <span class="tip-bubble" :class="`tip-${placement}`" role="tooltip">{{ text }}</span>
  </span>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    text: string;
    placement?: 'top' | 'bottom' | 'right';
  }>(),
  {
    placement: 'top',
  }
);
</script>

<style lang="less" scoped>
.info-tip {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  vertical-align: middle;
  outline: none;
  cursor: help;

  .info-icon {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 1px solid currentColor;
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    opacity: 0.72;
    transition: opacity 0.16s ease;
  }

  .tip-bubble {
    position: absolute;
    z-index: 1500;
    width: max-content;
    max-width: 260px;
    padding: 8px 11px;
    border-radius: 8px;
    background: rgba(24, 26, 32, 0.94);
    color: #ffffff;
    font-size: 12px;
    font-weight: 400;
    line-height: 1.5;
    white-space: normal;
    text-align: left;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.16s ease, transform 0.16s ease;

    &.tip-top {
      bottom: calc(100% + 8px);
      left: 50%;
      transform: translateX(-50%) translateY(4px);
    }

    &.tip-bottom {
      top: calc(100% + 8px);
      left: 50%;
      transform: translateX(-50%) translateY(-4px);
    }

    &.tip-right {
      left: calc(100% + 8px);
      top: 50%;
      transform: translateY(-50%) translateX(-4px);
    }
  }

  &:hover .info-icon,
  &:focus .info-icon {
    opacity: 1;
  }

  &:hover .tip-bubble,
  &:focus .tip-bubble {
    opacity: 1;
    visibility: visible;

    &.tip-top,
    &.tip-bottom {
      transform: translateX(-50%) translateY(0);
    }

    &.tip-right {
      transform: translateY(-50%) translateX(0);
    }
  }
}
</style>
