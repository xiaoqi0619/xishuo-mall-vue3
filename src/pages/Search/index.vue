<template>
  <div class="search-page">
    <TypeNav />
    <div class="main">
      <div class="py-container">
        <!-- 国家补贴紧凑横条 -->
        <div class="promo-strip subsidy-strip" v-if="isSubsidyMode">
          <div class="strip-left">
            <span class="strip-pill">国家补贴</span>
            <h3>补贴 15% · 至高立减 ¥1500</h3>
            <InfoTip
              text="一级能效大家电（冰箱/洗衣机/电视/空调/热水器）及电脑补 15%（上限 ¥1500）；≤¥6000 手机/平板补 15%（上限 ¥500）"
              placement="bottom"
            />
          </div>
          <span class="strip-stat">共 {{ searchStore.total }} 款</span>
        </div>

        <!-- 今日必抢紧凑倒计时横条 -->
        <div class="promo-strip flash-strip" v-else-if="isFlashMode">
          <div class="strip-left">
            <span class="strip-pill">今日必抢</span>
            <h3>{{ flashSlotLabel || '本小时场' }}</h3>
            <InfoTip text="每 1 小时整点随机更新商品并享 8.8–9.6 折限时优惠" placement="bottom" />
          </div>
          <div class="cd-clock" aria-label="本场倒计时">
            <span class="cd-unit">{{ hh }}</span>
            <span class="cd-colon">:</span>
            <span class="cd-unit">{{ mm }}</span>
            <span class="cd-colon">:</span>
            <span class="cd-unit">{{ ss }}</span>
          </div>
        </div>

        <!-- 面包屑与已选条件 -->
        <div class="bread-bar">
          <router-link to="/home" class="crumb-root">首页</router-link>
          <span class="crumb-sep">›</span>
          <span class="crumb-current">商品列表</span>
          <ul class="selected-tags">
            <li
              class="tag-chip"
              :class="{ 'tag-chip--green': isSubsidyMode }"
              v-if="searchParams.categoryName"
            >
              <span>{{ searchParams.categoryName }}</span>
              <button type="button" aria-label="清除分类筛选" @click="removeCategoryName">×</button>
            </li>
            <li class="tag-chip" v-if="searchParams.keyword">
              <span>{{ searchParams.keyword }}</span>
              <button type="button" aria-label="清除关键词筛选" @click="removeKeyword">×</button>
            </li>
            <li class="tag-chip" v-if="searchParams.trademark">
              <span>{{ searchParams.trademark.split(':')[1] }}</span>
              <button type="button" aria-label="清除品牌筛选" @click="removeTradeMark">×</button>
            </li>
            <li
              class="tag-chip"
              v-for="(attrValue, index) in searchParams.props"
              :key="index"
            >
              <span>{{ attrValue.split(':')[1] }}</span>
              <button type="button" aria-label="清除属性筛选" @click="removeAttr(index)">×</button>
            </li>
          </ul>
          <span class="result-count">{{ searchStore.total }} 件</span>
        </div>

        <!-- 品牌与平台属性筛选 -->
        <SearchSelector @trademarkInfo="trademarkInfo" @attrInfo="attrInfo" />

        <!-- 排序栏 + 商品网格 -->
        <div class="details">
          <div class="sort-toolbar">
            <ul class="sort-nav">
              <li :class="{ active: isOne }" @click="changeOrder('1')">
                <a href="javascript:;" @click.prevent>
                  综合
                  <span v-show="isOne" class="sort-arrow">{{ isAsc ? '↑' : '↓' }}</span>
                </a>
              </li>
              <li :class="{ active: isTwo }" @click="changeOrder('2')">
                <a href="javascript:;" @click.prevent>
                  价格
                  <span v-show="isTwo" class="sort-arrow">{{ isAsc ? '↑' : '↓' }}</span>
                </a>
              </li>
            </ul>
          </div>

          <div class="goods-list" v-if="searchStore.goodsList.length">
            <ul class="goods-grid">
              <li v-for="good in searchStore.goodsList" :key="good.id" class="good-card">
                <router-link :to="`/detail/${good.id}`" class="p-img">
                  <span class="corner-badge corner-out" v-if="good.stock !== undefined && good.stock <= 0">
                    暂时缺货
                  </span>
                  <span class="corner-badge corner-subsidy" v-else-if="good.subsidyEligible">
                    国补 -¥{{ good.subsidyAmount }}
                  </span>
                  <span class="corner-badge corner-flash" v-else-if="good.isFlashSale">
                    {{ good.flashDiscountText }}
                  </span>
                  <img :src="good.defaultImg" :alt="good.title" loading="lazy" />
                </router-link>

                <div class="card-body">
                  <div class="price-wrap">
                    <div class="jd-price">
                      <span class="jd-yen">¥</span>
                      <span class="jd-int">{{ good.price }}</span>
                      <span class="jd-dec">.00</span>
                    </div>
                    <span
                      class="jd-orig-price"
                      v-if="good.originalPrice && good.originalPrice > good.price"
                    >¥{{ good.originalPrice }}</span>
                  </div>

                  <router-link :to="`/detail/${good.id}`" class="attr" :title="good.title">
                    {{ good.title }}
                  </router-link>

                  <div class="operate">
                    <button
                      type="button"
                      class="btn-cart"
                      :class="{ added: addedIds[good.id], failed: Boolean(addErrors[good.id]) }"
                      :disabled="good.stock !== undefined && good.stock <= 0"
                      :title="addErrors[good.id] || ''"
                      @click="quickAddCart(good)"
                    >
                      {{
                        good.stock !== undefined && good.stock <= 0
                          ? '暂时缺货'
                          : addErrors[good.id]
                            ? addErrors[good.id].includes('库存')
                              ? '库存不足'
                              : addErrors[good.id].includes('下架')
                                ? '已下架'
                                : '加购失败'
                            : addedIds[good.id]
                              ? '已加入 ✓'
                              : '加入购物车'
                      }}
                    </button>
                    <router-link :to="`/detail/${good.id}`" class="btn-detail">
                      详情
                    </router-link>
                  </div>
                </div>
              </li>
            </ul>
          </div>

          <div class="empty-state" v-else-if="!searchStore.loading">
            <p class="empty-title">暂无匹配商品</p>
            <button type="button" class="reset-btn" @click="resetAll">查看全部</button>
          </div>

          <Pagination
            v-if="searchStore.total > 0"
            :pageNo="searchParams.pageNo || 1"
            :pageSize="searchParams.pageSize || 10"
            :total="searchStore.total"
            :continues="5"
            @getPageNo="getPageNo"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SearchSelector from './SearchSelector/SearchSelector.vue';
