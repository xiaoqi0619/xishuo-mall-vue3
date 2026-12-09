<template>
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <router-link to="/admin/dashboard" class="sidebar-brand" aria-label="戏说商城商家后台首页">
        <span class="brand-logo-wrap">
          <img :src="logoImg" alt="戏说商城" class="brand-logo" />
        </span>
        <span class="workspace-tag">商家后台</span>
      </router-link>

      <div class="nav-group-label">店铺管理</div>
      <nav class="sidebar-nav" aria-label="后台导航">
        <router-link to="/admin/dashboard" class="nav-item" active-class="active">
          <svg class="nav-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.4" />
            <rect x="9" y="2" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.4" />
            <rect x="2" y="9" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.4" />
            <rect x="9" y="9" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.4" />
          </svg>
          <span class="nav-label">经营概览</span>
        </router-link>

        <router-link to="/admin/products" class="nav-item" active-class="active">
          <svg class="nav-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M8 1.8L13.5 4.8V11.2L8 14.2L2.5 11.2V4.8L8 1.8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
            <path d="M2.5 4.8L8 7.8L13.5 4.8M8 7.8V14.2" stroke="currentColor" stroke-width="1.4" />
          </svg>
          <span class="nav-label">商品管理</span>
        </router-link>

        <router-link to="/admin/orders" class="nav-item" active-class="active">
          <svg class="nav-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2.5" y="2" width="11" height="12" rx="1.8" stroke="currentColor" stroke-width="1.4" />
            <path d="M5.5 5.5H10.5M5.5 8.5H10.5M5.5 11.5H8.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
          <span class="nav-label">订单管理</span>
        </router-link>

        <router-link to="/admin/users" class="nav-item" active-class="active">
          <svg class="nav-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="5.5" r="2.6" stroke="currentColor" stroke-width="1.4" />
            <path d="M3 13.4C3.6 10.9 5.5 9.6 8 9.6C10.5 9.6 12.4 10.9 13 13.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
          <span class="nav-label">用户管理</span>
        </router-link>

        <router-link to="/admin/reviews" class="nav-item" active-class="active">
          <svg class="nav-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M2.5 3.2H13.5V10.6H6.2L3.2 13.2V10.6H2.5V3.2Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
            <path d="M5.5 6.4H10.5M5.5 8.4H8.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
          <span class="nav-label">评价管理</span>
        </router-link>

        <router-link to="/admin/audit-logs" class="nav-item" active-class="active">
          <svg class="nav-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="5.8" stroke="currentColor" stroke-width="1.4" />
            <path d="M8 4.8V8.2L10.3 9.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span class="nav-label">操作记录</span>
        </router-link>
      </nav>

      <div class="sidebar-foot">
        <div class="sidebar-user">
          <div class="user-meta">
            <strong>{{ userStore.userName || '系统管理员' }}</strong>
            <span>{{ userStore.userInfo?.loginName || 'admin' }}</span>
          </div>
        </div>
        <router-link to="/home" class="back-store-link">
          <span>返回商城前台</span>
          <span aria-hidden="true">↗</span>
        </router-link>
      </div>
    </aside>

    <div class="admin-main">
      <header class="admin-topbar">
        <div class="breadcrumb">
          <span class="crumb-root">商家后台</span>
          <span class="crumb-sep" aria-hidden="true">/</span>
          <h1 class="page-title">{{ currentSectionTitle }}</h1>
        </div>
        <div class="topbar-right">
          <router-link to="/home" class="topbar-ghost">前往商城</router-link>
          <span class="admin-pill">
            {{ userStore.userName || '管理员' }}
          </span>
          <button type="button" class="logout-btn" @click="showLogoutConfirm = true">
            退出登录
          </button>
        </div>
      </header>

      <section class="admin-content">
        <router-view />
      </section>
    </div>

    <ConfirmModal
      :visible="showLogoutConfirm"
      title="退出登录"
      message="退出后将返回商城首页，下次进入后台需要重新登录。"
      confirm-text="确定退出"
      cancel-text="取消"
      tone="danger"
      @cancel="showLogoutConfirm = false"
      @confirm="confirmLogout"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import logoImg from '@/components/Header/images/logo.png';
