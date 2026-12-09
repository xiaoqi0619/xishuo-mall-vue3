<template>
  <header class="jd-header">
    <!-- 顶部快捷栏 -->
    <div class="top-bar">
      <div class="container top-inner">
        <div class="top-left">
          <router-link to="/home" class="site-name">戏说商城</router-link>
        </div>
        <div class="top-right">
          <template v-if="isAuthPage">
            <router-link to="/home" class="top-link">返回商城首页</router-link>
            <span class="divider"></span>
            <router-link v-if="route.name === 'login'" :to="registerLink" class="login-cta">
              免费注册
            </router-link>
            <router-link v-else :to="loginLink" class="login-cta">
              立即登录
            </router-link>
          </template>
          <template v-else>
            <template v-if="!userStore.userName">
              <router-link to="/login" class="login-cta">请登录</router-link>
              <span class="divider"></span>
              <router-link to="/register" class="top-link">注册</router-link>
            </template>
            <template v-else>
              <router-link to="/account" class="user-pill" title="账号与收货地址设置">
                <span class="user-dot"></span>
                {{ userStore.userName }}
              </router-link>
              <span class="divider"></span>
              <router-link to="/account" class="top-link">账号设置</router-link>
              <span class="divider"></span>
              <button type="button" class="top-link-btn" @click="showLogoutConfirm = true">
                退出登录
              </button>
            </template>
            <span class="divider"></span>
            <router-link to="/home" class="top-link">首页</router-link>
            <span class="divider"></span>
            <router-link to="/search" class="top-link">全部商品</router-link>
            <span class="divider"></span>
            <router-link to="/favorites" class="top-link">我的收藏</router-link>
            <span class="divider"></span>
            <router-link to="/orders" class="top-link">我的订单</router-link>
            <span class="divider"></span>
            <a href="javascript:;" class="top-link" @click.prevent="goCart">购物车</a>
            <template v-if="userStore.isAdmin">
              <span class="divider"></span>
              <router-link to="/admin/dashboard" class="admin-link active">
                管理后台
              </router-link>
            </template>
          </template>
        </div>
      </div>
    </div>

    <!-- 主搜索区（登录/注册页隐藏搜索框与购物车，品牌 Logo 居中展示） -->
    <div class="search-header" :class="{ 'is-auth-header': isAuthPage }">
      <div class="container search-inner" :class="{ 'is-auth-inner': isAuthPage }">
        <h1 class="brand-area" :class="{ 'is-auth-brand': isAuthPage }">
          <router-link class="brand-link" to="/home" aria-label="戏说商城首页">
            <img :src="logoImg" alt="戏说商城" />
          </router-link>
        </h1>

        <div v-if="!isAuthPage" class="search-center" ref="searchWrapRef">
          <form class="search-box" role="search" @submit.prevent="goSearch">
            <input
              type="text"
              id="autocomplete"
              class="search-input"
              aria-label="搜索商品"
              autocomplete="off"
              placeholder="搜索商品、品牌或分类"
              v-model.trim="keyword"
              @focus="onFocusSearch"
              @input="onInputSearch"
            />
            <button
              v-if="keyword"
              type="button"
              class="clear-input"
              aria-label="清空搜索词"
              @click="clearInput"
            >×</button>
            <button class="search-btn" type="submit">搜索</button>
          </form>

          <!-- 实时联想 & 搜索历史浮层 -->
          <div class="suggest-panel" v-if="showPanel && (suggestions.length > 0 || historyList.length > 0)">
            <template v-if="keyword && suggestions.length > 0">
              <ul class="suggest-list">
                <li
                  v-for="(item, idx) in suggestions"
                  :key="`${item.type}-${idx}`"
                  @mousedown.prevent="selectSuggest(item)"
                >
                  <span class="suggest-type" :class="`type-${item.type}`">
                    {{ item.type === 'category' ? '分类' : item.type === 'brand' ? '品牌' : '商品' }}
                  </span>
                  <span class="suggest-label">{{ item.label }}</span>
                  <span class="suggest-sub">{{ item.sub }}</span>
                </li>
              </ul>
            </template>

            <template v-else-if="!keyword && historyList.length > 0">
              <div class="history-head">
                <span>搜索历史</span>
                <button type="button" class="history-clear" @mousedown.prevent="clearHistory">
                  清空
                </button>
              </div>
              <div class="history-chips">
                <button
                  v-for="word in historyList"
                  :key="word"
                  type="button"
                  class="history-chip"
                  @mousedown.prevent="searchHot(word)"
                >
                  {{ word }}
                </button>
              </div>
            </template>
          </div>

          <div class="hot-words" :data-mode="hotWordsMode">
            <a
              v-for="(item, idx) in hotWords"
              :key="`${hotWordsMode}-${item.label}-${idx}`"
              href="javascript:;"
              :class="{ hot: idx < 2, 'is-brand': item.kind === 'brand' }"
              @click.prevent="clickHotWord(item)"
            >
              {{ item.label }}
            </a>
          </div>
        </div>

        <div v-if="!isAuthPage" class="cart-entry">
          <a href="javascript:;" class="cart-btn" aria-label="进入购物车" @click.prevent="goCart">
            <span class="cart-icon" aria-hidden="true">🛒</span>
            <span>购物车</span>
            <span class="cart-count" v-if="userStore.isLoggedIn && cartStore.totalCount > 0">
              {{ cartStore.totalCount }}
            </span>
          </a>
        </div>
      </div>
    </div>

    <!-- 退出登录确认 -->
    <ConfirmModal
      :visible="showLogoutConfirm"
      title="退出当前账号"
      message="退出后需要重新登录才能查看购物车与订单，确定要退出吗？"
      confirm-text="退出登录"
      cancel-text="取消"
      tone="danger"
      @cancel="showLogoutConfirm = false"
      @confirm="confirmLogout"
    />
  </header>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router';
