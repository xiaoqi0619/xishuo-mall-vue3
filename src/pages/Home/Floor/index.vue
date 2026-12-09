<template>
  <!-- 京东风楼层专区卡片（图片直达详情页，标题与分类栏直达对应列表） -->
  <section class="jd-floor" v-if="list && list.name">
    <div class="py-container">
      <div class="floor-shell">
        <div class="floor-head">
          <router-link
            class="floor-title"
            :to="{ name: 'search', query: list.titleQuery }"
            :title="`查看全部${list.name}`"
          >
            <span class="accent-bar"></span>
            <h3>{{ list.name }}</h3>
            <span class="title-arrow" aria-hidden="true">›</span>
          </router-link>

          <ul class="nav-tabs" aria-label="楼层分类快捷入口">
            <li v-for="(nav, index) in list.navList" :key="index">
              <router-link
                :to="{ name: 'search', query: nav.query }"
                :class="{ 'tab-subsidy': nav.subsidy }"
              >
                <span v-if="nav.subsidy" class="subsidy-dot" aria-hidden="true"></span>
                {{ nav.text }}
              </router-link>
            </li>
          </ul>
        </div>

        <div class="floor-body">
          <!-- 左侧快捷分类标签 + 精选单品卡片 -->
          <div class="floor-left">
            <ul class="keyword-chips">
              <li v-for="(kw, index) in list.keywords" :key="index">
                <router-link
                  :to="{ name: 'search', query: kw.query }"
                  :class="{ 'chip-subsidy': kw.subsidy }"
                >
                  {{ kw.text }}
                </router-link>
              </li>
            </ul>

            <router-link
              v-if="list.leftProduct"
              :to="`/detail/${list.leftProduct.skuId}`"
              class="left-card"
              :title="list.leftProduct.title"
            >
              <span
                class="corner-badge corner-out"
                v-if="(list.leftProduct.stock ?? 1) <= 0"
              >
                暂时缺货
              </span>
              <span
                class="corner-badge corner-subsidy"
                v-else-if="list.leftProduct.subsidyEligible"
              >
                国补 -¥{{ list.leftProduct.subsidyAmount }}
              </span>
              <span
                class="corner-badge corner-flash"
                v-else-if="list.leftProduct.isFlashSale"
              >
                {{ list.leftProduct.flashDiscountText }}
              </span>
              <div class="thumb-wrap">
                <img :src="list.leftProduct.imgUrl" :alt="list.leftProduct.title" loading="lazy" />
              </div>
              <div class="card-meta">
                <p class="card-name">{{ list.leftProduct.shortTitle }}</p>
                <div class="card-price">
                  <span class="cur-price"><em>¥</em>{{ list.leftProduct.price }}</span>
                  <span
                    class="orig-price"
                    v-if="list.leftProduct.originalPrice > list.leftProduct.price"
                  >¥{{ list.leftProduct.originalPrice }}</span>
                </div>
              </div>
            </router-link>
          </div>

          <!-- 中间主推商品轮播 -->
          <div class="floor-banner">
            <div class="swiper" ref="swiperRef">
              <div class="swiper-wrapper">
                <div
                  class="swiper-slide"
                  v-for="slide in list.carouselList"
                  :key="slide.skuId"
                >
                  <router-link
                    :to="`/detail/${slide.skuId}`"
                    class="banner-card"
                    :title="slide.title"
                  >
                    <span
                      class="corner-badge corner-out"
                      v-if="(slide.stock ?? 1) <= 0"
                    >
                      暂时缺货
                    </span>
                    <span
                      class="corner-badge corner-subsidy"
                      v-else-if="slide.subsidyEligible"
                    >
                      国补 -¥{{ slide.subsidyAmount }}
                    </span>
                    <span
                      class="corner-badge corner-flash"
                      v-else-if="slide.isFlashSale"
                    >
                      {{ slide.flashDiscountText }}
                    </span>
                    <div class="banner-img">
                      <img :src="slide.imgUrl" :alt="slide.title" loading="lazy" />
                    </div>
                    <div class="banner-info">
                      <p class="banner-name">{{ slide.shortTitle }}</p>
                      <div class="card-price">
                        <span class="cur-price lg"><em>¥</em>{{ slide.price }}</span>
                        <span
                          class="orig-price"
                          v-if="slide.originalPrice > slide.price"
                        >¥{{ slide.originalPrice }}</span>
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

          <!-- 右侧三列精选宫格 -->
          <div class="floor-grid">
            <div class="grid-col">
              <router-link
                v-for="item in list.gridLeft"
                :key="item.skuId"
                :to="`/detail/${item.skuId}`"
                class="tile"
                :title="item.title"
              >
                <span class="corner-badge corner-out" v-if="(item.stock ?? 1) <= 0">
                  暂时缺货
                </span>
                <span class="corner-badge corner-subsidy" v-else-if="item.subsidyEligible">
                  国补 -¥{{ item.subsidyAmount }}
                </span>
                <span class="corner-badge corner-flash" v-else-if="item.isFlashSale">
                  {{ item.flashDiscountText }}
                </span>
                <div class="tile-img">
                  <img :src="item.imgUrl" :alt="item.title" loading="lazy" />
                </div>
                <div class="tile-meta">
                  <p class="tile-name">{{ item.shortTitle }}</p>
                  <div class="card-price">
                    <span class="cur-price"><em>¥</em>{{ item.price }}</span>
                    <span
                      class="orig-price"
                      v-if="item.originalPrice > item.price"
                    >¥{{ item.originalPrice }}</span>
                  </div>
                </div>
              </router-link>
            </div>

            <div class="grid-col tall" v-if="list.bigProduct">
              <router-link
                :to="`/detail/${list.bigProduct.skuId}`"
                class="tile full"
                :title="list.bigProduct.title"
              >
                <span
                  class="corner-badge corner-out"
                  v-if="(list.bigProduct.stock ?? 1) <= 0"
                >
                  暂时缺货
                </span>
                <span
                  class="corner-badge corner-subsidy"
                  v-else-if="list.bigProduct.subsidyEligible"
                >
                  国补 -¥{{ list.bigProduct.subsidyAmount }}
                </span>
                <span
                  class="corner-badge corner-flash"
                  v-else-if="list.bigProduct.isFlashSale"
                >
                  {{ list.bigProduct.flashDiscountText }}
                </span>
                <div class="tile-img tall-img">
                  <img :src="list.bigProduct.imgUrl" :alt="list.bigProduct.title" loading="lazy" />
                </div>
                <div class="tile-meta tall-meta">
                  <p class="tile-name tall-name">{{ list.bigProduct.shortTitle }}</p>
                  <div class="card-price">
                    <span class="cur-price lg"><em>¥</em>{{ list.bigProduct.price }}</span>
                    <span
                      class="orig-price"
                      v-if="list.bigProduct.originalPrice > list.bigProduct.price"
                    >¥{{ list.bigProduct.originalPrice }}</span>
                  </div>
                </div>
              </router-link>
            </div>

            <div class="grid-col">
              <router-link
                v-for="item in list.gridRight"
                :key="item.skuId"
                :to="`/detail/${item.skuId}`"
                class="tile"
                :title="item.title"
              >
                <span class="corner-badge corner-out" v-if="(item.stock ?? 1) <= 0">
                  暂时缺货
                </span>
                <span class="corner-badge corner-subsidy" v-else-if="item.subsidyEligible">
                  国补 -¥{{ item.subsidyAmount }}
                </span>
                <span class="corner-badge corner-flash" v-else-if="item.isFlashSale">
                  {{ item.flashDiscountText }}
                </span>
                <div class="tile-img">
                  <img :src="item.imgUrl" :alt="item.title" loading="lazy" />
                </div>
                <div class="tile-meta">
                  <p class="tile-name">{{ item.shortTitle }}</p>
                  <div class="card-price">
                    <span class="cur-price"><em>¥</em>{{ item.price }}</span>
                    <span
                      class="orig-price"
                      v-if="item.originalPrice > item.price"
                    >¥{{ item.originalPrice }}</span>
                  </div>
                </div>
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import Swiper from 'swiper';
import { Navigation, Pagination } from 'swiper/modules';
import type { FloorData } from '@/types/mall';