import { useSearchStore } from '@/stores/search';
import { useCartStore } from '@/stores/cart';
import { useUserStore } from '@/stores/user';
import { openAuthPrompt } from '@/composables/useAuthPrompt';
import type { AttrItem, GoodsItem, SearchQueryParams, TrademarkItem } from '@/types/mall';

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

const route = useRoute();
const router = useRouter();
const searchStore = useSearchStore();
const cartStore = useCartStore();
const userStore = useUserStore();

const addedIds = reactive<Record<number, boolean>>({});
const addErrors = reactive<Record<number, string>>({});
const remainSeconds = ref(0);
const timeOffsetMs = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

const searchParams = reactive<SearchQueryParams>({
  category1Id: undefined,
  category2Id: undefined,
  category3Id: undefined,
  categoryName: undefined,
  keyword: undefined,
  subsidy: undefined,
  flash: undefined,
  order: '1:desc',
  pageNo: 1,
  pageSize: 10,
  props: [],
  trademark: '',
});

const isSubsidyMode = computed(
  () =>
    searchParams.subsidy === '1' ||
    searchParams.subsidy === 1 ||
    searchParams.categoryName === '国家补贴'
);

const isFlashMode = computed(
  () =>
    searchParams.flash === '1' ||
    searchParams.flash === 1 ||
    searchParams.categoryName === '今日必抢'
);

const flashSlotLabel = computed(() => searchStore.flashMeta?.slotLabel || '');
const hh = computed(() => pad2(remainSeconds.value / 3600));
const mm = computed(() => pad2((remainSeconds.value % 3600) / 60));
const ss = computed(() => pad2(remainSeconds.value % 60));

const isOne = computed(() => (searchParams.order || '1:desc').startsWith('1'));
const isTwo = computed(() => (searchParams.order || '1:desc').startsWith('2'));
const isAsc = computed(() => (searchParams.order || '1:desc').includes('asc'));

function syncFromRoute(): void {
  const q = route.query;
  const pickStr = (val: unknown): string | undefined =>
    typeof val === 'string' && val.trim() ? val : undefined;

  searchParams.category1Id = pickStr(q.category1Id);
  searchParams.category2Id = pickStr(q.category2Id);
  searchParams.category3Id = pickStr(q.category3Id);
  searchParams.categoryName = pickStr(q.categoryName);
  searchParams.subsidy = pickStr(q.subsidy);
  searchParams.flash = pickStr(q.flash);
  searchParams.trademark = pickStr(q.trademark) || '';
  searchParams.keyword = typeof route.params.keyword === 'string' && route.params.keyword ? route.params.keyword : undefined;
  searchParams.props = [];
  searchParams.pageNo = 1;
}

