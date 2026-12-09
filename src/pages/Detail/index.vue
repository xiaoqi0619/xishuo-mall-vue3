<template>
  <div class="detail-page">
    <TypeNav />

    <section class="con py-container" v-if="skuInfo">
      <!-- 可点击分类面包屑 -->
      <nav class="conPoin" aria-label="商品分类路径" v-if="categoryView">
        <router-link to="/home">首页</router-link>
        <router-link
          class="crumb-link"
          :to="{ name: 'search', query: { category1Id: String(categoryView.category1Id), categoryName: categoryView.category1Name } }"
        >{{ categoryView.category1Name }}</router-link>
        <router-link
          class="crumb-link"
          :to="{ name: 'search', query: { category2Id: String(categoryView.category2Id), categoryName: categoryView.category2Name } }"
        >{{ categoryView.category2Name }}</router-link>
        <router-link
          class="crumb-link current"
          :to="{ name: 'search', query: { category3Id: String(categoryView.category3Id), categoryName: categoryView.category3Name } }"
        >{{ categoryView.category3Name }}</router-link>
      </nav>

      <!-- 主商品购买卡片 -->
      <div class="main-card">
        <div class="previewWrap">
          <Zoom :skuImageList="skuImageList" :activeIndex="activeImgIndex" />
          <ImageList
            :skuImageList="skuImageList"
            :activeIndex="activeImgIndex"
            @select="activeImgIndex = $event"
          />
        </div>

        <div class="InfoWrap">
          <div class="goodsDetail">
            <h1 class="InfoName">{{ skuInfo.skuName }}</h1>
            <p class="news">{{ skuInfo.skuDesc }}</p>

            <!-- 国家补贴专属绿条（按当前所选版本与官方门槛实时计算） -->
            <div class="promo-head subsidy-head" v-if="activePricing.subsidyEligible">
              <div class="head-left">
                <span class="head-pill">国家补贴</span>
                <strong>补贴 {{ activePricing.subsidyRateText || '15%' }} · 立减 ¥{{ activePricing.subsidyAmount }}</strong>
                <InfoTip
                  :text="activePricing.subsidyRuleText || '符合国家消费品以旧换新补贴标准，下单按补贴后实付价结算'"
                  placement="bottom"
                />
              </div>
              <span class="head-save">最高 ¥{{ activePricing.subsidyCap }}</span>
            </div>

            <!-- 今日必抢倒计时条 -->
            <div class="promo-head flash-head" v-else-if="activePricing.isFlashSale">
              <div class="head-left">
                <span class="head-pill">今日必抢</span>
                <strong>{{ activePricing.flashDiscountText }} · {{ activePricing.flashSlotLabel }}</strong>
                <InfoTip text="每 1 小时整点自动换新一批折扣商品，倒计时结束后恢复原价" placement="bottom" />
              </div>
              <div class="flash-clock" aria-label="折扣剩余时间">
                <span class="cd-box">{{ hh }}</span>:<span class="cd-box">{{ mm }}</span>:<span class="cd-box">{{ ss }}</span>
              </div>
            </div>

            <!-- 价格核心区 -->
            <div
              class="priceArea"
              :class="{
                'priceArea--subsidy': activePricing.subsidyEligible,
                'priceArea--attached': activePricing.subsidyEligible || activePricing.isFlashSale,
              }"
            >
              <div class="price-row">
                <div class="jd-price big-price">
                  <span class="jd-yen">¥</span>
                  <span class="jd-int">{{ activePricing.price }}</span>
                  <span class="jd-dec">.00</span>
                </div>
                <span
                  class="orig-price-lg"
                  v-if="activePricing.originalPrice && activePricing.price != null && activePricing.originalPrice > activePricing.price"
                >¥{{ activePricing.originalPrice }}.00</span>
              </div>
            </div>
          </div>

          <!-- 规格与版本选择 -->
          <div class="choose">
            <div class="chooseArea">
              <dl v-for="spuSaleAttr in spuSaleAttrList" :key="spuSaleAttr.id">
                <dt class="title">{{ spuSaleAttr.saleAttrName }}</dt>
                <div class="attr-options">
                  <dd
                    v-for="val in spuSaleAttr.spuSaleAttrValueList"
                    :key="val.id"
                    :class="{ active: String(val.isChecked) === '1' }"
                    @click="changeActive(val, spuSaleAttr.spuSaleAttrValueList)"
                  >
                    {{ val.saleAttrValueName }}
                  </dd>
                </div>
              </dl>
            </div>

            <!-- 数量 + 实时库存 + 立即购买 + 加入购物车 -->
            <div class="stock-line">
              <span class="stock-pill" :class="{ empty: availableStock <= 0, low: availableStock > 0 && availableStock <= 20 }">
                {{
                  availableStock <= 0
                    ? '暂时缺货'
                    : availableStock <= 20
                      ? `库存紧张 · 仅剩 ${availableStock} 件`
                      : `现货库存 ${availableStock} 件`
                }}
              </span>
              <span class="cart-err-tip" v-if="cartErrMsg">{{ cartErrMsg }}</span>
            </div>

            <div class="cartWrap">
              <div class="stepper">
                <button
                  type="button"
                  class="step-btn"
                  aria-label="减少数量"
                  :disabled="skuNum <= 1 || availableStock <= 0"
                  @click="skuNum = Math.max(1, skuNum - 1)"
                >-</button>
                <input
                  autocomplete="off"
                  class="itxt"
                  aria-label="购买数量"
                  :value="skuNum"
                  :disabled="availableStock <= 0"
                  @change="onQtyChange"
                />
                <button
                  type="button"
                  class="step-btn plus"
                  aria-label="增加数量"
                  :disabled="availableStock <= 0 || skuNum >= availableStock"
                  @click="skuNum = Math.min(availableStock, skuNum + 1)"
                >+</button>
              </div>
              <button type="button" class="buy-btn" :disabled="availableStock <= 0" @click="buyNow">
                {{ availableStock <= 0 ? '暂时缺货' : '立即购买' }}
              </button>
              <button type="button" class="add-btn" :disabled="availableStock <= 0" @click="addShopcar">
                加入购物车
              </button>
              <button
                type="button"
                class="fav-btn"
                :class="{ active: detailStore.isFavorited }"
                :disabled="togglingFav"
                @click="handleToggleFavorite"
              >
                <span class="fav-heart" aria-hidden="true">{{ detailStore.isFavorited ? '♥' : '♡' }}</span>
                {{ detailStore.isFavorited ? '已收藏' : '收藏商品' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 下半区详情选项卡：规格参数 / 商品评价 / 同类推荐 -->
      <div class="detail-tabs-card">
        <div class="tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'specs'"
            :class="['tab-btn', { active: activeTab === 'specs' }]"
            @click="activeTab = 'specs'"
          >规格参数</button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'reviews'"
            :class="['tab-btn', { active: activeTab === 'reviews' }]"
            @click="activeTab = 'reviews'"
          >
            商品评价
            <span class="tab-count" v-if="reviews">{{ reviews.goodRate }}</span>
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'related'"
            :class="['tab-btn', { active: activeTab === 'related' }]"
            @click="activeTab = 'related'"
          >同类推荐</button>
        </div>

        <div class="tab-panel" v-if="activeTab === 'specs'">
          <dl class="spec-table">
            <div class="spec-row" v-for="row in detailStore.specs" :key="row.label">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }}</dd>
            </div>
          </dl>
        </div>

        <div class="tab-panel" v-else-if="activeTab === 'reviews' && reviews">
          <div class="review-summary">
            <strong class="rate-num">{{ reviews.goodRate }}</strong>
            <span class="rate-meta">好评率 · {{ reviews.totalCount }} 条评价</span>
          </div>

          <!-- 真实买家评价提交表单（确认收货后可发表，写入 SQLite 持久化） -->
          <div class="review-composer">
            <template v-if="!userStore.isLoggedIn">
              <div class="composer-login-tip">
                <span>登录并确认收货该商品后可发表真实评价</span>
                <router-link
                  class="composer-login-link"
                  :to="{ name: 'login', query: { redirect: route.fullPath } }"
                >去登录 ›</router-link>
              </div>
            </template>
            <template v-else-if="detailStore.reviewEligibility?.canReview">
              <div class="composer-top">
                <span class="composer-label">发表评价</span>
                <div class="star-picker" role="radiogroup" aria-label="选择星级评分">
                  <button
                    v-for="star in 5"
                    :key="star"
                    type="button"
                    class="star-btn"
                    :class="{ active: star <= reviewRating }"
                    :aria-label="`${star} 星`"
                    @click="reviewRating = star"
                  >★</button>
                  <span class="star-text">{{ reviewRating }} 星</span>
                </div>
                <span class="composer-spec" v-if="activePricing.specLabel">
                  规格：{{ activePricing.specLabel }}
                </span>
              </div>
              <div class="composer-body">
                <textarea
                  v-model.trim="reviewContent"
                  rows="2"
                  maxlength="500"
                  placeholder="分享你的真实使用体验（2–500 字）..."
                  aria-label="评价内容"
                ></textarea>
                <div class="composer-foot">
                  <span class="composer-msg" :class="{ err: reviewMsgType === 'err' }" v-if="reviewMsg">
                    {{ reviewMsg }}
                  </span>
                  <span class="composer-count" v-else>{{ reviewContent.length }}/500</span>
                  <button
                    type="button"
                    class="composer-submit"
                    :disabled="reviewSubmitting || reviewContent.length < 2"
                    @click="handleSubmitReview"
                  >
                    {{ reviewSubmitting ? '提交中...' : '发布评价' }}
                  </button>
                </div>
              </div>
            </template>
            <div v-else class="composer-login-tip">
              <span>
                {{
                  reviewMsg ||
                  detailStore.reviewEligibility?.message ||
                  '购买该商品并确认收货后即可发表真实评价'
                }}
              </span>
              <router-link class="composer-login-link" to="/orders">查看我的订单 ›</router-link>
            </div>
          </div>

          <ul class="review-list">
            <li v-for="rev in reviews.list" :key="rev.id" class="review-item">
              <div class="rev-head">
                <span class="rev-user">{{ rev.user }}</span>
                <span class="rev-badge" v-if="rev.isUserReview">真实评价</span>
                <span class="rev-stars" aria-label="评分">{{ '★'.repeat(rev.rating) }}</span>
                <span class="rev-spec">{{ rev.spec }}</span>
                <span class="rev-date">{{ rev.date }}</span>
              </div>
              <p class="rev-content">{{ rev.content }}</p>
            </li>
          </ul>
        </div>

        <div class="tab-panel" v-else-if="activeTab === 'related'">
          <div class="related-grid">
            <router-link
              v-for="item in detailStore.relatedGoods"
              :key="item.id"
              :to="`/detail/${item.id}`"
              class="rel-card"
            >
              <div class="rel-img">
                <span class="rel-badge subsidy" v-if="item.subsidyEligible">国补 -¥{{ item.subsidyAmount }}</span>
                <span class="rel-badge flash" v-else-if="item.isFlashSale">{{ item.flashDiscountText }}</span>
                <img :src="item.defaultImg" :alt="item.title" loading="lazy" />
              </div>
              <p class="rel-title">{{ item.title }}</p>
              <div class="rel-price">
                <span class="cur">¥{{ item.price }}.00</span>
                <span class="orig" v-if="item.originalPrice > item.price">¥{{ item.originalPrice }}</span>
              </div>
            </router-link>
          </div>
        </div>
      </div>
    </section>

    <section class="con py-container" v-else-if="!detailStore.loading">
      <div class="missing-card">
        <h3>该商品已下架或不存在</h3>
        <p>商品可能已被管理员调整或暂时下架，你可以先逛逛其他热卖商品。</p>
        <div class="missing-actions">
          <router-link to="/search" class="missing-btn primary">浏览全部商品</router-link>
          <router-link to="/home" class="missing-btn">返回首页</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ImageList from './ImageList/ImageList.vue';
