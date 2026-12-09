import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import {
  reqLogin,
  reqLogout,
  reqRegister,
  reqSendCode,
  reqUpdateUserPassword,
  reqUpdateUserProfile,
  reqUserInfo,
} from '@/api';
import { getToken, removeToken, setToken } from '@/utils/token';
import type { UserInfo } from '@/types/mall';

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(getToken());
  const userInfo = ref<UserInfo | null>(null);
  const lastCode = ref<string>('');

  const isLoggedIn = computed(() => Boolean(token.value));
  const isAdmin = computed(() => userInfo.value?.role === 'admin');
  const userName = computed(() => userInfo.value?.name || userInfo.value?.nickName || '');

  async function sendCode(phone: string): Promise<string> {
    const res = await reqSendCode(phone);
    if (res.code === 200) {
      lastCode.value = res.data;
      return res.data;
    }
    throw new Error(res.message || '获取验证码失败');
  }

  async function register(payload: { phone: string; code: string; password: string }): Promise<void> {
    const res = await reqRegister(payload);
    if (res.code !== 200) {
      throw new Error(res.message || '注册失败');
    }
  }

  async function login(payload: {
    phone: string;
    password: string;
    requireAdmin?: boolean;
    keepLogin?: boolean;
  }): Promise<void> {
    const res = await reqLogin({
      phone: payload.phone,
      password: payload.password,
      requireAdmin: payload.requireAdmin,
    });
    if (res.code === 200 && res.data?.token) {
      token.value = res.data.token;
      setToken(res.data.token, payload.keepLogin !== false);
      await fetchUserInfo().catch(() => {});
      return;
    }
    throw new Error(res.message || '账号或密码错误');
  }

  async function fetchUserInfo(): Promise<void> {
    if (!token.value) return;
    const res = await reqUserInfo();
    if (res.code === 200 && res.data) {
      userInfo.value = res.data;
    } else {
      clearSession();
    }
  }

  function clearSession(): void {
    token.value = '';
    userInfo.value = null;
    removeToken();
  }

  async function logout(): Promise<void> {
    try {
      await reqLogout();
    } finally {
      clearSession();
    }
  }

  async function updateProfile(nickName: string): Promise<void> {
    const res = await reqUpdateUserProfile({ nickName });
    if (res.code === 200 && res.data) {
      userInfo.value = res.data;
      return;
    }
    throw new Error(res.message || '修改昵称失败');
  }

  async function updatePassword(oldPassword: string, newPassword: string): Promise<void> {
    const res = await reqUpdateUserPassword({ oldPassword, newPassword });
    if (res.code === 200) return;
    throw new Error(res.message || '修改密码失败');
  }

  return {
    token,
    userInfo,
    lastCode,
    isLoggedIn,
    isAdmin,
    userName,
    sendCode,
    register,
    login,
    fetchUserInfo,
    clearSession,
    logout,
    updateProfile,
    updatePassword,
  };
});
