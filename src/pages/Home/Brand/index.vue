<template>
  <!-- 站内真实品牌精选墙（点击直达对应品牌筛选结果） -->
  <section class="jd-brand" v-if="homeStore.brands.length">
    <div class="py-container">
      <div class="brand-shell">
        <div class="brand-head">
          <span class="bar"></span>
          <h3>精选品牌</h3>
        </div>
        <ul class="brand-list">
          <li v-for="brand in homeStore.brands" :key="brand.tmId">
            <router-link
              class="brand-item"
              :to="{ name: 'search', query: { trademark: brand.trademarkValue } }"
              :title="`查看 ${brand.tmName} 全部商品`"
            >
              <strong class="brand-en" :style="{ color: brand.accent }">{{ brand.enName }}</strong>
              <span class="brand-cn">{{ brand.tmName }} · {{ brand.count }}款</span>
            </router-link>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useHomeStore } from '@/stores/home';

const homeStore = useHomeStore();

onMounted(() => {
  homeStore.fetchBrands().catch(() => {});
});
</script>

<style lang="less" scoped>
.jd-brand {
  margin-top: 20px;

  .brand-shell {
    background: #ffffff;
    border-radius: 16px;
    padding: 18px 20px;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);

    .brand-head {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;

      .bar {
        width: 4px;
        height: 18px;
        border-radius: 2px;
        background: #ff0f23;
      }

      h3 {
        font-size: 18px;
        font-weight: 700;
        color: #1a1a1a;
      }
    }

    .brand-list {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;

      .brand-item {
        min-width: 0;
        overflow: hidden;
        height: 62px;
        border-radius: 10px;
        background: #f8f9fb;
        border: 1px solid #f0f1f5;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        padding: 8px 10px;
        transition: all 0.18s ease;

        .brand-en {
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 14px;
          font-weight: 800;
          letter-spacing: 0.4px;
        }

        .brand-cn {
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 11px;
          color: #7c828d;
        }

        &:hover {
          background: #ffffff;
          border-color: rgba(255, 15, 35, 0.35);
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.06);
          transform: translateY(-1px);

          .brand-cn {
            color: #ff0f23;
          }
        }
      }
    }
  }
}

@media (max-width: 820px) {
  .jd-brand .brand-shell .brand-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .jd-brand .brand-shell {
    padding: 14px;
  }
}
</style>