import Zoom from './Zoom/Zoom.vue';
import { useDetailStore } from '@/stores/detail';
import { useCartStore } from '@/stores/cart';
import { useOrderStore } from '@/stores/order';
import { useUserStore } from '@/stores/user';
import { openAuthPrompt } from '@/composables/useAuthPrompt';
import type { SaleAttrValue, VariantPricing } from '@/types/mall';

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

const route = useRoute();
const router = useRouter();
const detailStore = useDetailStore();
const cartStore = useCartStore();
const orderStore = useOrderStore();
const userStore = useUserStore();

const skuNum = ref(1);
const cartErrMsg = ref('');
const activeImgIndex = ref(0);
const activeTab = ref<'specs' | 'reviews' | 'related'>('specs');
const remainSeconds = ref(0);
const timeOffsetMs = ref(0);
const reviewRating = ref(5);
const reviewContent = ref('');
const reviewSubmitting = ref(false);
const reviewMsg = ref('');
const reviewMsgType = ref<'ok' | 'err'>('ok');
const togglingFav = ref(false);
let timer: ReturnType<typeof setInterval> | null = null;

const categoryView = computed(() => detailStore.categoryView);
const skuInfo = computed(() => detailStore.skuInfo);
const availableStock = computed(() => Math.max(0, Number(skuInfo.value?.stock ?? 0)));
const spuSaleAttrList = computed(() => detailStore.spuSaleAttrList);
const reviews = computed(() => detailStore.reviews);
const skuImageList = computed(() => skuInfo.value?.skuImageList || []);