import { useUserStore } from '@/stores/user';
import { useHomeStore } from '@/stores/home';
import { useCartStore } from '@/stores/cart';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const homeStore = useHomeStore();
const cartStore = useCartStore();
const showLogoutConfirm = ref(false);

const sectionTitles: Record<string, string> = {
  'admin-dashboard': '经营概览',
  'admin-products': '商品管理',
  'admin-orders': '订单管理',
  'admin-users': '用户管理',
  'admin-reviews': '评价管理',
  'admin-audit-logs': '操作记录',
};

const currentSectionTitle = computed(() => sectionTitles[String(route.name || '')] || '管理后台');

async function confirmLogout(): Promise<void> {
  showLogoutConfirm.value = false;
  await userStore.logout().catch(() => {});
  cartStore.clearCart();
  router.replace('/home');
}

function handleShortcut(e: KeyboardEvent): void {
  if (!e.altKey || e.ctrlKey || e.metaKey) return;
  const target = e.target as HTMLElement | null;
  if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
  const routes: Record<string, string> = {
    '1': '/admin/dashboard',
    '2': '/admin/products',
    '3': '/admin/orders',
    '4': '/admin/users',
    '5': '/admin/reviews',
    '6': '/admin/audit-logs',
  };
  const next = routes[e.key];
  if (next) {
    e.preventDefault();
    router.push(next);
  }
}

onMounted(() => {
  homeStore.fetchCategoryList().catch(() => {});
  window.addEventListener('keydown', handleShortcut);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleShortcut);
});
</script>

