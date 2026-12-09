<template>
  <div class="login-page py-container">
    <div class="login-card" :class="{ 'is-admin-mode': loginMode === 'admin' }">
      <!-- 需要登录时的引导提示条 -->
      <div class="auth-notice" v-if="authNoticeText && loginMode === 'user'" role="status">
        <span class="notice-badge">提示</span>
        <span class="notice-text">{{ authNoticeText }}</span>
        <router-link :to="registerRoute" class="notice-link">立即注册 ›</router-link>
      </div>

      <!-- 注册成功回跳提示 -->
      <div class="success-notice" v-if="justRegistered && loginMode === 'user'" role="status">
        ✓ 账号注册成功，请输入密码登录
      </div>

      <!-- 登录身份切换（用户登录 / 管理员后台） -->
      <div class="mode-switch" role="tablist" aria-label="登录身份选择">
        <button
          type="button"
          role="tab"
          :aria-selected="loginMode === 'user'"
          class="mode-btn"
          :class="{ active: loginMode === 'user' }"
          @click="switchMode('user')"
        >
          用户登录
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="loginMode === 'admin'"
          class="mode-btn"
          :class="{ active: loginMode === 'admin' }"
          @click="switchMode('admin')"
        >
          管理员后台
        </button>
      </div>

      <div class="card-head">
        <div class="title-row">
          <h2>{{ loginMode === 'admin' ? '后台登录' : '欢迎登录戏说商城' }}</h2>
          <span v-if="loginMode === 'admin'" class="workspace-pill">商家后台</span>
          <router-link v-else :to="registerRoute" class="head-register">去注册 ›</router-link>
        </div>
        <p class="card-sub">
          {{
            loginMode === 'admin'
              ? '使用管理员账号登录，管理店铺商品、订单与客户'
              : '登录后可将商品加入购物车、下单结算与追踪物流'
          }}
        </p>
      </div>

      <form class="login-form" @submit.prevent="handleLogin">
        <div class="field">
          <label for="login-account">{{ loginMode === 'admin' ? '管理员账号' : '账号' }}</label>
          <input
            id="login-account"
            type="text"
            :placeholder="loginMode === 'admin' ? '请输入管理员账号（如 admin）' : '请输入手机号或用户名'"
            autocomplete="username"
            v-model.trim="phone"
          />
        </div>

        <div class="field">
          <label for="login-password">{{ loginMode === 'admin' ? '管理员密码' : '密码' }}</label>
          <div class="pwd-wrap">
            <input
              id="login-password"
              :type="showPassword ? 'text' : 'password'"
              :placeholder="loginMode === 'admin' ? '请输入管理员密码' : '请输入登录密码'"
              autocomplete="current-password"
              v-model="password"
            />
            <button
              type="button"
              class="pwd-toggle"
              :aria-label="showPassword ? '隐藏密码' : '显示密码'"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? '隐藏' : '显示' }}
            </button>
          </div>
        </div>

        <div class="form-extra">
          <label class="remember">
            <input type="checkbox" v-model="keepLogin" />
            <span>保持登录</span>
          </label>
          <button
            v-if="loginMode === 'user'"
            type="button"
            class="demo-fill"
            @click="fillDemo"
          >
            填充测试用户
          </button>
          <button
            v-else
            type="button"
            class="demo-fill admin-fill"
            @click="fillAdmin"
          >
            填充默认管理员
          </button>
        </div>

        <p class="error-tip" role="alert" v-if="errorMsg">{{ errorMsg }}</p>

        <button class="submit-btn" type="submit" :disabled="submitting">
          {{
            submitting
              ? '登录中...'
              : loginMode === 'admin'
                ? '进入商家后台'
                : '立即登录'
          }}
        </button>
      </form>

      <div class="card-footer">
        <template v-if="loginMode === 'user'">
          <span class="footer-note">还没有戏说商城账号？</span>
          <router-link class="go-register" :to="registerRoute">注册新账号 ›</router-link>
        </template>
        <template v-else>
          <span class="footer-note">仅限管理员登录 · 7 天内免重复登录</span>
          <button type="button" class="switch-back" @click="switchMode('user')">
            返回用户登录
          </button>
        </template>
      </div>
    </div>

    <div class="auth-trust-bar">
      <span>账号加密保护</span>
      <span class="dot">·</span>
      <span>正品品质保障</span>
      <span class="dot">·</span>
      <span>7 天无理由退换</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { useCartStore } from '@/stores/cart';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const cartStore = useCartStore();

const loginMode = ref<'user' | 'admin'>('user');
const phone = ref('');
const password = ref('');
const showPassword = ref(false);
const keepLogin = ref(true);
const errorMsg = ref('');
const submitting = ref(false);

