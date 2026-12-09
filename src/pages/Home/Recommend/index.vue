<template>
  <!-- 今日必抢：1小时一换限时折扣 + 倒计时 -->
  <section class="today-recommend">
    <div class="py-container">
      <div class="recommend-shell">
        <div class="seckill-lead" @click="goAllFlash">
          <div class="lead-head">
            <div class="title-line">
              <h3>今日必抢</h3>
              <span @click.stop>
                <InfoTip text="每整点自动更换一批商品，限时享 8.8–9.6 折随机优惠" placement="top" />
              </span>
            </div>
            <p class="slot-label">{{ slotLabel || '本小时场' }}</p>
          </div>

          <div class="cd-clock" aria-label="本场剩余倒计时">
            <span class="cd-unit">{{ hh }}</span>
            <span class="cd-colon">:</span>
            <span class="cd-unit">{{ mm }}</span>
            <span class="cd-colon">:</span>
            <span class="cd-unit">{{ ss }}</span>
          </div>

          <div class="lead-pill">全部必抢 ({{ totalFlashCount }}) ›</div>
        </div>

        <div class="flash-grid">
          <router-link
            v-for="item in displayFlashGoods"
            :key="item.id"
            :to="`/detail/${item.id}`"
            class="flash-card"
          >
            <span class="discount-ribbon out" v-if="(item.stock ?? 1) <= 0">暂时缺货</span>
            <span class="discount-ribbon" v-else>{{ item.flashDiscountText }}</span>
            <div class="flash-img">
              <img :src="item.defaultImg" :alt="item.title" loading="lazy" />
            </div>
            <div class="flash-info">
              <p class="flash-title">{{ item.title }}</p>
              <div class="flash-price-row">
                <div class="jd-price">
                  <span class="jd-yen">¥</span>
                  <span class="jd-int">{{ item.price }}</span>
                  <span class="jd-dec">.00</span>
                </div>
                <span class="jd-orig-price">¥{{ item.originalPrice }}</span>
              </div>
            </div>
          </router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useHomeStore } from '@/stores/home';

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

const router = useRouter();
const homeStore = useHomeStore();

const timeOffsetMs = ref(0);
const remainSeconds = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

const flashGoods = computed(() => homeStore.flashSale?.goodsList || []);
const displayFlashGoods = computed(() => flashGoods.value.slice(0, 4));
const totalFlashCount = computed(() => flashGoods.value.length || 8);
const slotLabel = computed(() => homeStore.flashSale?.slotLabel || '');

const hh = computed(() => pad2(remainSeconds.value / 3600));
const mm = computed(() => pad2((remainSeconds.value % 3600) / 60));
const ss = computed(() => pad2(remainSeconds.value % 60));

async function loadFlashSale(): Promise<void> {
  try {
    await homeStore.fetchFlashSale();
    if (homeStore.flashSale?.serverTime) {
      timeOffsetMs.value = homeStore.flashSale.serverTime - Date.now();
    }
    tick();
  } catch {
    // ignore
  }
}

function tick(): void {
  const end = homeStore.flashSale?.slotEndTime || 0;
  if (!end) return;
  const now = Date.now() + timeOffsetMs.value;
  const diffSec = Math.ceil((end - now) / 1000);
  if (diffSec <= 0) {
    remainSeconds.value = 0;
    loadFlashSale();
  } else {
    remainSeconds.value = diffSec;
  }
}

function goAllFlash(): void {
  router.push({ name: 'search', query: { flash: '1', categoryName: '今日必抢' } });
}

onMounted(() => {
  loadFlashSale();
  timer = setInterval(tick, 1000);
});

onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});
</script>

<style lang="less" scoped>
.today-recommend {
  margin-top: 16px;

  .recommend-shell {
    background: #ffffff;
    border-radius: 16px;
    padding: 20px;
    display: flex;
    gap: 14px;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);

    .seckill-lead {
      width: 214px;
      flex-shrink: 0;
      border-radius: 12px;
      background: linear-gradient(150deg, #ff0f23 0%, #ff4526 60%, #ff6a2b 100%);
      color: #ffffff;
      padding: 20px 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 10px 24px rgba(255, 15, 35, 0.28);
      }

      .title-line {
        display: flex;
        align-items: center;
        gap: 8px;

        h3 {
          font-size: 24px;
          font-weight: 800;
          letter-spacing: 0.5px;
        }
      }

      .slot-label {
        font-size: 13px;
        opacity: 0.92;
        margin-top: 6px;
        font-weight: 500;
      }

      .cd-clock {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 16px;

        .cd-unit {
          min-width: 32px;
          height: 30px;
          border-radius: 6px;
          background: rgba(20, 20, 24, 0.88);
          color: #ffffff;
          font-size: 16px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .cd-colon {
          font-weight: 700;
          font-size: 16px;
        }
      }

      .lead-pill {
        align-self: flex-start;
        margin-top: 18px;
        padding: 5px 14px;
        border-radius: 14px;
        background: #ffffff;
        color: #ff0f23;
        font-size: 12px;
        font-weight: 700;
      }
    }

    .flash-grid {
      flex: 1;
      min-width: 0;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;

      .flash-card {
        position: relative;
        min-width: 0;
        overflow: hidden;
        border-radius: 12px;
        padding: 12px;
        background: #ffffff;
        border: 1px solid #f0f1f5;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        transition: all 0.2s ease;

        &:hover {
          border-color: #ff0f23;
          transform: translateY(-2px);
          box-shadow: 2px 4px 16px rgba(0, 0, 0, 0.12);

          .flash-img img {
            transform: scale(1.05);
          }
        }

        .discount-ribbon {
          position: absolute;
          top: 10px;
          left: 10px;
          z-index: 2;
          padding: 2px 8px;
          border-radius: 10px;
          background: linear-gradient(90deg, #ff5e00 0%, #ff0f23 100%);
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;

          &.out {
            background: rgba(31, 41, 55, 0.82);
          }
        }

        .flash-img {
          height: 136px;
          border-radius: 8px;
          background: #f8f9fb;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 10px;
          overflow: hidden;

          img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
            transition: transform 0.25s ease;
          }
        }

        .flash-info {
          padding-top: 8px;

          .flash-title {
            font-size: 13px;
            font-weight: 500;
            color: #1f1f1f;
            line-height: 19px;
            height: 38px;
            overflow: hidden;
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
          }

          .flash-price-row {
            margin-top: 8px;
            display: flex;
            align-items: baseline;
            flex-wrap: wrap;
            gap: 4px 8px;

            .jd-price .jd-int {
              font-size: 20px;
            }
          }
        }
      }
    }
  }
}

@media (max-width: 960px) {
  .today-recommend .recommend-shell {
    flex-direction: column;

    .seckill-lead {
      width: 100%;
      flex-direction: row;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;

      .cd-clock,
      .lead-pill {
        margin-top: 0;
      }
    }

    .flash-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}

@media (max-width: 640px) {
  .today-recommend .recommend-shell {
    padding: 14px;
    gap: 10px;

    .seckill-lead {
      padding: 14px;
    }

    .flash-grid {
      gap: 10px;

      .flash-card {
        padding: 10px;

        .flash-img {
          height: 118px;
        }

        .flash-info .flash-price-row .jd-price .jd-int {
          font-size: 17px;
        }
      }
    }
  }
}
</style>