<style lang="less" scoped>
.admin-shell {
  min-height: 100vh;
  width: 100%;
  display: flex;
  background: #f8f9fb;
  color: #111827;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
    'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

.admin-sidebar {
  width: 232px;
  flex-shrink: 0;
  background: #ffffff;
  border-right: 1px solid #e8eaef;
  display: flex;
  flex-direction: column;
  padding: 14px 10px 12px;

  .sidebar-brand {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 4px 6px 14px;
    margin-bottom: 8px;
    border-bottom: 1px solid #f0f1f5;
    flex-shrink: 0;

    .brand-logo-wrap {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 34px;
      padding: 2px 4px;
      border-radius: 8px;
      background: transparent;

      .brand-logo {
        height: 29px;
        width: auto;
        display: block;
        object-fit: contain;
      }
    }

    .workspace-tag {
      padding: 2px 7px;
      border-radius: 4px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      font-size: 11px;
      font-weight: 500;
      color: #1677ff;
      white-space: nowrap;
    }
  }

  .nav-group-label {
    padding: 6px 10px 6px;
    font-size: 11px;
    font-weight: 500;
    color: #9ca3af;
  }

  .sidebar-nav {
    display: flex;
    flex-direction: column;
    gap: 3px;
    flex: 1;

    .nav-item {
      display: flex;
      align-items: center;
      gap: 9px;
      height: 36px;
      padding: 0 10px;
      border-radius: 6px;
      color: #4b5563;
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background 0.14s ease, color 0.14s ease;

      .nav-svg {
        width: 15px;
        height: 15px;
        flex-shrink: 0;
        color: #9ca3af;
        transition: color 0.14s ease;
      }

      .nav-label {
        flex: 1;
      }

      &:hover {
        background: #f3f4f6;
        color: #111827;

        .nav-svg {
          color: #1677ff;
        }
      }

      &.active {
        background: #eff6ff;
        color: #1677ff;
        font-weight: 600;

        .nav-svg {
          color: #1677ff;
        }
      }
    }
  }

  .sidebar-foot {
    padding-top: 12px;
    border-top: 1px solid #f0f1f5;
    display: flex;
    flex-direction: column;
    gap: 8px;

    .sidebar-user {
      display: flex;
      align-items: center;
      padding: 8px 10px;
      border-radius: 6px;
      background: #f9fafb;
      border: 1px solid #eef0f4;

      .user-meta {
        min-width: 0;
        display: flex;
        flex-direction: column;

        strong {
          font-size: 12px;
          font-weight: 600;
          color: #111827;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        span {
          font-size: 11px;
          color: #6b7280;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }
    }

    .back-store-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 30px;
      padding: 0 10px;
      border-radius: 7px;
      border: 1px solid #e5e7ef;
      background: #ffffff;
      color: #4b5563;
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      transition: all 0.14s ease;

      &:hover {
        background: #f5f6fa;
        border-color: #d1d5db;
        color: #111827;
      }
    }
  }
}

.admin-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: #f8f9fb;

  .admin-topbar {
    position: sticky;
    top: 0;
    z-index: 40;
    min-height: 48px;
    background: rgba(255, 255, 255, 0.9);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid #e8eaef;
    padding: 8px 24px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;

    .breadcrumb {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;

      .crumb-root {
        font-size: 12px;
        color: #6b7280;
        font-weight: 500;
        white-space: nowrap;
      }

      .crumb-sep {
        color: #d1d5db;
        font-size: 12px;
      }

      .page-title {
        font-size: 13px;
        font-weight: 600;
        color: #111827;
        letter-spacing: -0.01em;
        white-space: nowrap;
      }
    }

    .topbar-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;

      .topbar-ghost {
        height: 28px;
        padding: 0 9px;
        border-radius: 6px;
        display: inline-flex;
        align-items: center;
        font-size: 12px;
        color: #4b5563;
        white-space: nowrap;
        transition: all 0.14s ease;

        &:hover {
          background: #f3f4f6;
          color: #111827;
        }
      }

      .admin-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        padding: 0 10px;
        border-radius: 6px;
        background: #f8f9fb;
        border: 1px solid #e5e7ef;
        color: #374151;
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;

        .status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #10b981;
          box-shadow: 0 0 6px rgba(16, 185, 129, 0.45);
          flex-shrink: 0;
        }
      }

      .logout-btn {
        border: 1px solid #e5e7ef;
        background: #ffffff;
        color: #4b5563;
        height: 28px;
        padding: 0 10px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;
        transition: all 0.14s ease;

        &:hover {
          border-color: #fecaca;
          background: #fef2f2;
          color: #dc2626;
        }
      }
    }
  }

  .admin-content {
    flex: 1;
    min-width: 0;
    padding: 20px 24px 36px;
    max-width: 1360px;
    width: 100%;
  }
}

@media (max-width: 960px) {
  .admin-shell {
    flex-direction: column;
  }

  .admin-sidebar {
    width: 100%;
    padding: 10px 16px;
    border-right: none;
    border-bottom: 1px solid #e8eaef;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;

    .sidebar-brand {
      padding: 0;
      margin-bottom: 0;
      border-bottom: none;
      gap: 8px;

      .brand-logo-wrap {
        height: 28px;
        padding: 3px 8px;

        .brand-logo {
          height: 20px;
        }
      }
    }

    .nav-group-label,
    .sidebar-foot,
    .nav-kbd {
      display: none;
    }

    .sidebar-nav {
      flex: 0 1 auto;
      flex-direction: row;
      overflow-x: auto;
      gap: 4px;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }

      .nav-item {
        height: 30px;
        padding: 0 10px;
      }
    }
  }

  .admin-main {
    .admin-topbar {
      padding: 8px 16px;
    }

    .admin-content {
      padding: 16px 16px 28px;
    }
  }
}

@media (max-width: 560px) {
  .admin-main .admin-topbar {
    .breadcrumb .crumb-root,
    .breadcrumb .crumb-sep,
    .topbar-right .topbar-ghost {
      display: none;
    }
  }
}
</style>

<style lang="less">
@import './admin-shared.less';
</style>
