import { reactive } from 'vue';

export interface AuthPromptOptions {
  title?: string;
  message?: string;
  redirect?: string;
  reason?: 'cart' | 'buy' | 'auth';
}

export const authPromptState = reactive({
  visible: false,
  title: '请先登录或注册',
  message: '登录后即可将商品加入购物车，随时同步您的选购清单与订单。',
  redirect: '/home',
  reason: 'cart' as 'cart' | 'buy' | 'auth',
});

export function openAuthPrompt(options: AuthPromptOptions = {}): void {
  authPromptState.title = options.title || '请先登录或注册';
  authPromptState.message =
    options.message || '登录后即可将商品加入购物车，随时同步您的选购清单与订单。';
  authPromptState.redirect = options.redirect || '/home';
  authPromptState.reason = options.reason || 'cart';
  authPromptState.visible = true;
}

export function closeAuthPrompt(): void {
  authPromptState.visible = false;
}
