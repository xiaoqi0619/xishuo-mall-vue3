<template>
  <!-- 京东风商品分类与频道导航栏 -->
  <div class="type-nav">
    <div class="container nav-inner">
      <div class="category-trigger" @mouseleave="leaveIndex" @mouseenter="enterShow">
        <router-link to="/search" class="all" title="点击查看全部商品列表" @click="onAllClick">
          <span class="all-icon" aria-hidden="true">☰</span>
          <span>全部商品分类</span>
        </router-link>

        <Transition name="sort">
          <div class="sort" v-show="show">
            <div class="all-sort-list2" @click="goSearch">
              <div
                class="item"
                v-for="(c1, index) in homeStore.categoryList"
                :key="c1.categoryId"
                :class="{ cur: currentIndex === index }"
              >
                <h3 @mouseenter="changeIndex(index)">
                  <a
                    href="javascript:;"
                    :data-categoryname="c1.categoryName"
                    :data-category1id="c1.categoryId"
                  >{{ c1.categoryName }}</a>
                  <span class="arrow" aria-hidden="true">›</span>
                </h3>

                <!-- 二级、三级分类浮层 -->
                <div
                  class="item-list"
                  :style="{ display: currentIndex === index ? 'block' : 'none' }"
                >
                  <div class="flyout-header">
                    <span class="flyout-title">{{ c1.categoryName }}</span>
                  </div>
                  <div
                    class="subitem"
                    v-for="c2 in c1.categoryChild"
                    :key="c2.categoryId"
                  >
                    <dl class="fore">
                      <dt>
                        <a
                          href="javascript:;"
                          :data-categoryname="c2.categoryName"
                          :data-category2id="c2.categoryId"
                        >{{ c2.categoryName }} ›</a>
                      </dt>
                      <dd>
                        <em v-for="c3 in c2.categoryChild" :key="c3.categoryId">
                          <a
                            href="javascript:;"
                            :data-categoryname="c3.categoryName"
                            :data-category3id="c3.categoryId"
                          >{{ c3.categoryName }}</a>
                        </em>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>

      <!-- 频道快捷入口 -->
      <nav class="channel-nav" aria-label="热门频道">
        <a
          v-for="ch in channels"
          :key="ch.label"
          href="javascript:;"
          :class="{ highlight: ch.highlight, 'subsidy-nav': ch.subsidy }"
          @click.prevent="goChannel(ch)"
        >
          <span v-if="ch.subsidy" class="subsidy-dot"></span>
          {{ ch.label }}
        </a>
      </nav>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useHomeStore } from '@/stores/home';
import { throttle } from '@/utils/throttle';

interface ChannelLink {
  label: string;
  subsidy?: boolean;
  highlight?: boolean;
  flash?: boolean;
  category1Id?: number;
  categoryName?: string;
}

const route = useRoute();
const router = useRouter();
const homeStore = useHomeStore();

const currentIndex = ref(-1);
const show = ref(route.name === 'home');

const channels: ChannelLink[] = [
  { label: '国家补贴', subsidy: true },
  { label: '今日必抢', highlight: true, flash: true },
  { label: '手机数码', category1Id: 1, categoryName: '手机数码' },
  { label: '家用电器', category1Id: 2, categoryName: '家用电器' },
  { label: '电脑办公', category1Id: 3, categoryName: '电脑办公' },
  { label: '宠物生活', category1Id: 15, categoryName: '宠物生活' },
  { label: '运动户外', category1Id: 7, categoryName: '运动户外' },
];

watch(
  () => route.name,
  (name) => {
    show.value = name === 'home';
    currentIndex.value = -1;
  }
);

onMounted(() => {
  homeStore.fetchCategoryList().catch(() => {});
});

const changeIndex = throttle((index: number) => {
  currentIndex.value = index;
}, 40);

function enterShow(): void {
  show.value = true;
}

function leaveIndex(): void {
  currentIndex.value = -1;
  if (route.name !== 'home') {
    show.value = false;
  }
}

function onAllClick(): void {
  currentIndex.value = -1;
  if (route.name !== 'home') {
    show.value = false;
  }
}

function goSearch(event: MouseEvent): void {
  const el = event.target as HTMLElement | null;
  if (!el) return;
  const { categoryname, category1id, category2id, category3id } = el.dataset;
  if (!categoryname) return;

  const query: Record<string, string> = { categoryName: categoryname };
  if (category1id) query.category1Id = category1id;
  else if (category2id) query.category2Id = category2id;
  else if (category3id) query.category3Id = category3id;

  const kw = typeof route.params.keyword === 'string' && route.params.keyword ? route.params.keyword : '';
  if (kw) {
    router.push({ name: 'search', params: { keyword: kw }, query });
  } else {
    router.push({ name: 'search', query });
  }
  currentIndex.value = -1;
  if (route.name !== 'home') {
    show.value = false;
  }
}

