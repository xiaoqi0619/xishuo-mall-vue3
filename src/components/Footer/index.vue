<template>
  <!-- 登录/注册页采用极简页脚，避免冗长内容干扰登录视觉 -->
  <footer v-if="isAuthPage" class="auth-footer">
    <div class="footer-container auth-footer-inner">
      <div class="auth-footer-links">
        <router-link to="/home">商城首页</router-link>
        <span class="sep">·</span>
        <router-link :to="{ name: 'search', query: { subsidy: '1', categoryName: '国家补贴' } }">
          国家补贴
        </router-link>
        <span class="sep">·</span>
        <router-link :to="{ name: 'search', query: { flash: '1', categoryName: '今日必抢' } }">
          今日必抢
        </router-link>
        <span class="sep">·</span>
        <router-link to="/search">全部商品</router-link>
      </div>
      <p class="auth-copy">© {{ currentYear }} 戏说商城 · 品质优选购物平台</p>
    </div>
  </footer>

  <!-- 商城常规页脚 -->
  <footer v-else class="mall-footer">
    <!-- 服务保障栏 -->
    <div class="service-strip">
      <div class="footer-container service-grid">
        <div class="service-item">
          <span class="service-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M4 7.5L12 3l8 4.5v9L12 21l-8-4.5v-9Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
              />
              <path
                d="M4 7.5L12 12l8-4.5M12 12v9"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <div class="service-text">
            <strong>品类齐全</strong>
            <span>全品类严选品质好物</span>
          </div>
        </div>

        <div class="service-item">
          <span class="service-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M3 7h11v9H3V7Zm11 2h4l3 3.5V16h-7V9Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
              />
              <circle cx="7.5" cy="17.5" r="1.8" stroke="currentColor" stroke-width="1.7" />
              <circle cx="17" cy="17.5" r="1.8" stroke="currentColor" stroke-width="1.7" />
            </svg>
          </span>
          <div class="service-text">
            <strong>极速发货</strong>
            <span>多仓直发全程物流可查</span>
          </div>
        </div>

        <div class="service-item">
          <span class="service-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3l7 3v5.5c0 4.5-3 8.1-7 9.5-4-1.4-7-5-7-9.5V6l7-3Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
              />
              <path
                d="M9 12.2l2.1 2.1L15.5 10"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <div class="service-text">
            <strong>正品行货</strong>
            <span>官方渠道授权全国联保</span>
          </div>
        </div>

        <div class="service-item">
          <span class="service-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M4 12a8 8 0 1 0 2.3-5.6L4 8.5M4 4v4.5h4.5"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <div class="service-text">
            <strong>售后无忧</strong>
            <span>7 天无理由退换放心购</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 品牌与导航栏 -->
    <div class="footer-body">
      <div class="footer-container body-grid">
        <div class="brand-col">
          <router-link to="/home" class="footer-logo" aria-label="戏说商城首页">
            <img :src="logoImg" alt="戏说商城" />
          </router-link>
          <p class="brand-desc">
            严选数码家电、居家日用与品质生活好物，为您提供透明实惠、省心可靠的线上购物体验。
          </p>
          <p class="service-time">客户服务时间：每日 09:00 – 22:00</p>
        </div>

        <div class="nav-cols">
          <div class="footer-col">
            <h4>特色会场</h4>
            <ul>
              <li>
                <router-link :to="{ name: 'search', query: { subsidy: '1', categoryName: '国家补贴' } }">
                  以旧换新国补
                </router-link>
              </li>
              <li>
                <router-link :to="{ name: 'search', query: { flash: '1', categoryName: '今日必抢' } }">
                  今日必抢整点折
                </router-link>
              </li>
              <li><router-link to="/search">全部精选商品</router-link></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>热门分类</h4>
            <ul>
              <li>
                <router-link :to="{ name: 'search', query: { category1Id: 1, categoryName: '手机数码' } }">
                  手机数码
                </router-link>
              </li>
              <li>
                <router-link :to="{ name: 'search', query: { category1Id: 2, categoryName: '家用电器' } }">
                  家用电器
                </router-link>
              </li>
              <li>
                <router-link :to="{ name: 'search', query: { category1Id: 3, categoryName: '电脑办公' } }">
                  电脑办公
                </router-link>
              </li>
              <li>
                <router-link :to="{ name: 'search', query: { category1Id: 15, categoryName: '宠物生活' } }">
                  宠物生活
                </router-link>
              </li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>购物指南</h4>
            <ul>
              <li><a href="javascript:;" @click.prevent="goProtected('/shopcart', 'cart')">我的购物车</a></li>
              <li><router-link to="/orders">我的订单</router-link></li>
              <li><router-link to="/favorites">我的收藏</router-link></li>
              <li><router-link to="/account">账号与地址</router-link></li>
            </ul>
          </div>

          <div class="footer-col">
            <h4>服务保障</h4>
            <ul class="static-list">
              <li>多仓直发 · 物流可查</li>
              <li>7 天无理由退换货</li>
              <li>正品授权 · 全国联保</li>
              <li>在线安全快捷支付</li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部版权条 -->
    <div class="footer-bottom">
      <div class="footer-container bottom-inner">
        <p class="copyright-text">© {{ currentYear }} 戏说商城 · 品质优选购物平台</p>
        <div class="bottom-links">
          <router-link to="/home">商城首页</router-link>
          <span class="sep">|</span>
          <router-link to="/search">全部商品</router-link>
          <span class="sep">|</span>
          <router-link to="/orders">订单查询</router-link>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import logoImg from '@/components/Header/images/logo.png';