import logoImg from './images/logo.png';
import { useUserStore } from '@/stores/user';
import { useCartStore } from '@/stores/cart';
import { openAuthPrompt } from '@/composables/useAuthPrompt';
import {
  reqClearUserSearchPrefs,
  reqGetUserSearchPrefs,
  reqHotWords,
  reqRecordUserSearch,
  reqSearchSuggest,
} from '@/api';
import { debounce } from '@/utils/throttle';
import {
  clearGuestSearchHistory,
  getGuestSearchHistory,
  getGuestTopSearchIntent,
  purgeLegacyUnscopedSearchStorage,
  pushGuestSearchHistory,
} from '@/utils/history';
import type { HotWordItem, SuggestItem } from '@/types/mall';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const cartStore = useCartStore();

purgeLegacyUnscopedSearchStorage();

const keyword = ref('');
const showLogoutConfirm = ref(false);
const showPanel = ref(false);
const suggestions = ref<SuggestItem[]>([]);
const historyList = ref<string[]>([]);
const searchWrapRef = ref<HTMLElement | null>(null);

const isAuthPage = computed(() => route.name === 'login' || route.name === 'register');
const preservedRedirectQuery = computed(() =>
  typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
    ? { redirect: route.query.redirect }
    : {}
);
const loginLink = computed<RouteLocationRaw>(() => ({
  path: '/login',
  query: preservedRedirectQuery.value,
}));
const registerLink = computed<RouteLocationRaw>(() => ({
  path: '/register',
  query: preservedRedirectQuery.value,
}));

function goCart(): void {
  if (!userStore.isLoggedIn) {
    openAuthPrompt({
      reason: 'cart',
      redirect: '/shopcart',
      title: '请先登录或注册',
      message: '登录后即可查看和管理您的购物车商品。',
    });
    return;
  }
  router.push('/shopcart');
}

const hotWords = ref<HotWordItem[]>([]);
const hotWordsMode = ref<'category' | 'brand'>('category');
const focusBrandLocked = ref(false);
const preserveBrandOnce = ref(false);
let hotWordsSeq = 0;

async function refreshHistory(): Promise<void> {
  if (userStore.isLoggedIn) {
    try {
      const res = await reqGetUserSearchPrefs();
      historyList.value = res.code === 200 && res.data ? res.data.history || [] : [];
    } catch {
      historyList.value = [];
    }
  } else {
    historyList.value = getGuestSearchHistory();
  }
}

async function recordSearch(word: string): Promise<void> {
  const clean = word.trim();
  if (!clean) return;
  if (userStore.isLoggedIn) {
    try {
      const res = await reqRecordUserSearch(clean);
      if (res.code === 200 && res.data) {
        historyList.value = res.data.history || [];
      }
    } catch {
      // ignore
    }
  } else {
    historyList.value = pushGuestSearchHistory(clean);
  }
}