const redirectPath = computed(() =>
  typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
    ? route.query.redirect
    : ''
);

const registerRoute = computed<RouteLocationRaw>(() => ({
  path: '/register',
  query: redirectPath.value ? { redirect: redirectPath.value } : {},
}));

const justRegistered = computed(() => route.query.registered === '1');

const authNoticeText = computed(() => {
  if (justRegistered.value) return '';
  if (
    route.query.reason === 'cart' ||
    redirectPath.value.startsWith('/shopcart') ||
    redirectPath.value.startsWith('/addcartsuccess')
  ) {
    return '加入或查看购物车前，请先登录或注册账号';
  }
  if (
    route.query.reason === 'buy' ||
    redirectPath.value.startsWith('/checkout') ||
    redirectPath.value.startsWith('/orders')
  ) {
    return '请先登录或注册账号后再下单或查看订单';
  }
  return '';
});

watch(
  () => [route.query.mode, route.query.redirect, route.query.account] as const,
  ([mode, redirect, account]) => {
    const redirectStr = typeof redirect === 'string' ? redirect : '';
    if (mode === 'admin' || redirectStr.startsWith('/admin')) {
      loginMode.value = 'admin';
    }
    if (typeof account === 'string' && account.trim() && !phone.value) {
      phone.value = account.trim();
    }
  },
  { immediate: true }
);

function switchMode(mode: 'user' | 'admin'): void {
  if (loginMode.value === mode) return;
  loginMode.value = mode;
  errorMsg.value = '';
  phone.value = '';
  password.value = '';
  showPassword.value = false;
}

function fillDemo(): void {
  phone.value = '13800138000';
  password.value = '123456';
  errorMsg.value = '';
}

function fillAdmin(): void {
  phone.value = 'admin';
  password.value = 'admin123';
  errorMsg.value = '';
}

async function handleLogin(): Promise<void> {
  errorMsg.value = '';
  if (!phone.value || !password.value) {
    errorMsg.value = loginMode.value === 'admin' ? '请输入管理员账号和密码' : '请输入账号和密码';
    return;
  }
  submitting.value = true;
  try {
    await userStore.login({
      phone: phone.value,
      password: password.value,
      requireAdmin: loginMode.value === 'admin',
      keepLogin: keepLogin.value,
    });
    await cartStore.fetchCart().catch(() => {});

    if (loginMode.value === 'admin') {
      router.replace(redirectPath.value.startsWith('/admin') ? redirectPath.value : '/admin/dashboard');
    } else if (redirectPath.value && !redirectPath.value.startsWith('/admin')) {
      router.replace(redirectPath.value);
    } else if (userStore.isAdmin) {
      router.replace('/admin/dashboard');
    } else {
      router.replace('/home');
    }
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '账号或密码错误';
  } finally {
    submitting.value = false;
  }
}
</script>

