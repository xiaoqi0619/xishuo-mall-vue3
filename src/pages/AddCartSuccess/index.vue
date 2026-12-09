<template>
  <div class="cart-complete-page py-container">
    <div class="complete-card">
      <div class="status-row">
        <span class="check-circle" aria-hidden="true">✓</span>
        <h3>已加入购物车</h3>
      </div>

      <div class="goods-box" v-if="skuInfo && skuInfo.id">
        <div class="left-good">
          <div class="left-pic">
            <img :src="skuInfo.skuDefaultImg" :alt="skuInfo.skuName" />
          </div>
          <div class="right-info">
            <p class="title">{{ skuInfo.skuName }}</p>
            <p class="spec-line" v-if="skuInfo.specLabel">{{ skuInfo.specLabel }}</p>
            <div class="meta-line">
              <div class="jd-price">
                <span class="jd-yen">¥</span>
                <span class="jd-int">{{ skuInfo.price }}</span>
                <span class="jd-dec">.00</span>
              </div>
              <span
                class="jd-orig-price"
                v-if="skuInfo.originalPrice && skuInfo.price != null && skuInfo.originalPrice > skuInfo.price"
              >¥{{ skuInfo.originalPrice }}.00</span>
              <span class="jd-tag jd-tag--subsidy" v-if="skuInfo.subsidyEligible">
                国补 -¥{{ skuInfo.subsidyAmount }}
              </span>
              <span class="jd-tag jd-tag--flash" v-else-if="skuInfo.isFlashSale">
                {{ skuInfo.flashDiscountText }}
              </span>
              <span class="qty-pill">×{{ route.query.skuNum || 1 }}</span>
            </div>
          </div>
        </div>

        <div class="right-actions">
          <router-link class="btn-outline" :to="`/detail/${skuInfo.id}`">
            查看详情
          </router-link>
          <router-link class="btn-primary" to="/shopcart">
            去购物车结算 ›
          </router-link>
        </div>
      </div>

      <div class="goods-box fallback-box" v-else>
        <p class="fallback-text">商品已成功保存在您的购物车中，可随时前往查看或结算。</p>
        <div class="right-actions">
          <router-link class="btn-outline" to="/search">
            继续逛逛
          </router-link>
          <router-link class="btn-primary" to="/shopcart">
            去购物车结算 ›
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import type { SkuInfo } from '@/types/mall';

const route = useRoute();

const skuInfo = computed<Partial<SkuInfo>>(() => {
  try {
    const raw = sessionStorage.getItem('SKUINFO');
    return raw ? (JSON.parse(raw) as Partial<SkuInfo>) : {};
  } catch {
    return {};
  }
});
</script>

<style lang="less" scoped>
.cart-complete-page {
  margin-top: 28px;
  margin-bottom: 40px;

  .complete-card {
    background: #ffffff;
    border-radius: 16px;
    padding: 28px 32px;
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);

    .status-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-bottom: 20px;
      border-bottom: 1px solid #f0f1f5;

      .check-circle {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: #00bb80;
        color: #ffffff;
        font-size: 18px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      h3 {
        font-size: 19px;
        font-weight: 700;
        color: #1a1a1a;
      }
    }

    .goods-box {
      padding-top: 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 24px;

      &.fallback-box {
        .fallback-text {
          font-size: 14px;
          color: #505259;
        }
      }

      .left-good {
        display: flex;
        align-items: center;
        gap: 18px;
        flex: 1;
        min-width: 260px;

        .left-pic {
          width: 84px;
          height: 84px;
          flex-shrink: 0;
          border-radius: 10px;
          background: #f8f9fb;
          border: 1px solid #eceef3;
          padding: 8px;
          display: flex;
          align-items: center;
          justify-content: center;

          img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
        }

        .right-info {
          min-width: 0;

          .title {
            font-size: 15px;
            font-weight: 600;
            color: #1a1a1a;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .spec-line {
            margin-top: 6px;
            display: inline-block;
            padding: 2px 9px;
            border-radius: 6px;
            background: #f5f6fa;
            color: #6b7280;
            font-size: 12px;
          }

          .meta-line {
            margin-top: 10px;
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;

            .qty-pill {
              padding: 2px 10px;
              border-radius: 12px;
              background: #f5f6fa;
              color: #505259;
              font-size: 12px;
              font-weight: 600;
            }
          }
        }
      }

      .right-actions {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-shrink: 0;

        .btn-outline {
          height: 42px;
          line-height: 40px;
          padding: 0 22px;
          border-radius: 21px;
          border: 1px solid #dfe2ea;
          background: #ffffff;
          color: #505259;
          font-size: 14px;
          font-weight: 600;

          &:hover {
            border-color: #ff0f23;
            color: #ff0f23;
          }
        }

        .btn-primary {
          height: 42px;
          line-height: 42px;
          padding: 0 28px;
          border-radius: 21px;
          background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          box-shadow: 0 6px 16px rgba(255, 15, 35, 0.25);
        }
      }
    }
  }
}
</style>