async function loadHotWords(params: {
  mode: 'default' | 'focus' | 'search' | 'product' | 'category';
  skuId?: string | number;
  keyword?: string;
  category1Id?: string | number;
  category2Id?: string | number;
  category3Id?: string | number;
}): Promise<void> {
  const seq = ++hotWordsSeq;
  // 仅未登录游客态附带本地游客偏好；已登录用户完全由后端按当前账号 userId 隔离读取
  const guestTop = userStore.isLoggedIn ? { keyword: '', count: 0 } : getGuestTopSearchIntent();
  try {
    const res = await reqHotWords({
      ...params,
      topKeyword: guestTop.keyword || undefined,
      topCount: guestTop.count || undefined,
    });
    if (seq !== hotWordsSeq) return;
    if (res.code === 200 && res.data && Array.isArray(res.data.items)) {
      hotWordsMode.value = res.data.mode;
      hotWords.value = res.data.items;
    }
  } catch {
    // ignore
  }
}

function syncHotWordsForRoute(): void {
  if (isAuthPage.value) return;
  if (preserveBrandOnce.value) {
    preserveBrandOnce.value = false;
    return;
  }

  if (route.name === 'detail' && route.params.id) {
    focusBrandLocked.value = false;
    const skuId = Array.isArray(route.params.id) ? route.params.id[0] : route.params.id;
    loadHotWords({ mode: 'product', skuId });
    return;
  }

  if (route.name === 'search') {
    focusBrandLocked.value = false;
    const kw = typeof route.params.keyword === 'string' ? route.params.keyword.trim() : '';
    const q = route.query;
    const c1 = typeof q.category1Id === 'string' ? q.category1Id : undefined;
    const c2 = typeof q.category2Id === 'string' ? q.category2Id : undefined;
    const c3 = typeof q.category3Id === 'string' ? q.category3Id : undefined;

    if (kw) {
      loadHotWords({ mode: 'search', keyword: kw });
      return;
    }
    if (c1 || c2 || c3) {
      loadHotWords({ mode: 'category', category1Id: c1, category2Id: c2, category3Id: c3 });
      return;
    }
    if (hotWords.value.length === 0) {
      loadHotWords({ mode: 'default' });
    }
    return;
  }

  if (!focusBrandLocked.value || hotWords.value.length === 0) {
    loadHotWords({ mode: 'default' });
  }
}

watch(
  () => route.params.keyword,
  (val) => {
    keyword.value = typeof val === 'string' ? val : '';
  },
  { immediate: true }
);

watch(
  () => route.fullPath,
  () => {
    syncHotWordsForRoute();
  },
  { immediate: true }
);

// 账号切换（登录 / 退出 / 换号）立即清空上个身份的搜索历史与热词缓存，并加载新账号自己的偏好
watch(
  () => userStore.token,
  () => {
    focusBrandLocked.value = false;
    preserveBrandOnce.value = false;
    historyList.value = [];
    refreshHistory();
    syncHotWordsForRoute();
  },
  { immediate: true }
);

const fetchSuggest = debounce(async (q: string) => {
  if (!q.trim()) {
    suggestions.value = [];
    return;
  }
  try {
    const res = await reqSearchSuggest(q);
    suggestions.value = res.code === 200 && Array.isArray(res.data) ? res.data : [];
  } catch {
    suggestions.value = [];
  }
}, 180);

function onFocusSearch(): void {
  refreshHistory();
  showPanel.value = true;
  if (keyword.value) {
    fetchSuggest(keyword.value);
  }
  // 点进搜索框立即推荐品牌，并保持到用户点击其他商品或分类后再更换
  focusBrandLocked.value = true;
  if (hotWordsMode.value !== 'brand' || hotWords.value.length === 0) {
    const skuId =
      route.name === 'detail' && route.params.id
        ? Array.isArray(route.params.id)
          ? route.params.id[0]
          : route.params.id
        : undefined;
    loadHotWords({ mode: 'focus', skuId });
  }
}

function onInputSearch(): void {
  showPanel.value = true;
  fetchSuggest(keyword.value);
}