function goChannel(ch: ChannelLink): void {
  if (ch.subsidy) {
    router.push({ name: 'search', query: { subsidy: '1', categoryName: '国家补贴' } });
  } else if (ch.flash) {
    router.push({ name: 'search', query: { flash: '1', categoryName: '今日必抢' } });
  } else if (ch.category1Id && ch.categoryName) {
    router.push({
      name: 'search',
      query: { category1Id: String(ch.category1Id), categoryName: ch.categoryName },
    });
  }
}
</script>

<style lang="less" scoped>
.type-nav {
  background: #ffffff;
  border-bottom: 1px solid #eceef3;
  position: relative;
  z-index: 1200;

  .nav-inner {
    display: flex;
    align-items: center;
    height: 46px;
    gap: 24px;
  }

  .category-trigger {
    position: relative;
    width: 224px;
    flex-shrink: 0;
    height: 100%;

    .all {
      height: 46px;
      padding: 0 18px;
      border-radius: 10px 10px 0 0;
      background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
      color: #ffffff;
      font-size: 14px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      transition: filter 0.16s ease;

      &:hover {
        color: #ffffff;
        filter: brightness(1.04);
      }

      .all-icon {
        font-size: 15px;
      }
    }

    .sort {
      position: absolute;
      left: 0;
      top: 46px;
      width: 224px;
      height: 469px;
      background: #ffffff;
      border-radius: 0 0 12px 12px;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.1);
      border: 1px solid #eceef3;
      border-top: none;
      padding: 6px 0;
      z-index: 1300;

      .all-sort-list2 {
        height: 100%;
        display: flex;
        flex-direction: column;

        .item {
          flex: 1;
          min-height: 0;

          h3 {
            height: 100%;
            padding: 0 14px 0 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-size: 13px;
            font-weight: 500;
            transition: background 0.15s ease;

            a {
              color: #26282e;
              flex: 1;
            }

            .arrow {
              color: #c2c6d0;
              font-size: 14px;
            }
          }

          &.cur h3 {
            background: #fff2f3;

            a,
            .arrow {
              color: #ff0f23;
              font-weight: 600;
            }
          }

          .item-list {
            display: none;
            position: absolute;
            left: 222px;
            top: 0;
            width: 720px;
            min-height: 469px;
            background: #ffffff;
            border: 1px solid #eceef3;
            border-radius: 0 12px 12px 12px;
            box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12);
            padding: 18px 24px;
            z-index: 1400;

            .flyout-header {
              padding-bottom: 12px;
              margin-bottom: 12px;
              border-bottom: 1px solid #f2f3f7;

              .flyout-title {
                font-size: 15px;
                font-weight: 700;
                color: #1a1a1a;
              }
            }

            .subitem {
              margin-bottom: 12px;

              .fore {
                display: flex;
                align-items: flex-start;
                gap: 14px;

                dt {
                  width: 96px;
                  flex-shrink: 0;
                  text-align: right;
                  line-height: 26px;

                  a {
                    font-size: 13px;
                    font-weight: 700;
                    color: #1a1a1a;

                    &:hover {
                      color: #ff0f23;
                    }
                  }
                }

                dd {
                  flex: 1;
                  display: flex;
                  flex-wrap: wrap;
                  gap: 6px 14px;
                  line-height: 26px;

                  em a {
                    font-size: 13px;
                    color: #505259;

                    &:hover {
                      color: #ff0f23;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  .channel-nav {
    display: flex;
    align-items: center;
    gap: 24px;
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }

    a {
      font-size: 14px;
      font-weight: 600;
      color: #1a1a1a;
      white-space: nowrap;
      transition: color 0.16s ease;

      &:hover {
        color: #ff0f23;
      }

      &.highlight {
        color: #ff0f23;
      }

      &.subsidy-nav {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        padding: 0 12px;
        border-radius: 14px;
        background: linear-gradient(90deg, #009e60 0%, #00c47d 100%);
        color: #ffffff;
        font-size: 13px;
        font-weight: 700;
        box-shadow: 0 3px 10px rgba(0, 168, 112, 0.24);

        .subsidy-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #ffffff;
        }

        &:hover {
          color: #ffffff;
          opacity: 0.92;
        }
      }
    }
  }

  .sort-enter-from,
  .sort-leave-to {
    opacity: 0;
    transform: translateY(-4px);
  }

  .sort-enter-active,
  .sort-leave-active {
    transition: opacity 0.16s ease, transform 0.16s ease;
  }
}

@media (max-width: 1024px) {
  .type-nav .category-trigger {
    display: none;
  }
}

@media (max-width: 720px) {
  .type-nav {
    .nav-inner {
      height: auto;
      padding-top: 8px;
      padding-bottom: 8px;
      gap: 0;
    }

    .channel-nav {
      width: 100%;
      flex-wrap: wrap;
      gap: 8px 14px;
      overflow-x: visible;
    }
  }
}
</style>