const selectedSpec = computed(() => {
  const attrs = spuSaleAttrList.value;
  const pickChecked = (idx: number): string => {
    const group = attrs[idx];
    if (!group) return '';
    const found = group.spuSaleAttrValueList.find((v) => String(v.isChecked) === '1');
    return found ? found.saleAttrValueName : '';
  };
  const colorName = pickChecked(0);
  const versionName = pickChecked(1);
  return {
    colorName,
    versionName,
    specKey: `${colorName}__${versionName}`,
  };
});

const activePricing = computed<Partial<VariantPricing>>(() => {
  const info = skuInfo.value;
  if (!info) return {};
  const matrix = info.priceMatrix;
  if (matrix && matrix[selectedSpec.value.specKey]) {
    return matrix[selectedSpec.value.specKey];
  }
  return info;
});

const hh = computed(() => pad2(remainSeconds.value / 3600));
const mm = computed(() => pad2((remainSeconds.value % 3600) / 60));
const ss = computed(() => pad2(remainSeconds.value % 60));

function loadProduct(id: string | string[]): void {
  const skuId = Array.isArray(id) ? id[0] : id;
  if (!skuId) return;
  skuNum.value = 1;
  activeImgIndex.value = 0;
  activeTab.value = route.query.tab === 'reviews' ? 'reviews' : 'specs';
  detailStore.fetchDetail(skuId).catch(() => {});
}

