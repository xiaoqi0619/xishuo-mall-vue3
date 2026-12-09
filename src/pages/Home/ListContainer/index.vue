<template>
  <!-- 首屏 Hero Bento（实时数据轮播 + 频道直达卡 + 快报） -->
  <div class="list-container py-container">
    <div class="hero-shell">
      <div class="hero-main">
        <!-- 中央圆角轮播图 -->
        <div class="center-banner">
          <div class="swiper" ref="swiperRef">
            <div class="swiper-wrapper">
              <div
                class="swiper-slide"
                v-for="slide in homeStore.banners"
                :key="slide.id"
              >
                <router-link
                  :to="slide.route"
                  class="hero-slide"
                  :class="`theme-${slide.theme}`"
                >
                  <div class="slide-copy">
                    <span class="slide-eyebrow">{{ slide.eyebrow }}</span>
                    <h2>{{ slide.title }}</h2>
                    <p>{{ slide.subtitle }}</p>
                    <span class="slide-cta">{{ slide.ctaText }} ›</span>
                  </div>
                  <div class="slide-visual">
                    <div class="visual-card main-card">
                      <img :src="slide.imgUrl" :alt="slide.title" />
                    </div>
                    <div class="visual-card sub-card" v-if="slide.secondaryImgUrl">
                      <img :src="slide.secondaryImgUrl" :alt="slide.title" />
                    </div>
                  </div>
                </router-link>
              </div>
            </div>
            <div class="swiper-pagination" ref="paginationRef"></div>
            <div class="swiper-button-prev" ref="prevRef" aria-label="上一张"></div>
            <div class="swiper-button-next" ref="nextRef" aria-label="下一张"></div>
          </div>
        </div>

        <!-- 右侧简洁频道卡 + 快报 -->
        <div class="right-bento">
          <div class="promo-stack">
            <router-link
              v-for="card in promoCards"
              :key="card.title"
              :to="card.to"
              class="promo-card"
              :style="{ background: card.bg }"
            >
              <div class="promo-copy">
                <h4>{{ card.title }}</h4>
                <span class="promo-meta" :style="{ color: card.accent }">{{ card.meta }}</span>
              </div>
              <span class="promo-arrow" :style="{ background: card.accent }">›</span>
            </router-link>
          </div>

          <div class="news-card">
            <div class="news-head">
              <h4>快报</h4>
              <router-link to="/search" class="news-more">更多 ›</router-link>
            </div>
            <ul class="news-list">
              <li>
                <router-link :to="{ name: 'search', query: { subsidy: '1', categoryName: '国家补贴' } }">
                  <span class="tag tag-green">国补</span>
                  <span class="text">家电/电脑补15%，手机平板≤6000享补</span>
                </router-link>
              </li>
              <li>
                <router-link :to="{ name: 'search', params: { keyword: '猫粮' } }">
                  <span class="tag">新品</span>
                  <span class="text">全价猫粮 / 幼犬狗粮多规格上新</span>
                </router-link>
              </li>
              <li>
                <router-link :to="{ name: 'search', params: { keyword: '电视' } }">
                  <span class="tag">家电</span>
                  <span class="text">4K Mini LED 与一级能效变频家电直降</span>
                </router-link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Swiper from 'swiper';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import { useHomeStore } from '@/stores/home';

const homeStore = useHomeStore();
const swiperRef = ref<HTMLElement | null>(null);
const paginationRef = ref<HTMLElement | null>(null);
const prevRef = ref<HTMLElement | null>(null);
const nextRef = ref<HTMLElement | null>(null);
let swiperInstance: Swiper | null = null;