import { useUserStore } from '@/stores/user';
import { openAuthPrompt } from '@/composables/useAuthPrompt';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const currentYear = new Date().getFullYear();
const isAuthPage = computed(() => route.name === 'login' || route.name === 'register');

function goProtected(path: string, reason: 'cart' | 'buy'): void {
  if (!userStore.isLoggedIn) {
    openAuthPrompt({
      reason,
      redirect: path,
      title: '请先登录或注册',
      message: '登录后即可查看和管理您的购物车商品。',
    });
    return;
  }
  router.push(path);
}
</script>

<style lang="less" scoped>
.footer-container {
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 20px;
}

.auth-footer {
  padding: 20px 0 32px;

  .auth-footer-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
  }

  .auth-footer-links {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    font-size: 12px;

    a {
      color: #6b7280;
      transition: color 0.16s ease;

      &:hover {
        color: #ff0f23;
      }
    }

    .sep {
      color: #d1d5db;
    }
  }

  .auth-copy {
    font-size: 12px;
    color: #9ca3af;
  }
}

.mall-footer {
  background: #ffffff;
  border-top: 1px solid #eceef3;
  margin-top: 36px;

  .service-strip {
    background: #ffffff;
    border-bottom: 1px solid #f0f1f5;
    padding: 26px 0;

    .service-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 20px;
    }

    .service-item {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;

      .service-icon {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: #fff3f4;
        border: 1px solid #ffe0e3;
        color: #ff0f23;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        svg {
          width: 20px;
          height: 20px;
        }
      }

      .service-text {
        display: flex;
        flex-direction: column;
        gap: 2px;

        strong {
          font-size: 14px;
          font-weight: 700;
          color: #111827;
        }

        span {
          font-size: 12px;
          color: #8c9099;
        }
      }
    }
  }

  .footer-body {
    background: #fafbfc;
    padding: 34px 0 30px;

    .body-grid {
      display: grid;
      grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
      gap: 44px;
      align-items: start;
    }

    .brand-col {
      .footer-logo {
        display: inline-block;

        img {
          height: 36px;
          width: auto;
          object-fit: contain;
        }
      }

      .brand-desc {
        margin-top: 12px;
        font-size: 12px;
        line-height: 1.7;
        color: #6b7280;
      }

      .service-time {
        margin-top: 12px;
        font-size: 12px;
        font-weight: 500;
        color: #4b5563;
      }
    }

    .nav-cols {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 24px;
    }

    .footer-col {
      h4 {
        font-size: 13px;
        font-weight: 700;
        color: #111827;
        margin-bottom: 12px;
      }

      ul li {
        font-size: 12px;
        color: #6b7280;
        line-height: 28px;

        a {
          color: #6b7280;
          transition: color 0.16s ease;

          &:hover {
            color: #ff0f23;
          }
        }
      }

      ul.static-list li {
        cursor: default;
        color: #7c828d;
      }
    }
  }

  .footer-bottom {
    background: #f5f6fa;
    border-top: 1px solid #eceef3;
    padding: 16px 0;

    .bottom-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }

    .copyright-text {
      font-size: 12px;
      color: #8c9099;
    }

    .bottom-links {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;

      a {
        color: #6b7280;

        &:hover {
          color: #ff0f23;
        }
      }

      .sep {
        color: #d1d5db;
      }
    }
  }
}

@media (max-width: 960px) {
  .mall-footer {
    .service-strip .service-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .service-strip .service-item {
      justify-content: flex-start;
    }

    .footer-body .body-grid {
      grid-template-columns: 1fr;
      gap: 28px;
    }

    .footer-body .nav-cols {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
}

@media (max-width: 640px) {
  .footer-container {
    padding: 0 14px;
  }

  .mall-footer {
    .service-strip {
      padding: 20px 0;

      .service-grid {
        grid-template-columns: 1fr;
        gap: 14px;
      }
    }

    .footer-bottom .bottom-inner {
      justify-content: center;
      text-align: center;
    }
  }
}
</style>