function tickFlash(): void {
  const info = activePricing.value;
  if (!info.isFlashSale || !info.flashEndTime) return;
  const now = Date.now() + timeOffsetMs.value;
  const diffSec = Math.ceil((info.flashEndTime - now) / 1000);
  if (diffSec <= 0) {
    remainSeconds.value = 0;
    loadProduct(route.params.id);
  } else {
    remainSeconds.value = diffSec;
  }
}

watch(
  () => route.params.id,
  (id) => loadProduct(id),
  { immediate: true }
);

watch(
  () => userStore.token,
  () => {
    if (route.params.id) {
      const skuId = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id;
      if (skuId) detailStore.fetchDetail(skuId).catch(() => {});
    }
  }
);

watch(
  activePricing,
  (info) => {
    if (info.isFlashSale && info.flashEndTime) {
      timeOffsetMs.value = (info.serverTime || Date.now()) - Date.now();
      tickFlash();
    } else {
      remainSeconds.value = 0;
    }
  },
  { immediate: true }
);

onMounted(() => {
  timer = setInterval(tickFlash, 1000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

function changeActive(val: SaleAttrValue, list: SaleAttrValue[]): void {
  list.forEach((item) => {
    item.isChecked = '0';
  });
  val.isChecked = '1';
}

watch(availableStock, (stock) => {
  if (stock > 0 && skuNum.value > stock) {
    skuNum.value = stock;
  }
});

function onQtyChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  const raw = Number(input.value);
  const max = Math.max(1, availableStock.value);
  skuNum.value = Number.isNaN(raw) || raw < 1 ? 1 : Math.min(max, Math.floor(raw));
  input.value = String(skuNum.value);
}

async function addShopcar(): Promise<void> {
  if (!skuInfo.value || availableStock.value <= 0) return;
  if (!userStore.isLoggedIn) {
    openAuthPrompt({
      reason: 'cart',
      redirect: route.fullPath,
      title: '请先登录或注册',
      message: '登录后即可将商品加入购物车，支持多规格保存与结算。',
    });
    return;
  }
  cartErrMsg.value = '';
  try {
    const { colorName, versionName } = selectedSpec.value;
    await cartStore.addToCart({
      skuId: skuInfo.value.id,
      skuNum: skuNum.value,
      colorName,
      versionName,
    });
    sessionStorage.setItem(
      'SKUINFO',
      JSON.stringify({
        ...skuInfo.value,
        ...activePricing.value,
      })
    );
    router.push({ name: 'addcartsuccess', query: { skuNum: String(skuNum.value) } });
  } catch (err) {
    cartErrMsg.value = err instanceof Error ? err.message : '加入购物车失败';
  }
}

function buyNow(): void {
  if (!skuInfo.value || availableStock.value <= 0) return;
  if (!userStore.isLoggedIn) {
    openAuthPrompt({
      reason: 'buy',
      redirect: route.fullPath,
      title: '请先登录或注册',
      message: '登录后即可立即下单购买并查看订单物流。',
    });
    return;
  }
  cartErrMsg.value = '';
  const pricing = activePricing.value;
  orderStore.setBuyNowItem({
    skuId: skuInfo.value.id,
    skuName: skuInfo.value.skuName,
    imgUrl: skuInfo.value.skuDefaultImg,
    colorName: selectedSpec.value.colorName,
    versionName: selectedSpec.value.versionName,
    specLabel: pricing.specLabel || `${selectedSpec.value.colorName} · ${selectedSpec.value.versionName}`,
    skuPrice: pricing.price || skuInfo.value.price,
    originalPrice: pricing.originalPrice || skuInfo.value.originalPrice,
    skuNum: skuNum.value,
    subsidyEligible: Boolean(pricing.subsidyEligible),
    subsidyAmount: pricing.subsidyAmount || 0,
    isFlashSale: Boolean(pricing.isFlashSale),
    flashDiscountText: pricing.flashDiscountText || '',
  });
  router.push({ name: 'checkout', query: { mode: 'buynow' } });
}

async function handleToggleFavorite(): Promise<void> {
  if (!skuInfo.value || togglingFav.value) return;
  if (!userStore.isLoggedIn) {
    openAuthPrompt({
      reason: 'auth',
      redirect: route.fullPath,
      title: '请先登录或注册',
      message: '登录后即可将心仪商品加入收藏夹，方便随时对比选购。',
    });
    return;
  }
  togglingFav.value = true;
  cartErrMsg.value = '';
  try {
    await detailStore.toggleFavorite(skuInfo.value.id);
  } catch (err) {
    cartErrMsg.value = err instanceof Error ? err.message : '操作收藏失败';
  } finally {
    togglingFav.value = false;
  }
}

async function handleSubmitReview(): Promise<void> {
  if (!skuInfo.value || reviewSubmitting.value) return;
  const content = reviewContent.value.trim();
  if (content.length < 2) {
    reviewMsgType.value = 'err';
    reviewMsg.value = '请至少输入 2 个字的评价内容';
    return;
  }
  reviewSubmitting.value = true;
  reviewMsg.value = '';
  try {
    await detailStore.submitReview(skuInfo.value.id, {
      rating: reviewRating.value,
      content,
      spec:
        activePricing.value.specLabel ||
        `${selectedSpec.value.colorName} · ${selectedSpec.value.versionName}`,
    });
    reviewContent.value = '';
    reviewRating.value = 5;
    reviewMsgType.value = 'ok';
    reviewMsg.value = '评价已发布';
    setTimeout(() => {
      if (reviewMsg.value === '评价已发布') reviewMsg.value = '';
    }, 2400);
  } catch (err) {
    reviewMsgType.value = 'err';
    reviewMsg.value = err instanceof Error ? err.message : '发表评价失败';
  } finally {
    reviewSubmitting.value = false;
  }
}
</script>

<style lang="less" scoped>
.detail-page {
  padding-bottom: 28px;

  .con {
    margin-top: 16px;

    .conPoin {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 13px;
      color: #666;
      margin-bottom: 14px;

      a {
        color: #666;

        &:hover {
          color: #ff0f23;
        }
      }

      .crumb-link::before {
        content: '›';
        margin-right: 8px;
        color: #c2c6d0;
      }

      .crumb-link.current {
        color: #1a1a1a;
        font-weight: 600;
      }
    }

    .main-card {
      background: #ffffff;
      border-radius: 16px;
      padding: 32px;
      display: flex;
      gap: 40px;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);

      .previewWrap {
        width: 420px;
        flex-shrink: 0;
      }

      .InfoWrap {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        justify-content: space-between;

        .InfoName {
          font-size: 22px;
          font-weight: 700;
          line-height: 1.4;
          color: #1a1a1a;
        }

        .news {
          margin-top: 8px;
          font-size: 13px;
          color: #6b7280;
          line-height: 1.6;
        }

        .promo-head {
          margin-top: 20px;
          padding: 10px 18px;
          border-radius: 12px 12px 0 0;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;

          .head-left {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 14px;

            .head-pill {
              padding: 2px 9px;
              border-radius: 10px;
              background: #ffffff;
              font-size: 11px;
              font-weight: 800;
            }
          }

          &.subsidy-head {
            background: linear-gradient(90deg, #00945b 0%, #00c47d 100%);

            .head-pill {
              color: #00945b;
            }

            .head-save {
              font-size: 13px;
              font-weight: 700;
            }
          }

          &.flash-head {
            background: linear-gradient(90deg, #ff0f23 0%, #ff5a1f 100%);

            .head-pill {
              color: #ff0f23;
            }

            .flash-clock {
              display: flex;
              align-items: center;
              gap: 4px;
              font-size: 13px;
              font-weight: 700;

              .cd-box {
                min-width: 24px;
                height: 24px;
                border-radius: 5px;
                background: rgba(20, 20, 24, 0.88);
                color: #ffffff;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-variant-numeric: tabular-nums;
              }
            }
          }
        }

        .priceArea {
          margin-top: 20px;
          padding: 18px 20px;
          border-radius: 12px;
          background: #f8f9fc;
          border: 1px solid #eceef3;

          &.priceArea--attached {
            margin-top: 0;
            border-radius: 0 0 12px 12px;
            border-top: none;
            background: #fff7f8;
            border-color: rgba(255, 15, 35, 0.14);
          }

          &.priceArea--subsidy {
            background: #effcf6;
            border-color: rgba(0, 181, 116, 0.22);
          }

          .price-row {
            display: flex;
            align-items: baseline;
            gap: 12px;

            .big-price {
              .jd-yen {
                font-size: 20px;
              }

              .jd-int {
                font-size: 36px;
              }

              .jd-dec {
                font-size: 18px;
              }
            }

            .orig-price-lg {
              font-size: 15px;
              color: #9ba0aa;
              text-decoration: line-through;
              font-variant-numeric: tabular-nums;
            }
          }
        }

        .choose {
          margin-top: 24px;

          .chooseArea {
            display: flex;
            flex-direction: column;
            gap: 16px;

            dl {
              display: flex;
              align-items: flex-start;
              gap: 14px;

              .title {
                width: 64px;
                flex-shrink: 0;
                line-height: 36px;
                font-size: 13px;
                font-weight: 500;
                color: #8c9099;
              }

              .attr-options {
                flex: 1;
                display: flex;
                flex-wrap: wrap;
                gap: 10px;

                dd {
                  padding: 7px 16px;
                  border-radius: 8px;
                  border: 1px solid #e2e5ed;
                  background: #ffffff;
                  color: #262626;
                  font-size: 13px;
                  cursor: pointer;
                  transition: all 0.16s ease;

                  &:hover {
                    border-color: #ff0f23;
                    color: #ff0f23;
                  }

                  &.active {
                    border-color: #ff0f23;
                    background: #fff2f3;
                    color: #ff0f23;
                    font-weight: 600;
                    box-shadow: 0 0 0 1px rgba(255, 15, 35, 0.16);
                  }
                }
              }
            }
          }

          .stock-line {
            margin-top: 22px;
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;

            .stock-pill {
              display: inline-flex;
              align-items: center;
              padding: 3px 10px;
              border-radius: 6px;
              background: #ecfdf5;
              color: #047857;
              font-size: 12px;
              font-weight: 600;
              font-variant-numeric: tabular-nums;

              &.low {
                background: #fffbeb;
                color: #b45309;
              }

              &.empty {
                background: #fef2f2;
                color: #dc2626;
              }
            }

            .cart-err-tip {
              font-size: 12px;
              color: #dc2626;
              font-weight: 500;
            }
          }

          .cartWrap {
            margin-top: 14px;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 12px;

            .stepper {
              display: inline-flex;
              align-items: center;
              height: 46px;
              border: 1px solid #dfe2ea;
              border-radius: 10px;
              overflow: hidden;
              background: #ffffff;

              .step-btn {
                width: 38px;
                height: 100%;
                border: none;
                background: #f8f9fc;
                color: #1a1a1a;
                font-size: 18px;
                font-weight: 600;

                &:hover:not(:disabled) {
                  background: #ffecee;
                  color: #ff0f23;
                }

                &:disabled {
                  color: #c2c6d0;
                  cursor: not-allowed;
                }
              }

              .itxt {
                width: 52px;
                height: 100%;
                border: none;
                border-left: 1px solid #eceef3;
                border-right: 1px solid #eceef3;
                text-align: center;
                font-size: 15px;
                font-weight: 600;
                color: #1a1a1a;
                outline: none;
              }
            }

            .buy-btn {
              height: 46px;
              padding: 0 32px;
              border: none;
              border-radius: 23px;
              background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
              color: #ffffff;
              font-size: 15px;
              font-weight: 700;
              box-shadow: 0 6px 18px rgba(255, 15, 35, 0.26);
              transition: transform 0.15s ease, box-shadow 0.15s ease;

              &:hover {
                transform: translateY(-1px);
                box-shadow: 0 8px 22px rgba(255, 15, 35, 0.34);
              }
            }

            .add-btn {
              height: 46px;
              padding: 0 28px;
              border-radius: 23px;
              border: 1.5px solid #ff0f23;
              background: #fff5f6;
              color: #ff0f23;
              font-size: 15px;
              font-weight: 700;
              transition: all 0.16s ease;

              &:hover {
                background: #ff0f23;
                color: #ffffff;
              }
            }

            .fav-btn {
              height: 46px;
              padding: 0 20px;
              border-radius: 23px;
              border: 1px solid #dfe2ea;
              background: #ffffff;
              color: #505259;
              font-size: 14px;
              font-weight: 600;
              display: inline-flex;
              align-items: center;
              gap: 6px;
              transition: all 0.16s ease;

              .fav-heart {
                font-size: 16px;
                line-height: 1;
              }

              &:hover:not(:disabled) {
                border-color: #ff0f23;
                color: #ff0f23;
              }

              &.active {
                border-color: #fecdd3;
                background: #fff2f3;
                color: #ff0f23;
              }
            }
          }
        }
      }
    }

    .detail-tabs-card {
      margin-top: 20px;
      background: #ffffff;
      border-radius: 16px;
      padding: 20px 28px 28px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);

      .tab-bar {
        display: flex;
        align-items: center;
        gap: 28px;
        border-bottom: 1px solid #f0f1f5;

        .tab-btn {
          position: relative;
          border: none;
          background: transparent;
          padding: 12px 4px 14px;
          font-size: 15px;
          font-weight: 600;
          color: #6b7280;
          display: inline-flex;
          align-items: center;
          gap: 6px;

          .tab-count {
            font-size: 12px;
            padding: 1px 7px;
            border-radius: 10px;
            background: #fff2f3;
            color: #ff0f23;
          }

          &.active {
            color: #1a1a1a;

            &::after {
              content: '';
              position: absolute;
              left: 0;
              right: 0;
              bottom: -1px;
              height: 3px;
              border-radius: 2px;
              background: #ff0f23;
            }
          }
        }
      }

      .tab-panel {
        padding-top: 22px;

        .spec-table {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px 28px;

          .spec-row {
            display: flex;
            gap: 14px;
            padding: 10px 14px;
            border-radius: 8px;
            background: #f8f9fb;

            dt {
              width: 88px;
              flex-shrink: 0;
              font-size: 13px;
              color: #8c9099;
            }

            dd {
              flex: 1;
              font-size: 13px;
              color: #1a1a1a;
              font-weight: 500;
            }
          }
        }

        .review-summary {
          display: flex;
          align-items: baseline;
          gap: 12px;
          padding-bottom: 16px;
          border-bottom: 1px solid #f2f3f7;

          .rate-num {
            font-size: 28px;
            font-weight: 800;
            color: #ff0f23;
          }

          .rate-meta {
            font-size: 13px;
            color: #6b7280;
          }
        }

        .review-composer {
          margin-top: 16px;
          padding: 16px;
          border-radius: 12px;
          background: #f8f9fc;
          border: 1px solid #eceef3;

          .composer-top {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 12px;
            margin-bottom: 10px;

            .composer-label {
              font-size: 13px;
              font-weight: 700;
              color: #1a1a1a;
            }

            .star-picker {
              display: inline-flex;
              align-items: center;
              gap: 2px;

              .star-btn {
                border: none;
                background: transparent;
                padding: 0 2px;
                font-size: 18px;
                line-height: 1;
                color: #d1d5db;
                transition: color 0.14s ease;

                &.active,
                &:hover {
                  color: #f59e0b;
                }
              }

              .star-text {
                margin-left: 6px;
                font-size: 12px;
                font-weight: 600;
                color: #b45309;
              }
            }

            .composer-spec {
              margin-left: auto;
              font-size: 12px;
              color: #6b7280;
            }
          }

          .composer-body {
            textarea {
              width: 100%;
              resize: vertical;
              min-height: 68px;
              padding: 10px 12px;
              border-radius: 8px;
              border: 1px solid #dfe2ea;
              background: #ffffff;
              font-size: 13px;
              line-height: 1.5;
              color: #1a1a1a;
              outline: none;

              &:focus {
                border-color: #ff0f23;
              }
            }

            .composer-foot {
              margin-top: 10px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              gap: 12px;

              .composer-count {
                font-size: 12px;
                color: #9ca3af;
              }

              .composer-msg {
                font-size: 12px;
                font-weight: 600;
                color: #059669;

                &.err {
                  color: #dc2626;
                }
              }

              .composer-submit {
                height: 32px;
                padding: 0 18px;
                border-radius: 16px;
                border: none;
                background: #ff0f23;
                color: #ffffff;
                font-size: 13px;
                font-weight: 600;

                &:disabled {
                  background: #fca5a5;
                  cursor: not-allowed;
                }
              }
            }
          }

          .composer-login-tip {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            font-size: 13px;
            color: #6b7280;

            .composer-login-link {
              color: #ff0f23;
              font-weight: 600;
            }
          }
        }

        .review-list {
          .review-item {
            padding: 16px 0;
            border-bottom: 1px solid #f2f3f7;

            &:last-child {
              border-bottom: none;
            }

            .rev-head {
              display: flex;
              align-items: center;
              flex-wrap: wrap;
              gap: 12px;
              font-size: 12px;
              color: #8c9099;

              .rev-user {
                font-weight: 600;
                color: #1a1a1a;
              }

              .rev-badge {
                padding: 1px 7px;
                border-radius: 10px;
                background: #ecfdf5;
                color: #047857;
                font-size: 11px;
                font-weight: 600;
              }

              .rev-stars {
                color: #f59e0b;
                letter-spacing: 1px;
              }

              .rev-spec {
                padding: 1px 8px;
                border-radius: 4px;
                background: #f5f6fa;
                color: #505259;
              }

              .rev-date {
                margin-left: auto;
              }
            }

            .rev-content {
              margin-top: 8px;
              font-size: 14px;
              line-height: 1.65;
              color: #26282e;
            }
          }
        }

        .related-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;

          .rel-card {
            border: 1px solid #f0f1f5;
            border-radius: 12px;
            padding: 12px;
            transition: all 0.18s ease;

            &:hover {
              border-color: #ff0f23;
              box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08);
            }

            .rel-img {
              position: relative;
              height: 156px;
              border-radius: 8px;
              background: #f8f9fb;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 10px;

              .rel-badge {
                position: absolute;
                top: 8px;
                left: 8px;
                padding: 2px 7px;
                border-radius: 10px;
                font-size: 11px;
                font-weight: 700;
                color: #ffffff;

                &.subsidy {
                  background: #059669;
                }

                &.flash {
                  background: #ff0f23;
                }
              }

              img {
                max-width: 100%;
                max-height: 100%;
                object-fit: contain;
              }
            }

            .rel-title {
              margin-top: 10px;
              font-size: 13px;
              line-height: 19px;
              height: 38px;
              color: #1f1f1f;
              overflow: hidden;
              display: -webkit-box;
              -webkit-box-orient: vertical;
              -webkit-line-clamp: 2;
            }

            .rel-price {
              margin-top: 8px;
              display: flex;
              align-items: baseline;
              gap: 6px;

              .cur {
                font-size: 16px;
                font-weight: 700;
                color: #ff0f23;
              }

              .orig {
                font-size: 12px;
                color: #9ba0aa;
                text-decoration: line-through;
              }
            }
          }
        }
      }
    }
  }
}

@media (max-width: 960px) {
  .detail-page .con {
    .main-card {
      flex-direction: column;
      padding: 20px;
      gap: 24px;

      .previewWrap {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
    }

    .detail-tabs-card .tab-panel {
      .spec-table {
        grid-template-columns: 1fr;
      }

      .related-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  }
}

.missing-card {
  background: #ffffff;
  border-radius: 16px;
  padding: 64px 24px;
  text-align: center;
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);

  h3 {
    font-size: 18px;
    font-weight: 700;
    color: #1a1a1a;
  }

  p {
    margin-top: 8px;
    font-size: 13px;
    color: #6b7280;
  }

  .missing-actions {
    margin-top: 20px;
    display: flex;
    justify-content: center;
    gap: 12px;

    .missing-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 38px;
      padding: 0 22px;
      border-radius: 19px;
      border: 1px solid #dfe2ea;
      color: #505259;
      font-size: 13px;
      font-weight: 600;

      &.primary {
        border-color: #ff0f23;
        background: #ff0f23;
        color: #ffffff;
      }
    }
  }
}
</style>