<style lang="less" scoped>
.login-page {
  padding: 16px 16px 64px;
  display: flex;
  flex-direction: column;
  align-items: center;

  .login-card {
    width: 100%;
    max-width: 432px;
    background: #ffffff;
    border-radius: 16px;
    padding: 28px 32px 26px;
    border: 1px solid #eceef3;
    box-shadow: 0 12px 36px rgba(15, 23, 42, 0.06), 0 2px 8px rgba(15, 23, 42, 0.03);
    transition: border-color 0.2s ease, box-shadow 0.2s ease;

    .auth-notice {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 12px;
      margin-bottom: 18px;
      border-radius: 10px;
      background: #fff7ed;
      border: 1px solid #fed7aa;
      font-size: 12px;
      color: #9a3412;

      .notice-badge {
        padding: 1px 6px;
        border-radius: 4px;
        background: #ffedd5;
        color: #c2410c;
        font-weight: 600;
        flex-shrink: 0;
      }

      .notice-text {
        flex: 1;
        min-width: 0;
      }

      .notice-link {
        color: #ff0f23;
        font-weight: 600;
        white-space: nowrap;
        flex-shrink: 0;
      }
    }

    .success-notice {
      padding: 9px 12px;
      margin-bottom: 18px;
      border-radius: 10px;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      font-size: 12px;
      font-weight: 500;
      color: #047857;
    }

    .mode-switch {
      display: grid;
      grid-template-columns: 1fr 1fr;
      padding: 4px;
      border-radius: 10px;
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      margin-bottom: 22px;

      .mode-btn {
        height: 36px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: #6b7280;
        font-size: 13px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: all 0.16s ease;

        &:hover:not(.active) {
          color: #111827;
        }

        &.active {
          background: #ffffff;
          color: #111827;
          box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
        }
      }
    }

    .card-head {
      margin-bottom: 22px;

      .title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;

        h2 {
          font-size: 19px;
          font-weight: 700;
          color: #111827;
          letter-spacing: -0.01em;
        }

        .head-register {
          font-size: 12px;
          font-weight: 600;
          color: #ff0f23;
        }

        .workspace-pill {
          padding: 2px 8px;
          border-radius: 5px;
          font-size: 11px;
          font-weight: 500;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          color: #1677ff;
        }
      }

      .card-sub {
        margin-top: 6px;
        font-size: 12px;
        line-height: 1.5;
        color: #6b7280;
      }
    }

    .login-form {
      .field {
        margin-bottom: 16px;

        label {
          display: block;
          font-size: 12px;
          font-weight: 600;
          color: #374151;
          margin-bottom: 6px;
        }

        input {
          width: 100%;
          height: 42px;
          padding: 0 14px;
          border-radius: 9px;
          border: 1px solid #dce0e8;
          background: #fafbfc;
          font-size: 14px;
          color: #111827;
          outline: none;
          transition: all 0.16s ease;

          &::placeholder {
            color: #9ca3af;
          }

          &:focus {
            border-color: #ff0f23;
            background: #ffffff;
            box-shadow: 0 0 0 3px rgba(255, 15, 35, 0.1);
          }
        }

        .pwd-wrap {
          position: relative;

          input {
            padding-right: 54px;
          }

          .pwd-toggle {
            position: absolute;
            right: 10px;
            top: 50%;
            transform: translateY(-50%);
            border: none;
            background: transparent;
            color: #6b7280;
            font-size: 12px;
            padding: 4px 6px;
            border-radius: 4px;

            &:hover {
              color: #111827;
              background: #f3f4f6;
            }
          }
        }
      }

      .form-extra {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        margin-bottom: 18px;

        .remember {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #4b5563;
          cursor: pointer;

          input {
            accent-color: #ff0f23;
          }
        }

        .demo-fill {
          border: none;
          background: transparent;
          color: #ff0f23;
          font-size: 12px;
          font-weight: 600;
          padding: 0;

          &:hover {
            opacity: 0.85;
          }
        }
      }

      .error-tip {
        margin-bottom: 14px;
        font-size: 12px;
        color: #dc2626;
        background: #fef2f2;
        border: 1px solid #fecaca;
        padding: 8px 12px;
        border-radius: 8px;
      }

      .submit-btn {
        width: 100%;
        height: 44px;
        border: none;
        border-radius: 10px;
        background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
        color: #ffffff;
        font-size: 15px;
        font-weight: 600;
        letter-spacing: 0.5px;
        box-shadow: 0 6px 16px rgba(255, 15, 35, 0.22);
        transition: all 0.16s ease;

        &:hover:not(:disabled) {
          opacity: 0.94;
        }

        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      }
    }

    .card-footer {
      margin-top: 22px;
      padding-top: 16px;
      border-top: 1px solid #f0f1f5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;

      .footer-note {
        font-size: 12px;
        color: #8c9099;
      }

      .go-register {
        font-size: 12px;
        font-weight: 600;
        color: #ff0f23;
        white-space: nowrap;
      }

      .switch-back {
        border: none;
        background: transparent;
        font-size: 12px;
        font-weight: 500;
        color: #6b7280;
        padding: 0;
        white-space: nowrap;

        &:hover {
          color: #1677ff;
        }
      }
    }

    &.is-admin-mode {
      border-color: #dbeafe;
      box-shadow: 0 14px 40px rgba(22, 119, 255, 0.08), 0 2px 8px rgba(15, 23, 42, 0.03);

      .mode-switch .mode-btn.active {
        color: #1677ff;
      }

      .login-form {
        .field input:focus {
          border-color: #1677ff;
          box-shadow: 0 0 0 3px rgba(22, 119, 255, 0.14);
        }

        .form-extra {
          .remember input {
            accent-color: #1677ff;
          }

          .admin-fill {
            color: #1677ff;

            &:hover {
              color: #0958d9;
            }
          }
        }

        .submit-btn {
          background: #1677ff;
          box-shadow: 0 6px 16px rgba(22, 119, 255, 0.22);

          &:hover:not(:disabled) {
            background: #0958d9;
          }
        }
      }
    }
  }

  .auth-trust-bar {
    margin-top: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 12px;
    color: #9ca3af;

    .dot {
      color: #d1d5db;
    }
  }
}

@media (max-width: 480px) {
  .login-page {
    padding: 8px 14px 48px;

    .login-card {
      padding: 22px 20px 20px;
    }
  }
}
</style>