function getData(): void {
  searchStore.fetchSearchList({ ...searchParams, props: [...(searchParams.props || [])] });
}

function tickCountdown(): void {
  const meta = searchStore.flashMeta;
  if (!meta?.slotEndTime) return;
  const now = Date.now() + timeOffsetMs.value;
  const diffSec = Math.ceil((meta.slotEndTime - now) / 1000);
  if (diffSec <= 0) {
    remainSeconds.value = 0;
    if (isFlashMode.value) getData();
  } else {
    remainSeconds.value = diffSec;
  }
}

watch(
  () => searchStore.flashMeta,
  (meta) => {
    if (meta?.serverTime) {
      timeOffsetMs.value = meta.serverTime - Date.now();
      tickCountdown();
    }
  },
  { immediate: true }
);

watch(
  () => route.fullPath,
  () => {
    syncFromRoute();
    getData();
  },
  { immediate: true }
);

onMounted(() => {
  timer = setInterval(tickCountdown, 1000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

function removeCategoryName(): void {
  const kw = searchParams.keyword;
  router.push(kw ? { name: 'search', params: { keyword: kw } } : { name: 'search' });
}

function removeKeyword(): void {
  const nextQuery = { ...route.query };
  router.push({ name: 'search', query: nextQuery });
}

function trademarkInfo(trademark: TrademarkItem): void {
  searchParams.trademark = `${trademark.tmId}:${trademark.tmName}`;
  searchParams.pageNo = 1;
  getData();
}

function removeTradeMark(): void {
  searchParams.trademark = '';
  searchParams.pageNo = 1;
  if (route.query.trademark) {
    const nextQuery = { ...route.query };
    delete nextQuery.trademark;
    router.replace({ name: 'search', params: route.params, query: nextQuery });
  } else {
    getData();
  }
}

function attrInfo(attr: AttrItem, attrValue: string): void {
  const prop = `${attr.attrId}:${attrValue}:${attr.attrName}`;
  if (!searchParams.props) searchParams.props = [];
  if (!searchParams.props.includes(prop)) {
    searchParams.props.push(prop);
    searchParams.pageNo = 1;
    getData();
  }
}

function removeAttr(index: number): void {
  searchParams.props?.splice(index, 1);
  searchParams.pageNo = 1;
  getData();
}

function changeOrder(flag: '1' | '2'): void {
  const [originFlag, originSort] = (searchParams.order || '1:desc').split(':');
  searchParams.order = flag === originFlag ? `${originFlag}:${originSort === 'desc' ? 'asc' : 'desc'}` : `${flag}:desc`;
  searchParams.pageNo = 1;
  getData();
}

function getPageNo(pageNo: number): void {
  searchParams.pageNo = pageNo;
  getData();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function quickAddCart(good: GoodsItem): Promise<void> {
  if (good.stock !== undefined && good.stock <= 0) return;
  if (!userStore.isLoggedIn) {
    openAuthPrompt({
      reason: 'cart',
      redirect: route.fullPath,
      title: '请先登录或注册',
      message: '登录后即可将心仪商品加入购物车并随时结算。',
    });
    return;
  }
  addErrors[good.id] = '';
  try {
    await cartStore.addToCart({ skuId: good.id, skuNum: 1 });
    addedIds[good.id] = true;
    setTimeout(() => {
      addedIds[good.id] = false;
    }, 1600);
  } catch (err) {
    addErrors[good.id] = err instanceof Error ? err.message : '库存不足';
    setTimeout(() => {
      addErrors[good.id] = '';
    }, 2200);
  }
}

function resetAll(): void {
  router.push({ name: 'search' });
}
</script>

<style lang="less" scoped>
.search-page {
  padding-bottom: 24px;
}

.main {
  margin-top: 16px;

  .promo-strip {
    min-height: 56px;
    border-radius: 12px;
    padding: 10px 20px;
    margin-bottom: 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    color: #ffffff;

    .strip-left {
      display: flex;
      align-items: center;
      gap: 10px;

      .strip-pill {
        padding: 3px 10px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.22);
        font-size: 12px;
        font-weight: 700;
      }

      h3 {
        font-size: 18px;
        font-weight: 800;
      }
    }

    .strip-stat {
      font-size: 13px;
      font-weight: 600;
      opacity: 0.92;
    }

    .cd-clock {
      display: inline-flex;
      align-items: center;
      gap: 4px;

      .cd-unit {
        min-width: 28px;
        height: 26px;
        border-radius: 5px;
        background: rgba(20, 20, 24, 0.88);
        color: #ffffff;
        font-size: 14px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .cd-colon {
        font-weight: 700;
      }
    }

    &.subsidy-strip {
      background: linear-gradient(90deg, #00945b 0%, #00c47d 100%);
    }

    &.flash-strip {
      background: linear-gradient(90deg, #ff0f23 0%, #ff5a1f 100%);
    }
  }

  .bread-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 12px;
    font-size: 13px;
    color: #666;

    .crumb-root {
      color: #666;
    }

    .crumb-sep {
      color: #c2c6d0;
    }

    .crumb-current {
      color: #1a1a1a;
      font-weight: 600;
    }

    .selected-tags {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;

      .tag-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 26px;
        padding: 0 10px;
        border-radius: 13px;
        background: #fff2f3;
        border: 1px solid rgba(255, 15, 35, 0.25);
        color: #ff0f23;
        font-size: 12px;
        font-weight: 600;

        button {
          border: none;
          background: transparent;
          color: inherit;
          font-size: 14px;
          line-height: 1;
        }

        &.tag-chip--green {
          background: #ecfdf5;
          border-color: #a7f3d0;
          color: #047857;
        }
      }
    }

    .result-count {
      margin-left: auto;
      font-size: 12px;
      color: #8c9099;
    }
  }

  .details {
    margin-top: 14px;

    .sort-toolbar {
      background: #ffffff;
      border-radius: 10px;
      padding: 8px 14px;
      margin-bottom: 14px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);

      .sort-nav {
        display: flex;
        align-items: center;
        gap: 8px;

        li a {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          height: 30px;
          padding: 0 16px;
          border-radius: 15px;
          font-size: 13px;
          color: #505259;
          background: #f5f6fa;
        }

        li.active a {
          background: #ff0f23;
          color: #ffffff;
          font-weight: 600;
        }
      }
    }

    .goods-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 14px;

      .good-card {
        background: #ffffff;
        border-radius: 12px;
        padding: 12px;
        border: 1px solid #f0f1f5;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        transition: all 0.2s ease;

        &:hover {
          border-color: #ff0f23;
          box-shadow: 2px 4px 16px rgba(0, 0, 0, 0.12);
          transform: translateY(-2px);
        }

        .p-img {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          aspect-ratio: 1 / 1;
          border-radius: 8px;
          background: #f8f9fb;
          padding: 12px;
          overflow: hidden;

          .corner-badge {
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
            background: #059669;
          }

          .corner-flash {
            background: #ff0f23;
          }

          .corner-out {
            background: #6b7280;
          }

          img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
        }

        .card-body {
          padding-top: 10px;

          .price-wrap {
            display: flex;
            align-items: baseline;
            gap: 8px;
          }

          .attr {
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            overflow: hidden;
            margin-top: 8px;
            height: 40px;
            font-size: 13px;
            line-height: 20px;
            color: #1f1f1f;
          }

          .operate {
            margin-top: 12px;
            display: flex;
            align-items: center;
            gap: 8px;

            .btn-cart {
              flex: 1;
              height: 32px;
              border-radius: 16px;
              border: 1px solid #ff0f23;
              background: #fff5f6;
              color: #ff0f23;
              font-size: 12px;
              font-weight: 600;
              transition: all 0.16s ease;

              &:hover {
                background: #ff0f23;
                color: #ffffff;
              }

              &.added {
                background: #059669;
                border-color: #059669;
                color: #ffffff;
              }

              &.failed {
                background: #fef2f2;
                border-color: #fca5a5;
                color: #dc2626;
              }

              &:disabled {
                background: #f3f4f6;
                border-color: #e5e7eb;
                color: #9ca3af;
                cursor: not-allowed;
              }
            }

            .btn-detail {
              height: 32px;
              line-height: 30px;
              padding: 0 12px;
              border-radius: 16px;
              border: 1px solid #e5e7ef;
              color: #505259;
              font-size: 12px;

              &:hover {
                border-color: #ff0f23;
                color: #ff0f23;
              }
            }
          }
        }
      }
    }

    .empty-state {
      background: #ffffff;
      border-radius: 16px;
      padding: 60px 20px;
      text-align: center;

      .empty-title {
        font-size: 16px;
        color: #505259;
        margin-bottom: 16px;
      }

      .reset-btn {
        height: 38px;
        padding: 0 24px;
        border-radius: 19px;
        border: none;
        background: #ff0f23;
        color: #ffffff;
        font-weight: 600;
      }
    }
  }
}

@media (max-width: 1024px) {
  .main .details .goods-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .main .details .goods-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