const promoCards = [
  {
    title: '国家补贴',
    meta: '补贴 15% · 至高减 1500',
    bg: 'linear-gradient(135deg, #e2fbf0 0%, #f1fdf7 100%)',
    accent: '#009e60',
    to: { name: 'search', query: { subsidy: '1', categoryName: '国家补贴' } },
  },
  {
    title: '智慧家电',
    meta: '电视 · 空调 · 洗衣机',
    bg: 'linear-gradient(135deg, #edf4ff 0%, #f6f9ff 100%)',
    accent: '#2563eb',
    to: { name: 'search', query: { category1Id: '2', categoryName: '家用电器' } },
  },
  {
    title: '电脑办公',
    meta: '轻薄本 · 电竞本',
    bg: 'linear-gradient(135deg, #f4efff 0%, #faf7ff 100%)',
    accent: '#7c3aed',
    to: { name: 'search', query: { category1Id: '3', categoryName: '电脑办公' } },
  },
];

function initSwiper(): void {
  if (swiperInstance) {
    swiperInstance.destroy(true, true);
    swiperInstance = null;
  }
  if (!swiperRef.value || homeStore.banners.length === 0) return;

  swiperInstance = new Swiper(swiperRef.value, {
    modules: [Navigation, Pagination, Autoplay],
    loop: homeStore.banners.length > 1,
    autoplay: {
      delay: 4500,
      disableOnInteraction: false,
    },
    pagination: {
      el: paginationRef.value,
      clickable: true,
    },
    navigation: {
      nextEl: nextRef.value,
      prevEl: prevRef.value,
    },
  });
}

onMounted(() => {
  homeStore.fetchBanners().catch(() => {});
});

watch(
  () => homeStore.banners,
  (list) => {
    if (!list.length) return;
    nextTick(() => initSwiper());
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  if (swiperInstance) {
    swiperInstance.destroy(true, true);
    swiperInstance = null;
  }
});
</script>

