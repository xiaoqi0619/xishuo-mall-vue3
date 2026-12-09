import axios, { type AxiosRequestConfig } from 'axios';
import nprogress from 'nprogress';
import 'nprogress/nprogress.css';
import { getToken, removeToken } from '@/utils/token';
import type { ApiResponse } from '@/types/mall';

nprogress.configure({ showSpinner: false });

const instance = axios.create({
  baseURL: '/api',
  timeout: 8000,
});

instance.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.token = token;
  }
  nprogress.start();
  return config;
});

instance.interceptors.response.use(
  (res) => {
    nprogress.done();
    const payload = res.data as ApiResponse;
    if (payload && payload.code === 208 && getToken()) {
      removeToken();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('xishuo:unauthorized'));
      }
    }
    return res;
  },
  (error) => {
    nprogress.done();
    return Promise.reject(error instanceof Error ? error : new Error('请求失败'));
  }
);

export async function request<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
  const res = await instance.request<ApiResponse<T>>(config);
  return res.data;
}

export async function requestBlob(
  config: AxiosRequestConfig
): Promise<{ blob: Blob; filename: string }> {
  const res = await instance.request<Blob>({
    ...config,
    responseType: 'blob',
  });
  const disposition = String(res.headers['content-disposition'] || '');
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const filename = match && match[1] ? match[1] : `export-${Date.now()}.csv`;
  return { blob: res.data, filename };
}

export default request;