const props = defineProps<{
  list: FloorData;
}>();

const swiperRef = ref<HTMLElement | null>(null);
const paginationRef = ref<HTMLElement | null>(null);
const prevRef = ref<HTMLElement | null>(null);
const nextRef = ref<HTMLElement | null>(null);
let swiperInstance: Swiper | null = null;

onMounted(() => {
  if (!props.list?.carouselList?.length) return;
  nextTick(() => {
    if (!swiperRef.value) return;
    swiperInstance = new Swiper(swiperRef.value, {
      modules: [Navigation, Pagination],
      loop: props.list.carouselList.length > 1,
      pagination: {
        el: paginationRef.value,
        clickable: true,
      },
      navigation: {
        nextEl: nextRef.value,
        prevEl: prevRef.value,
      },
    });
  });
});

onBeforeUnmount(() => {
  if (swiperInstance) {
    swiperInstance.destroy(true, true);
    swiperInstance = null;
  }
});
</script>

<style lang="less">
.jd-floor {
  margin-top: 20px;

  .floor-shell {
    background: #ffffff;
    border-radius: 16px;
    padding: 20px;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
  }

  .floor-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    margin-bottom: 16px;
    gap: 12px;

    .floor-title {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      text-decoration: none;
      flex-shrink: 0;

      .accent-bar {
        width: 4px;
        height: 20px;
        border-radius: 2px;
        background: #ff0f23;
      }

      h3 {
        font-size: 20px;
        font-weight: 700;
        color: #1a1a1a;
        transition: color 0.18s ease;
      }

      .title-arrow {
        font-size: 18px;
        line-height: 1;
        color: #9ca3af;
        transition: transform 0.18s ease, color 0.18s ease;
      }

      &:hover {
        h3,
        .title-arrow {
          color: #ff0f23;
        }

        .title-arrow {
          transform: translateX(2px);
        }
      }
    }

    .nav-tabs {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      justify-content: flex-start;
      gap: 6px;

      li a {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 12px;
        border-radius: 14px;
        font-size: 13px;
        color: #505259;
        background: #f7f8fb;
        transition: all 0.18s ease;

        &:hover {
          color: #ff0f23;
          background: #fff1f2;
        }

        &.tab-subsidy {
          background: #ecfdf5;
          color: #047857;
          font-weight: 600;

          .subsidy-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #10b981;
          }

          &:hover {
            background: #059669;
            color: #ffffff;

            .subsidy-dot {
              background: #ffffff;
            }
          }
        }
      }
    }
  }

  .corner-badge {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 2;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.4;
    white-space: nowrap;

    &.corner-subsidy {
      background: #059669;
      color: #ffffff;
    }

    &.corner-flash {
      background: #ff0f23;
      color: #ffffff;
    }

    &.corner-out {
      background: rgba(31, 41, 55, 0.82);
      color: #ffffff;
    }
  }

  .card-price {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 2px 6px;

    .cur-price {
      font-size: 16px;
      font-weight: 800;
      color: #ff0f23;
      font-variant-numeric: tabular-nums;

      em {
        font-style: normal;
        font-size: 12px;
        margin-right: 1px;
      }

      &.lg {
        font-size: 20px;
      }
    }

    .orig-price {
      font-size: 11px;
      color: #9ca3af;
      text-decoration: line-through;
      font-variant-numeric: tabular-nums;
    }
  }

  .floor-body {
    height: 388px;
    display: flex;
    gap: 12px;

    .floor-left {
      width: 220px;
      height: 100%;
      flex-shrink: 0;
      border-radius: 12px;
      background: #f7f8fb;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow: hidden;

      .keyword-chips {
        flex-shrink: 0;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 7px;

        li a {
          display: block;
          text-align: center;
          padding: 5px 4px;
          border-radius: 8px;
          background: #ffffff;
          color: #505259;
          font-size: 12px;
          border: 1px solid #eceef3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          transition: all 0.18s ease;

          &:hover {
            border-color: #ff0f23;
            color: #ff0f23;
          }

          &.chip-subsidy {
            background: #ecfdf5;
            border-color: #a7f3d0;
            color: #047857;
            font-weight: 600;

            &:hover {
              background: #059669;
              border-color: #059669;
              color: #ffffff;
            }
          }
        }
      }

      .left-card {
        position: relative;
        flex: 1;
        min-height: 0;
        border-radius: 10px;
        background: #ffffff;
        border: 1px solid #eceef3;
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        overflow: hidden;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;

        &:hover {
          border-color: rgba(255, 15, 35, 0.4);
          box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);

          img {
            transform: scale(1.04);
          }

          .card-name {
            color: #ff0f23;
          }
        }

        .thumb-wrap {
          flex: 1;
          min-height: 0;
          height: 150px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px 0;
          overflow: hidden;

          img {
            max-width: 100%;
            max-height: 146px;
            width: auto;
            height: auto;
            object-fit: contain;
            transition: transform 0.25s ease;
          }
        }

        .card-meta {
          flex-shrink: 0;
          margin-top: 6px;

          .card-name {
            font-size: 12px;
            color: #26282e;
            font-weight: 500;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-bottom: 4px;
            transition: color 0.18s ease;
          }
        }
      }
    }

    .floor-banner {
      width: 318px;
      flex-shrink: 0;
      height: 100%;
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid #eceef3;
      background: #ffffff;

      .swiper {
        width: 100%;
        height: 100%;
      }

      .swiper-slide {
        height: 100%;
      }

      .banner-card {
        position: relative;
        width: 100%;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background: linear-gradient(180deg, #f8fafc 0%, #ffffff 55%);
        padding: 18px 20px 36px;

        &:hover {
          .banner-img img {
            transform: scale(1.04);
          }

          .banner-name {
            color: #ff0f23;
          }
        }

        .banner-img {
          flex: 1;
          min-height: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px 8px 8px;
          overflow: hidden;

          img {
            max-width: 220px;
            max-height: 220px;
            width: auto;
            height: auto;
            object-fit: contain;
            transition: transform 0.25s ease;
          }
        }

        .banner-info {
          flex-shrink: 0;
          padding-top: 10px;
          border-top: 1px solid #f2f3f7;

          .banner-name {
            font-size: 15px;
            font-weight: 600;
            color: #1a1a1a;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-bottom: 6px;
            transition: color 0.18s ease;
          }
        }
      }

      .swiper-pagination {
        bottom: 10px;
      }

      .swiper-pagination-bullet-active {
        background: #ff0f23;
      }

      .swiper-button-prev,
      .swiper-button-next {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: rgba(15, 23, 42, 0.24);
        color: #ffffff;
        transition: background 0.18s ease;

        &:hover {
          background: rgba(15, 23, 42, 0.48);
        }

        &::after {
          font-size: 12px;
          font-weight: 700;
        }
      }
    }

    .floor-grid {
      flex: 1;
      min-width: 0;
      height: 100%;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      grid-template-rows: minmax(0, 1fr);
      gap: 10px;
      overflow: hidden;

      .grid-col {
        display: grid;
        grid-template-rows: repeat(2, minmax(0, 1fr));
        gap: 10px;
        height: 100%;
        min-width: 0;
        min-height: 0;

        &.tall {
          grid-template-rows: minmax(0, 1fr);
        }

        .tile {
          position: relative;
          height: 100%;
          min-height: 0;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #eceef3;
          background: #ffffff;
          padding: 10px 12px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;

          &:hover {
            border-color: rgba(255, 15, 35, 0.4);
            box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
            transform: translateY(-1px);

            .tile-img img {
              transform: scale(1.04);
            }

            .tile-name {
              color: #ff0f23;
            }
          }

          .tile-img {
            flex: 1;
            min-height: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 14px 4px 2px;
            overflow: hidden;

            img {
              max-width: 100%;
              max-height: 104px;
              width: auto;
              height: auto;
              object-fit: contain;
              transition: transform 0.25s ease;
            }

            &.tall-img {
              padding: 26px 8px 10px;

              img {
                max-height: 244px;
              }
            }
          }

          .tile-meta {
            flex-shrink: 0;
            margin-top: 6px;

            .tile-name {
              font-size: 12px;
              color: #26282e;
              font-weight: 500;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              margin-bottom: 3px;
              transition: color 0.18s ease;

              &.tall-name {
                font-size: 14px;
                font-weight: 600;
                margin-bottom: 6px;
              }
            }

            &.tall-meta {
              padding-top: 10px;
              border-top: 1px solid #f2f3f7;
            }
          }
        }
      }
    }
  }
}