<style lang="less">
.list-container {
  padding-top: 12px;

  .hero-shell {
    padding-left: 236px;
    height: 456px;
  }

  .hero-main {
    height: 100%;
    display: flex;
    gap: 12px;
  }

  .center-banner {
    flex: 1;
    min-width: 0;
    height: 100%;
    border-radius: 14px;
    overflow: hidden;
    background: #ffffff;
    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.06);

    .swiper {
      width: 100%;
      height: 100%;
    }

    .swiper-slide {
      height: 100%;
    }

    .hero-slide {
      width: 100%;
      height: 100%;
      padding: 36px 46px 46px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      color: #ffffff;
      position: relative;

      &.theme-emerald {
        background: linear-gradient(130deg, #047857 0%, #059669 52%, #10b981 100%);
      }

      &.theme-crimson {
        background: linear-gradient(130deg, #c8102e 0%, #ff0f23 55%, #ff5a1f 100%);
      }

      &.theme-indigo {
        background: linear-gradient(130deg, #1e293b 0%, #334155 52%, #4f46e5 100%);
      }

      &.theme-amber {
        background: linear-gradient(130deg, #b45309 0%, #d97706 55%, #f59e0b 100%);
      }

      .slide-copy {
        flex: 1;
        min-width: 0;
        z-index: 2;

        .slide-eyebrow {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.2);
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.4px;
        }

        h2 {
          margin-top: 16px;
          font-size: 28px;
          font-weight: 800;
          line-height: 1.3;
          color: #ffffff;
        }

        p {
          margin-top: 10px;
          font-size: 14px;
          line-height: 1.6;
          color: rgba(255, 255, 255, 0.9);
        }

        .slide-cta {
          margin-top: 24px;
          display: inline-flex;
          align-items: center;
          height: 38px;
          padding: 0 22px;
          border-radius: 19px;
          background: #ffffff;
          color: #1a1a1a;
          font-size: 14px;
          font-weight: 700;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.14);
          transition: transform 0.18s ease;
        }
      }

      &:hover .slide-cta {
        transform: translateX(3px);
      }

      .slide-visual {
        width: 240px;
        height: 290px;
        flex-shrink: 0;
        position: relative;

        .visual-card {
          background: #ffffff;
          border-radius: 16px;
          padding: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 14px 32px rgba(15, 23, 42, 0.22);

          img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
        }

        .main-card {
          width: 192px;
          height: 192px;
          position: absolute;
          top: 10px;
          right: 4px;
          z-index: 2;
        }

        .sub-card {
          width: 124px;
          height: 124px;
          position: absolute;
          bottom: 8px;
          left: 0;
          z-index: 3;
          border: 3px solid rgba(255, 255, 255, 0.85);
        }
      }
    }

    .swiper-pagination {
      bottom: 14px;
      text-align: left;
      padding-left: 46px;
    }

    .swiper-pagination-bullet {
      width: 7px;
      height: 7px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.65);
      opacity: 1;
      transition: all 0.25s ease;
    }

    .swiper-pagination-bullet-active {
      width: 20px;
      background: #ffffff;
    }

    .swiper-button-prev,
    .swiper-button-next {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: rgba(15, 23, 42, 0.28);
      color: #ffffff;
      transition: background 0.2s ease;

      &::after {
        font-size: 13px;
        font-weight: 700;
      }

      &:hover {
        background: rgba(15, 23, 42, 0.54);
      }
    }
  }

  .right-bento {
    width: 248px;
    flex-shrink: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 10px;

    .promo-stack {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .promo-card {
      height: 96px;
      border-radius: 12px;
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 3px 12px rgba(15, 23, 42, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.9);
      transition: transform 0.2s ease, box-shadow 0.2s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
      }

      .promo-copy {
        min-width: 0;

        h4 {
          font-size: 17px;
          font-weight: 700;
          color: #1a1a1a;
          line-height: 1.25;
        }

        .promo-meta {
          display: block;
          font-size: 12px;
          font-weight: 600;
          margin-top: 6px;
        }
      }

      .promo-arrow {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        color: #fff;
        font-size: 18px;
        font-weight: 600;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
    }

    .news-card {
      flex: 1;
      background: #ffffff;
      border-radius: 12px;
      padding: 12px 14px;
      box-shadow: 0 3px 12px rgba(15, 23, 42, 0.04);
      display: flex;
      flex-direction: column;
      justify-content: space-between;

      .news-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 8px;
        border-bottom: 1px solid #f2f3f7;

        h4 {
          font-size: 14px;
          font-weight: 700;
          color: #1a1a1a;
        }

        .news-more {
          font-size: 12px;
          color: #8c9099;

          &:hover {
            color: #ff0f23;
          }
        }
      }

      .news-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;

        li a {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: #505259;

          &:hover .text {
            color: #ff0f23;
          }

          .tag {
            flex-shrink: 0;
            font-size: 11px;
            padding: 1px 6px;
            border-radius: 4px;
            background: rgba(255, 15, 35, 0.1);
            color: #ff0f23;
            font-weight: 600;
          }

          .tag-green {
            background: #e6f9f1;
            color: #009e60;
          }

          .text {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
        }
      }
    }
  }
}

@media (max-width: 1024px) {
  .list-container .hero-shell {
    padding-left: 0;
    height: auto;
  }

  .list-container .hero-main {
    flex-direction: column;
  }

  .list-container .center-banner {
    height: 340px;
  }

  .list-container .right-bento {
    width: 100%;
    height: auto;

    .promo-stack {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
    }
  }
}

@media (max-width: 720px) {
  .list-container {
    .center-banner {
      height: auto;

      .hero-slide {
        padding: 22px 18px 40px;

        .slide-visual {
          display: none;
        }

        .slide-copy h2 {
          font-size: 21px;
        }
      }

      .swiper-pagination {
        padding-left: 18px;
      }

      .swiper-button-prev,
      .swiper-button-next {
        display: none;
      }
    }

    .right-bento .promo-stack {
      grid-template-columns: 1fr;
    }
  }
}
</style>
