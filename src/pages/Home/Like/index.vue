<template>
  <!-- 为你推荐：简洁高密度 5 列商品流 -->
  <section class="jd-feed">
    <div class="py-container">
      <div class="feed-shell">
        <div class="feed-header">
          <div class="feed-title-wrap">
            <span class="bar"></span>
            <h3>为你推荐</h3>
          </div>
          <div class="feed-actions">
            <button type="button" class="shuffle-btn" @click="shuffleFeed">
              ↻ 换一换
            </button>
            <router-link to="/search" class="more-link">全部 ›</router-link>
          </div>
        </div>

        <div class="feed-grid">
          <router-link
            v-for="item in displayGoods"
            :key="item.id"
            :to="`/detail/${item.id}`"
            class="product-card"
          >
            <div class="img-box">
              <span class="corner-pill corner-out" v-if="(item.stock ?? 1) <= 0">
                暂时缺货
              </span>
              <span class="corner-pill corner-subsidy" v-else-if="item.subsidyEligible">
                国补 -¥{{ item.subsidyAmount }}
              </span>
              <span class="corner-pill corner-flash" v-else-if="item.isFlashSale">
                {{ item.flashDiscountText }}
              </span>
              <img :src="item.defaultImg" :alt="item.title" loading="lazy" />
            </div>
            <div class="info-box">
              <p class="title">{{ item.title }}</p>
              <div class="price-row">
                <div class="jd-price">
                  <span class="jd-yen">¥</span>
                  <span class="jd-int">{{ item.price }}</span>
                  <span class="jd-dec">.00</span>
                </div>
                <span
                  class="jd-orig-price"
                  v-if="item.originalPrice && item.originalPrice > item.price"
                >¥{{ item.originalPrice }}</span>
              </div>
            </div>
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useHomeStore } from '@/stores/home';
import type { GoodsItem } from '@/types/mall';

const homeStore = useHomeStore();
const offset = ref(0);

const displayGoods = computed(() => {
  const all = homeStore.homeCatalog;
  if (!all.length) return [];
  const count = Math.min(10, all.length);
  const list: GoodsItem[] = [];
  for (let i = 0; i < count; i++) {
    list.push(all[(offset.value + i) % all.length]);
  }
  return list;
});

function shuffleFeed(): void {
  const len = homeStore.homeCatalog.length;
  if (!len) return;
  offset.value = (offset.value + 5) % len;
}

onMounted(() => {
  homeStore.fetchHomeCatalog().catch(() => {});
});
</script>

<style lang="less" scoped>
.jd-feed {
  margin-top: 20px;

  .feed-shell {
    background: #ffffff;
    border-radius: 16px;
    padding: 20px;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
  }

  .feed-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    .feed-title-wrap {
      display: flex;
      align-items: center;
      gap: 10px;

      .bar {
        width: 4px;
        height: 20px;
        border-radius: 2px;
        background: #ff0f23;
      }

      h3 {
        font-size: 20px;
        font-weight: 700;
        color: #1a1a1a;
      }
    }

    .feed-actions {
      display: flex;
      align-items: center;
      gap: 12px;

      .shuffle-btn {
        height: 30px;
        padding: 0 14px;
        border-radius: 15px;
        border: 1px solid #e5e7ef;
        background: #f8f9fc;
        color: #505259;
        font-size: 12px;
        font-weight: 500;
        transition: all 0.18s ease;

        &:hover {
          border-color: #ff0f23;
          color: #ff0f23;
          background: #fff5f6;
        }
      }

      .more-link {
        font-size: 13px;
        color: #666;
        font-weight: 500;

        &:hover {
          color: #ff0f23;
        }
      }
    }
  }

  .feed-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 14px;

    .product-card {
      min-width: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      background: #ffffff;
      border-radius: 12px;
      padding: 10px;
      border: 1px solid #f0f1f5;
      transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;

      &:hover {
        border-color: #ff0f23;
        box-shadow: 2px 4px 16px rgba(0, 0, 0, 0.12);
        transform: translateY(-2px);

        .img-box img {
          transform: scale(1.04);
        }
      }

      .img-box {
        position: relative;
        width: 100%;
        aspect-ratio: 1 / 1;
        border-radius: 8px;
        background: #f8f9fb;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 10px;

        .corner-pill {
          position: absolute;
          top: 8px;
          left: 8px;
          z-index: 2;
          padding: 2px 8px;
          border-radius: 10px;
          font-size: 11px;
          font-weight: 700;
          color: #ffffff;
        }

        .corner-subsidy {
          background: linear-gradient(90deg, #009e60 0%, #00c47d 100%);
        }

        .corner-flash {
          background: linear-gradient(90deg, #ff5e00 0%, #ff0f23 100%);
        }

        .corner-out {
          background: rgba(31, 41, 55, 0.82);
        }

        img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
          transition: transform 0.28s ease;
        }
      }

      .info-box {
        padding-top: 10px;
        display: flex;
        flex-direction: column;
        flex: 1;

        .title {
          font-size: 14px;
          font-weight: 500;
          line-height: 21px;
          color: #1f1f1f;
          height: 42px;
          overflow: hidden;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .price-row {
          margin-top: 10px;
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 4px 8px;
        }
      }
    }
  }
}

@media (max-width: 1024px) {
  .jd-feed .feed-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .jd-feed {
    .feed-shell {
      padding: 14px;
    }

    .feed-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;

      .product-card .info-box {
        .title {
          font-size: 13px;
          line-height: 19px;
          height: 38px;
        }

        .price-row .jd-price .jd-int {
          font-size: 17px;
        }
      }
    }
  }
}
</style>