@media (max-width: 1180px) and (min-width: 1025px) {
  .jd-floor .floor-body {
    .floor-left {
      width: 196px;
    }

    .floor-banner {
      width: 272px;
    }
  }
}

@media (max-width: 1024px) {
  .jd-floor .floor-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;

    .nav-tabs {
      width: 100%;
      justify-content: flex-start;
    }
  }

  .jd-floor .floor-body {
    height: auto;
    flex-direction: column;

    .floor-left {
      width: 100%;
      height: auto;

      .keyword-chips {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .left-card {
        flex-direction: row;
        align-items: center;
        justify-content: flex-start;
        gap: 14px;
        height: 116px;
        padding: 12px 14px;

        .corner-badge {
          top: 8px;
          left: 8px;
          right: auto;
        }

        .thumb-wrap {
          flex: 0 0 88px;
          width: 88px;
          height: 88px;
          padding: 0;

          img {
            max-height: 84px;
          }
        }

        .card-meta {
          flex: 1;
          min-width: 0;
          margin-top: 0;

          .card-name {
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 8px;
          }
        }
      }
    }

    .floor-banner {
      width: 100%;
      height: 300px;
    }

    .floor-grid {
      width: 100%;
      height: auto;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-rows: auto;
      gap: 10px;
      overflow: visible;

      .grid-col {
        display: contents;

        .tile {
          min-width: 0;
          height: 212px;
          padding: 12px;

          .tile-img {
            padding: 16px 4px 4px;

            img {
              max-height: 118px;
            }
          }

          &.full {
            order: 10;
            grid-column: 1 / -1;
            height: 136px;
            flex-direction: row;
            align-items: center;
            justify-content: flex-start;
            gap: 14px;
            padding: 12px 14px;

            .corner-badge {
              top: 8px;
              left: 8px;
              right: auto;
            }

            .tile-img.tall-img {
              flex: 0 0 96px;
              width: 96px;
              height: 96px;
              padding: 0;

              img {
                max-height: 92px;
              }
            }

            .tile-meta.tall-meta {
              flex: 1;
              min-width: 0;
              margin-top: 0;
              padding-top: 0;
              border-top: none;

              .tile-name.tall-name {
                font-size: 14px;
                margin-bottom: 8px;
              }
            }
          }
        }
      }
    }
  }
}

@media (max-width: 640px) {
  .jd-floor {
    .floor-shell {
      padding: 14px;
    }

    .floor-head .nav-tabs {
      gap: 6px;

      li a {
        padding: 4px 10px;
        font-size: 12px;
      }
    }

    .floor-body {
      gap: 10px;

      .floor-banner {
        height: 268px;
      }

      .floor-grid .grid-col .tile {
        padding: 10px;
      }
    }
  }
}
</style>