function clearInput(): void {
  keyword.value = '';
  suggestions.value = [];
}

async function clearHistory(): Promise<void> {
  if (userStore.isLoggedIn) {
    await reqClearUserSearchPrefs().catch(() => {});
  } else {
    clearGuestSearchHistory();
  }
  historyList.value = [];
  focusBrandLocked.value = false;
  syncHotWordsForRoute();
}

async function goSearch(): Promise<void> {
  showPanel.value = false;
  focusBrandLocked.value = false;
  const kw = keyword.value.trim();
  if (kw) {
    await recordSearch(kw);
    router.push({ name: 'search', params: { keyword: kw } });
    loadHotWords({ mode: 'search', keyword: kw });
  } else {
    router.push({ name: 'search' });
  }
}

async function searchHot(word: string): Promise<void> {
  showPanel.value = false;
  focusBrandLocked.value = false;
  keyword.value = word;
  await recordSearch(word);
  router.push({ name: 'search', params: { keyword: word } });
  loadHotWords({ mode: 'search', keyword: word });
}

function clickHotWord(item: HotWordItem): void {
  showPanel.value = false;
  if (item.kind === 'brand') {
    preserveBrandOnce.value = true;
    router.push({
      name: 'search',
      ...(item.keyword ? { params: { keyword: item.keyword } } : {}),
      query: item.query || {},
    });
    return;
  }
  focusBrandLocked.value = false;
  router.push({
    name: 'search',
    query: item.query || {},
  });
}

async function selectSuggest(item: SuggestItem): Promise<void> {
  showPanel.value = false;
  focusBrandLocked.value = false;
  if (item.type === 'product' && item.skuId) {
    router.push(`/detail/${item.skuId}`);
    return;
  }
  if (item.query) {
    await recordSearch(item.label);
    router.push({ name: 'search', query: item.query });
  }
}

async function confirmLogout(): Promise<void> {
  showLogoutConfirm.value = false;
  await userStore.logout().catch(() => {});
  cartStore.clearCart();
  router.push('/home');
}

function handleDocumentClick(e: MouseEvent): void {
  if (searchWrapRef.value && !searchWrapRef.value.contains(e.target as Node)) {
    showPanel.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick);
});
</script>

