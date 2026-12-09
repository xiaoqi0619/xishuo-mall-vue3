<template>
  <div class="favorites-page py-container">
    <div class="fav-head">
      <div class="head-left">
        <span class="bar"></span>
        <h2>我的收藏</h2>
        <span class="count-pill" v-if="items.length">共 {{ items.length }} 件</span>
      </div>
      <router-link to="/search" class="more-link">继续逛逛 ›</router-link>
    </div>

    <div class="fav-grid" v-if="items.length > 0">
      <article
        v-for="item in items"
        :key="item.skuId"
        class="fav-card"
        :class="{ unavailable: !item.isAvailable }"
      >
        <router-link
          :to="item.isAvailable ? `/detail/${item.skuId}` : '/search'"
          class="img-box"
        >
          <span class="corner-pill corner-off" v-if="!item.isAvailable">已下架</span>
          <span class="corner-pill corner-out" v-else-if="item.stock <= 0">暂时缺货</span>
          <span class="corner-pill corner-subsidy" v-else-if="item.subsidyEligible">
            国补 -¥{{ item.subsidyAmount }}
          </span>
          <span class="corner-pill corner-flash" v-else-if="item.isFlashSale">
            {{ item.flashDiscountText }}
          </span>
          <img :src="item.defaultImg" :alt="item.title" loading="lazy" />
        </router-link>

        <div class="info-box">
          <router-link
            :to="item.isAvailable ? `/detail/${item.skuId}` : '/search'"
            class="title"
            :title="item.title"
          >
            {{ item.title }}
          </router-link>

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

          <div class="card-actions">
            <router-link
              v-if="item.isAvailable"
              :to="`/detail/${item.skuId}`"
              class="btn-detail"
            >
              查看详情
            </router-link>
            <span v-else class="off-text">商品已下架</span>
            <button
              type="button"
              class="btn-remove"
              :disabled="removingId === item.skuId"
              @click="pendingRemove = item"
            >
              取消收藏
            </button>
          </div>
        </div>
      </article>
    </div>

    <div class="empty-fav" v-else-if="!loading">
      <p>还没有收藏任何商品，遇到心仪好物可在详情页点击「收藏商品」先存起来。</p>
      <router-link to="/search" class="shop-link">去逛逛好物 ›</router-link>
    </div>

    <ConfirmModal
      :visible="Boolean(pendingRemove)"
      title="取消收藏"
      :message="pendingRemove ? `确定将「${pendingRemove.title}」移出收藏夹吗？` : ''"
      confirm-text="移出收藏"
      cancel-text="取消"
      tone="danger"
      @cancel="pendingRemove = null"
      @confirm="confirmRemove"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { reqFavorites, reqRemoveFavorite } from '@/api';
import type { FavoriteItem } from '@/types/mall';

const items = ref<FavoriteItem[]>([]);
const loading = ref(false);
const removingId = ref<number | null>(null);
const pendingRemove = ref<FavoriteItem | null>(null);

async function loadFavorites(): Promise<void> {
  loading.value = true;
  try {
    const res = await reqFavorites();
    if (res.code === 200 && Array.isArray(res.data)) {
      items.value = res.data;
    }
  } finally {
    loading.value = false;
  }
}

async function confirmRemove(): Promise<void> {
  const target = pendingRemove.value;
  pendingRemove.value = null;
  if (!target) return;
  removingId.value = target.skuId;
  try {
    const res = await reqRemoveFavorite(target.skuId);
    if (res.code === 200) {
      items.value = items.value.filter((i) => i.skuId !== target.skuId);
    }
  } finally {
    removingId.value = null;
  }
}

onMounted(() => {
  loadFavorites().catch(() => {});
});
</script>

<style lang="less" scoped>
.favorites-page {
  margin-top: 20px;
  margin-bottom: 40px;

  .fav-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;

    .head-left {
      display: flex;
      align-items: center;
      gap: 10px;

      .bar {
        width: 4px;
        height: 20px;
        border-radius: 2px;
        background: #ff0f23;
      }

      h2 {
        font-size: 20px;
        font-weight: 700;
        color: #1a1a1a;
      }

      .count-pill {
        padding: 2px 10px;
        border-radius: 12px;
        background: #ffffff;
        border: 1px solid #eceef3;
        font-size: 12px;
        color: #6b7280;
        font-weight: 500;
      }
    }

    .more-link {
      font-size: 13px;
      color: #666;

      &:hover {
        color: #ff0f23;
      }
    }
  }

  .fav-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;

    .fav-card {
      background: #ffffff;
      border-radius: 14px;
      padding: 12px;
      border: 1px solid #eceef3;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
      display: flex;
      flex-direction: column;
      transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;

      &:hover {
        border-color: #ff0f23;
        box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
        transform: translateY(-2px);
      }

      &.unavailable {
        .img-box img,
        .title,
        .price-row {
          opacity: 0.6;
        }
      }

      .img-box {
        position: relative;
        aspect-ratio: 1 / 1;
        border-radius: 10px;
        background: #f8f9fb;
        padding: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;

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

        .corner-out,
        .corner-off {
          background: rgba(31, 41, 55, 0.82);
        }

        img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
        }
      }

      .info-box {
        padding-top: 12px;
        display: flex;
        flex-direction: column;
        flex: 1;

        .title {
          font-size: 14px;
          font-weight: 500;
          color: #1f1f1f;
          line-height: 20px;
          height: 40px;
          overflow: hidden;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;

          &:hover {
            color: #ff0f23;
          }
        }

        .price-row {
          margin-top: 10px;
          display: flex;
          align-items: baseline;
          gap: 6px;
        }

        .card-actions {
          margin-top: 12px;
          padding-top: 10px;
          border-top: 1px solid #f2f3f7;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;

          .btn-detail {
            height: 30px;
            line-height: 28px;
            padding: 0 14px;
            border-radius: 15px;
            border: 1px solid #ff0f23;
            color: #ff0f23;
            font-size: 12px;
            font-weight: 600;
            transition: all 0.16s ease;

            &:hover {
              background: #ff0f23;
              color: #ffffff;
            }
          }

          .off-text {
            font-size: 12px;
            color: #9ca3af;
          }

          .btn-remove {
            height: 30px;
            padding: 0 12px;
            border-radius: 15px;
            border: 1px solid #dfe2ea;
            background: #ffffff;
            color: #6b7280;
            font-size: 12px;

            &:hover:not(:disabled) {
              border-color: #b8becb;
              color: #1a1a1a;
            }
          }
        }
      }
    }
  }

  .empty-fav {
    background: #ffffff;
    border-radius: 16px;
    padding: 64px 20px;
    text-align: center;
    border: 1px solid #eceef3;

    p {
      font-size: 14px;
      color: #6b7280;
      margin-bottom: 18px;
    }

    .shop-link {
      display: inline-block;
      height: 38px;
      line-height: 38px;
      padding: 0 24px;
      border-radius: 19px;
      background: #ff0f23;
      color: #ffffff;
      font-weight: 600;
    }
  }
}

@media (max-width: 1024px) {
  .favorites-page .fav-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .favorites-page .fav-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}
</style>
