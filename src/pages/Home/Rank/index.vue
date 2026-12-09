<template>
  <!-- 热卖榜：简洁三Tab榜单 -->
  <section class="jd-rank">
    <div class="py-container">
      <div class="rank-shell">
        <div class="rank-header">
          <div class="rank-title">
            <span class="bar"></span>
            <h3>热卖榜</h3>
          </div>
          <div class="rank-tabs" role="tablist">
            <button
              v-for="(tab, idx) in tabs"
              :key="tab.key"
              type="button"
              role="tab"
              :aria-selected="activeTab === idx"
              :class="['tab-pill', { active: activeTab === idx }]"
              @click="activeTab = idx"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div class="rank-grid">
          <router-link
            v-for="(item, idx) in currentItems"
            :key="item.id"
            :to="`/detail/${item.id}`"
            class="rank-card"
          >
            <span :class="['top-badge', `top-${idx + 1}`]">TOP {{ idx + 1 }}</span>
            <span class="out-badge" v-if="(item.stock ?? 1) <= 0">暂时缺货</span>
            <div class="rank-pic">
              <img :src="item.defaultImg" :alt="item.title" loading="lazy" />
            </div>
            <div class="rank-info">
              <p class="name">{{ item.title }}</p>
              <div class="rank-meta">
                <div class="price-group">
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
                <span class="jd-tag jd-tag--subsidy" v-if="item.subsidyEligible">
                  国补 -¥{{ item.subsidyAmount }}
                </span>
                <span class="jd-tag jd-tag--flash" v-else-if="item.isFlashSale">
                  {{ item.flashDiscountText }}
                </span>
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

const homeStore = useHomeStore();
const activeTab = ref(0);

const tabs = [
  { key: 'hot', label: '热卖' },
  { key: 'deal', label: '低价' },
  { key: 'new', label: '新品' },
];

const currentItems = computed(() => {
  const list = homeStore.homeCatalog.slice();
  if (!list.length) return [];
  if (activeTab.value === 0) {
    return list.sort((a, b) => b.hotScore - a.hotScore).slice(0, 4);
  }
  if (activeTab.value === 1) {
    return list.sort((a, b) => a.price - b.price).slice(0, 4);
  }
  return list.sort((a, b) => b.id - a.id).slice(0, 4);
});

onMounted(() => {
  homeStore.fetchHomeCatalog().catch(() => {});
});
</script>

<style lang="less" scoped>
.jd-rank {
  margin-top: 20px;

  .rank-shell {
    background: #ffffff;
    border-radius: 16px;
    padding: 20px;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
  }

  .rank-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;

    .rank-title {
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

    .rank-tabs {
      display: flex;
      align-items: center;
      gap: 6px;
      background: #f5f6fa;
      padding: 4px;
      border-radius: 20px;

      .tab-pill {
        border: none;
        background: transparent;
        padding: 5px 16px;
        border-radius: 16px;
        font-size: 13px;
        font-weight: 500;
        color: #505259;
        transition: all 0.2s ease;

        &.active {
          background: #ff0f23;
          color: #ffffff;
          font-weight: 600;
        }

        &:not(.active):hover {
          color: #ff0f23;
        }
      }
    }
  }

  .rank-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;

    .rank-card {
      position: relative;
      min-width: 0;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      background: #ffffff;
      border: 1px solid #f0f1f5;
      border-radius: 12px;
      padding: 14px;
      transition: all 0.2s ease;

      &:hover {
        border-color: #ff0f23;
        box-shadow: 2px 4px 16px rgba(0, 0, 0, 0.12);
        transform: translateY(-2px);
      }

      .top-badge {
        position: absolute;
        top: 12px;
        left: 12px;
        z-index: 2;
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 11px;
        font-weight: 700;
        color: #ffffff;
        background: #9ba0aa;

        &.top-1 {
          background: linear-gradient(90deg, #ff0f23 0%, #ff5a36 100%);
        }

        &.top-2 {
          background: linear-gradient(90deg, #f97316 0%, #fb923c 100%);
        }

        &.top-3 {
          background: linear-gradient(90deg, #d97706 0%, #f59e0b 100%);
        }
      }

      .out-badge {
        position: absolute;
        top: 12px;
        right: 12px;
        z-index: 2;
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 11px;
        font-weight: 600;
        color: #ffffff;
        background: rgba(31, 41, 55, 0.82);
      }

      .rank-pic {
        height: 188px;
        border-radius: 10px;
        background: #f8f9fb;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;

        img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
        }
      }

      .rank-info {
        padding-top: 12px;
        min-width: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;

        .name {
          font-size: 14px;
          font-weight: 500;
          color: #1f1f1f;
          line-height: 21px;
          height: 42px;
          overflow: hidden;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .rank-meta {
          margin-top: 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 6px;
          min-width: 0;

          .price-group {
            display: flex;
            align-items: baseline;
            flex-wrap: wrap;
            gap: 4px 6px;
            min-width: 0;
          }
        }
      }
    }
  }
}

@media (max-width: 960px) {
  .jd-rank .rank-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .jd-rank {
    .rank-shell {
      padding: 14px;
    }

    .rank-header {
      flex-wrap: wrap;
      gap: 10px;
    }

    .rank-grid {
      gap: 10px;

      .rank-card {
        padding: 10px;

        .rank-pic {
          height: 132px;
          padding: 10px;
        }

        .rank-info {
          padding-top: 10px;

          .name {
            font-size: 13px;
            line-height: 19px;
            height: 38px;
          }

          .rank-meta {
            margin-top: 8px;

            .price-group .jd-price .jd-int {
              font-size: 17px;
            }
          }
        }
      }
    }
  }
}
</style>
