<template>
  <div class="app-shell" :class="{ 'is-admin': isAdminLayout }">
    <Header v-if="!isAdminLayout" />
    <main class="app-main">
      <router-view />
    </main>
    <Footer v-if="!isAdminLayout" />

    <!-- 全局未登录加入/查看购物车提示弹窗 -->
    <Teleport to="body">
      <div
        v-if="authPromptState.visible"
        class="auth-prompt-mask"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-prompt-title"
        @click.self="closeAuthPrompt"
      >
        <div class="auth-prompt-box">
          <div class="auth-prompt-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M7 10V7a5 5 0 0 1 10 0v3M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <h3 id="auth-prompt-title">{{ authPromptState.title }}</h3>
          <p class="auth-prompt-msg">{{ authPromptState.message }}</p>
          <div class="auth-prompt-actions">
            <button type="button" class="btn-go-login" @click="goPromptAuth('login')">
              去登录
            </button>
            <button type="button" class="btn-go-register" @click="goPromptAuth('register')">
              注册账号
            </button>
          </div>
          <button type="button" class="btn-dismiss" @click="closeAuthPrompt">先再逛逛</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Header from '@/components/Header/index.vue';
import Footer from '@/components/Footer/index.vue';
import { useUserStore } from '@/stores/user';
import { useCartStore } from '@/stores/cart';
import { authPromptState, closeAuthPrompt } from '@/composables/useAuthPrompt';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const cartStore = useCartStore();

const isAdminLayout = computed(() => route.meta.layout === 'admin');

function goPromptAuth(target: 'login' | 'register'): void {
  const redirect = authPromptState.redirect || route.fullPath;
  const reason = authPromptState.reason || 'cart';
  closeAuthPrompt();
  router.push({
    name: target,
    query: {
      redirect,
      ...(target === 'login' ? { reason } : {}),
    },
  });
}

function handleUnauthorized(): void {
  userStore.clearSession();
  cartStore.clearCart();
  if (route.meta.requiresAuth || route.meta.requiresAdmin) {
    router.replace({
      name: 'login',
      query: {
        redirect: route.fullPath,
        ...(typeof route.meta.authReason === 'string' ? { reason: route.meta.authReason } : {}),
      },
    });
  }
}

watch(isAdminLayout, (inAdmin) => {
  if (!inAdmin) {
    if (userStore.token) {
      userStore.fetchUserInfo().catch(() => {});
      cartStore.fetchCart().catch(() => {});
    } else {
      cartStore.clearCart();
    }
  }
});

onMounted(() => {
  window.addEventListener('xishuo:unauthorized', handleUnauthorized);
  if (userStore.token) {
    userStore.fetchUserInfo().catch(() => {});
    cartStore.fetchCart().catch(() => {});
  } else {
    cartStore.clearCart();
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('xishuo:unauthorized', handleUnauthorized);
});
</script>

<style lang="less">
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #fff5f6 0%, #f5f6fa 340px, #f5f6fa 100%);

  &.is-admin {
    background: #f8f9fb;
  }
}

.app-main {
  flex: 1;
}

.auth-prompt-mask {
  position: fixed;
  inset: 0;
  z-index: 2400;
  background: rgba(15, 23, 42, 0.44);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;

  .auth-prompt-box {
    width: 100%;
    max-width: 368px;
    background: #ffffff;
    border-radius: 16px;
    padding: 28px 26px 22px;
    text-align: center;
    box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
    border: 1px solid #eceef3;

    .auth-prompt-icon {
      width: 48px;
      height: 48px;
      margin: 0 auto 14px;
      border-radius: 14px;
      background: #fff2f3;
      border: 1px solid #ffd8dc;
      color: #ff0f23;
      display: flex;
      align-items: center;
      justify-content: center;

      svg {
        width: 22px;
        height: 22px;
      }
    }

    h3 {
      font-size: 17px;
      font-weight: 700;
      color: #111827;
    }

    .auth-prompt-msg {
      margin-top: 8px;
      font-size: 13px;
      line-height: 1.6;
      color: #6b7280;
    }

    .auth-prompt-actions {
      margin-top: 20px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;

      .btn-go-login {
        height: 38px;
        border: none;
        border-radius: 9px;
        background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
        color: #ffffff;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(255, 15, 35, 0.22);

        &:hover {
          opacity: 0.94;
        }
      }

      .btn-go-register {
        height: 38px;
        border-radius: 9px;
        border: 1px solid #ffccd1;
        background: #fff6f7;
        color: #ff0f23;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;

        &:hover {
          background: #ffecee;
        }
      }
    }

    .btn-dismiss {
      margin-top: 12px;
      border: none;
      background: transparent;
      color: #9ca3af;
      font-size: 12px;
      cursor: pointer;

      &:hover {
        color: #4b5563;
      }
    }
  }
}
</style>