<style lang="less" scoped>
.jd-header {
  width: 100%;

  .top-bar {
    min-height: 34px;
    background: #ffffff;
    border-bottom: 1px solid #f0f1f5;
    font-size: 12px;
    color: #505259;

    .top-inner {
      min-height: 34px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      padding-top: 4px;
      padding-bottom: 4px;
    }

    .site-name {
      font-weight: 600;
      color: #1a1a1a;
    }

    .top-right {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;

      .login-cta {
        color: #ff0f23;
        font-weight: 600;
      }

      .top-link,
      .top-link-btn {
        color: #505259;
        background: transparent;
        border: none;
        padding: 0;
        font-size: 12px;

        &:hover {
          color: #ff0f23;
        }
      }

      .admin-link {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 9px;
        border-radius: 5px;
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        color: #1677ff;
        font-size: 11px;
        font-weight: 600;

        &:hover {
          background: #dbeafe;
          color: #0958d9;
        }
      }

      .user-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: #1a1a1a;
        font-weight: 600;

        &:hover {
          color: #ff0f23;
        }

        .user-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #00bb80;
        }
      }

      .divider {
        width: 1px;
        height: 11px;
        background: #dfe2ea;
      }
    }
  }

  .search-header {
    background: linear-gradient(180deg, #ffffff 0%, #fff7f8 100%);
    padding: 18px 0 16px;

    &.is-auth-header {
      background: transparent;
      padding: 36px 0 18px;
    }

    .search-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;

      &.is-auth-inner {
        justify-content: center;
      }
    }

    .brand-area {
      flex-shrink: 0;

      &.is-auth-brand {
        display: flex;
        align-items: center;
        justify-content: center;

        .brand-link img {
          height: 54px;
        }
      }

      .brand-link {
        display: inline-flex;
        align-items: center;

        img {
          height: 44px;
          width: auto;
          object-fit: contain;
        }
      }
    }

    .search-center {
      position: relative;
      flex: 1;
      max-width: 620px;

      .search-box {
        display: flex;
        align-items: center;
        height: 42px;
        background: #ffffff;
        border: 2px solid #ff0f23;
        border-radius: 8px;
        padding: 2px 2px 2px 14px;
        box-shadow: 0 4px 14px rgba(255, 15, 35, 0.08);
        transition: box-shadow 0.2s ease;

        &:focus-within {
          box-shadow: 0 4px 18px rgba(255, 15, 35, 0.16);
        }

        .search-input {
          flex: 1;
          min-width: 0;
          height: 100%;
          border: none;
          outline: none;
          background: transparent;
          font-size: 14px;
          color: #1a1a1a;

          &::placeholder {
            color: #9ba0aa;
          }
        }

        .clear-input {
          width: 26px;
          height: 26px;
          border: none;
          background: transparent;
          color: #9ba0aa;
          font-size: 16px;
          line-height: 1;

          &:hover {
            color: #1a1a1a;
          }
        }

        .search-btn {
          width: 86px;
          height: 34px;
          flex-shrink: 0;
          border: none;
          border-radius: 6px;
          background: linear-gradient(90deg, #ff0f23 0%, #ff3232 100%);
          color: #ffffff;
          font-size: 15px;
          font-weight: 600;
          letter-spacing: 1px;
          transition: opacity 0.18s ease, transform 0.12s ease;

          &:hover {
            opacity: 0.92;
          }

          &:active {
            transform: scale(0.98);
          }
        }
      }

      .suggest-panel {
        position: absolute;
        top: 46px;
        left: 0;
        right: 0;
        z-index: 1600;
        background: #ffffff;
        border: 1px solid #eceef3;
        border-radius: 10px;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
        padding: 8px 0;

        .suggest-list li {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 14px;
          cursor: pointer;
          transition: background 0.15s ease;

          &:hover {
            background: #fff5f6;
          }

          .suggest-type {
            padding: 1px 6px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            flex-shrink: 0;

            &.type-category {
              background: #eff6ff;
              color: #2563eb;
            }

            &.type-brand {
              background: #ecfdf5;
              color: #047857;
            }

            &.type-product {
              background: #fff1f2;
              color: #ff0f23;
            }
          }

          .suggest-label {
            flex: 1;
            min-width: 0;
            font-size: 13px;
            color: #1a1a1a;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .suggest-sub {
            font-size: 12px;
            color: #8c9099;
            flex-shrink: 0;
          }
        }

        .history-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 4px 14px 8px;
          font-size: 12px;
          color: #8c9099;

          .history-clear {
            border: none;
            background: transparent;
            color: #8c9099;
            font-size: 12px;

            &:hover {
              color: #ff0f23;
            }
          }
        }

        .history-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          padding: 0 14px 6px;

          .history-chip {
            padding: 4px 12px;
            border-radius: 14px;
            border: 1px solid #eceef3;
            background: #f7f8fb;
            color: #505259;
            font-size: 12px;

            &:hover {
              border-color: #ff0f23;
              color: #ff0f23;
              background: #fff5f6;
            }
          }
        }
      }

      .hot-words {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 14px;
        margin-top: 7px;
        padding-left: 4px;

        a {
          font-size: 12px;
          color: #666;

          &.hot {
            color: #ff0f23;
            font-weight: 500;
          }

          &:hover {
            color: #ff0f23;
          }
        }
      }
    }

    .cart-entry {
      flex-shrink: 0;

      .cart-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 42px;
        padding: 0 18px;
        border-radius: 8px;
        background: #ffffff;
        border: 1px solid #eceef3;
        color: #1a1a1a;
        font-size: 13px;
        font-weight: 600;
        box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
        transition: border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;

        .cart-icon {
          font-size: 15px;
        }

        .cart-count {
          min-width: 20px;
          height: 20px;
          padding: 0 6px;
          border-radius: 10px;
          background: #ff0f23;
          color: #fff;
          font-size: 11px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        &:hover {
          border-color: #ff0f23;
          color: #ff0f23;
          box-shadow: 0 4px 14px rgba(255, 15, 35, 0.12);
        }
      }
    }
  }
}

@media (max-width: 820px) {
  .jd-header .search-header .search-inner {
    flex-wrap: wrap;
    gap: 12px;

    .search-center {
      order: 3;
      width: 100%;
      max-width: none;
      flex-basis: 100%;
    }
  }
}
</style>
