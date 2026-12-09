import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router';
import { getToken } from '@/utils/token';
import { useUserStore } from '@/stores/user';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/home',
  },
  {
    path: '/home',
    name: 'home',
    component: () => import('@/pages/Home/index.vue'),
    meta: { title: '戏说商城 · 品质优选电商商城' },
  },
  {
    path: '/search/:keyword?',
    name: 'search',
    component: () => import('@/pages/Search/index.vue'),
    meta: { title: '商品筛选 · 戏说商城' },
  },
  {
    path: '/detail/:id',
    name: 'detail',
    component: () => import('@/pages/Detail/index.vue'),
    meta: { title: '商品详情 · 戏说商城' },
  },
  {
    path: '/addcartsuccess',
    name: 'addcartsuccess',
    component: () => import('@/pages/AddCartSuccess/index.vue'),
    meta: { title: '加入购物车成功 · 戏说商城', requiresAuth: true, authReason: 'cart' },
  },
  {
    path: '/shopcart',
    name: 'shopcart',
    component: () => import('@/pages/ShopCart/index.vue'),
    meta: { title: '购物车 · 戏说商城', requiresAuth: true, authReason: 'cart' },
  },
  {
    path: '/checkout',
    name: 'checkout',
    component: () => import('@/pages/Checkout/index.vue'),
    meta: { title: '确认订单 · 戏说商城', requiresAuth: true },
  },
  {
    path: '/orders',
    name: 'orders',
    component: () => import('@/pages/Orders/index.vue'),
    meta: { title: '我的订单 · 戏说商城', requiresAuth: true },
  },
  {
    path: '/favorites',
    name: 'favorites',
    component: () => import('@/pages/Favorites/index.vue'),
    meta: { title: '我的收藏 · 戏说商城', requiresAuth: true },
  },
  {
    path: '/account',
    name: 'account',
    component: () => import('@/pages/Account/index.vue'),
    meta: { title: '账号与收货地址 · 戏说商城', requiresAuth: true },
  },
  {
    path: '/admin',
    component: () => import('@/pages/Admin/AdminLayout.vue'),
    redirect: '/admin/dashboard',
    meta: { requiresAuth: true, requiresAdmin: true, layout: 'admin' },
    children: [
      {
        path: 'dashboard',
        name: 'admin-dashboard',
        component: () => import('@/pages/Admin/Dashboard.vue'),
        meta: { title: '经营概览 · 戏说商城后台', requiresAuth: true, requiresAdmin: true, layout: 'admin' },
      },
      {
        path: 'products',
        name: 'admin-products',
        component: () => import('@/pages/Admin/Products.vue'),
        meta: { title: '商品管理 · 戏说商城后台', requiresAuth: true, requiresAdmin: true, layout: 'admin' },
      },
      {
        path: 'orders',
        name: 'admin-orders',
        component: () => import('@/pages/Admin/Orders.vue'),
        meta: { title: '订单管理 · 戏说商城后台', requiresAuth: true, requiresAdmin: true, layout: 'admin' },
      },
      {
        path: 'users',
        name: 'admin-users',
        component: () => import('@/pages/Admin/Users.vue'),
        meta: { title: '用户管理 · 戏说商城后台', requiresAuth: true, requiresAdmin: true, layout: 'admin' },
      },
      {
        path: 'reviews',
        name: 'admin-reviews',
        component: () => import('@/pages/Admin/Reviews.vue'),
        meta: { title: '评价管理 · 戏说商城后台', requiresAuth: true, requiresAdmin: true, layout: 'admin' },
      },
      {
        path: 'audit-logs',
        name: 'admin-audit-logs',
        component: () => import('@/pages/Admin/AuditLogs.vue'),
        meta: { title: '操作记录 · 戏说商城后台', requiresAuth: true, requiresAdmin: true, layout: 'admin' },
      },
    ],
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/pages/Login/index.vue'),
    meta: { title: '登录 · 戏说商城', guestOnly: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/pages/Register/index.vue'),
    meta: { title: '注册 · 戏说商城', guestOnly: true },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'notfound',
    component: () => import('@/pages/NotFound/index.vue'),
    meta: { title: '页面未找到 · 戏说商城' },
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(_to, _from, savedPosition) {
    if (savedPosition) return savedPosition;
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  if (typeof to.meta.title === 'string') {
    document.title = to.meta.title;
  }

  const hasToken = Boolean(getToken());
  if (to.meta.requiresAuth && !hasToken) {
    return {
      name: 'login',
      query: {
        redirect: to.fullPath,
        ...(typeof to.meta.authReason === 'string' ? { reason: to.meta.authReason } : {}),
      },
    };
  }

  if (to.meta.requiresAdmin) {
    const userStore = useUserStore();
    if (!userStore.userInfo) {
      await userStore.fetchUserInfo().catch(() => {});
    }
    if (!userStore.isAdmin) {
      return { name: 'home' };
    }
  }

  if (to.meta.guestOnly && hasToken) {
    const userStore = useUserStore();
    if (!userStore.userInfo) {
      await userStore.fetchUserInfo().catch(() => {});
    }
    if (userStore.isLoggedIn && userStore.userInfo) {
      return { name: 'home' };
    }
  }

  return true;
});

export default router;
