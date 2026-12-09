import { defineStore } from 'pinia';
import { ref } from 'vue';
import {
  reqAdminAuditLogs,
  reqAdminBatchProductStatus,
  reqAdminCreateProduct,
  reqAdminCreateUser,
  reqAdminDeleteProduct,
  reqAdminDeleteReview,
  reqAdminDeleteUser,
  reqAdminExportOrdersCsv,
  reqAdminExportProductsCsv,
  reqAdminOrders,
  reqAdminOverview,
  reqAdminProducts,
  reqAdminResolveOrderRefund,
  reqAdminReviews,
  reqAdminToggleProductStatus,
  reqAdminToggleUserStatus,
  reqAdminUpdateOrderStatus,
  reqAdminUpdateProduct,
  reqAdminUpdateStock,
  reqAdminUpdateUser,
  reqAdminUploadImage,
  reqAdminUsers,
} from '@/api';
import type {
  AdminDateRange,
  AdminOrderListResponse,
  AdminOrderRecord,
  AdminOverview,
  AdminProductListResponse,
  AdminProductPayload,
  AdminReviewListResponse,
  AdminUploadResult,
  AdminUserCreatePayload,
  AdminUserListResponse,
  AdminUserRecord,
  AdminUserUpdatePayload,
  AuditLogListResponse,
  OrderStatus,
  UserRole,
  UserStatus,
} from '@/types/mall';

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const useAdminStore = defineStore('admin', () => {
  const overview = ref<AdminOverview | null>(null);
  const productList = ref<AdminProductListResponse | null>(null);
  const orderList = ref<AdminOrderListResponse | null>(null);
  const orders = ref<AdminOrderRecord[]>([]);
  const userList = ref<AdminUserListResponse | null>(null);
  const users = ref<AdminUserRecord[]>([]);
  const reviewList = ref<AdminReviewListResponse | null>(null);
  const auditLogs = ref<AuditLogListResponse | null>(null);
  const loading = ref(false);

  async function fetchOverview(range: AdminDateRange = 'all'): Promise<void> {
    loading.value = true;
    try {
      const res = await reqAdminOverview({ range });
      if (res.code === 200 && res.data) {
        overview.value = res.data;
      }
    } finally {
      loading.value = false;
    }
  }

  async function fetchProducts(params: {
    keyword?: string;
    category1Id?: number | string;
    status?: 'all' | 'on' | 'off';
    subsidy?: 'all' | '1' | '0';
    lowStock?: string | number;
    pageNo?: number;
    pageSize?: number;
  }): Promise<void> {
    loading.value = true;
    try {
      const res = await reqAdminProducts(params);
      if (res.code === 200 && res.data) {
        productList.value = res.data;
      }
    } finally {
      loading.value = false;
    }
  }

  async function uploadImage(file: File): Promise<AdminUploadResult> {
    const res = await reqAdminUploadImage(file);
    if (res.code !== 200 || !res.data) throw new Error(res.message || '图片上传失败');
    return res.data;
  }

  async function createProduct(payload: AdminProductPayload): Promise<void> {
    const res = await reqAdminCreateProduct(payload);
    if (res.code !== 200) throw new Error(res.message || '新增商品失败');
  }

  async function updateProduct(id: number, payload: Partial<AdminProductPayload>): Promise<void> {
    const res = await reqAdminUpdateProduct(id, payload);
    if (res.code !== 200) throw new Error(res.message || '更新商品失败');
  }

  async function adjustProductStock(
    id: number,
    payload: { delta?: number; stock?: number }
  ): Promise<number> {
    const res = await reqAdminUpdateStock(id, payload);
    if (res.code !== 200 || !res.data) throw new Error(res.message || '调整库存失败');
    return res.data.stock;
  }

  async function toggleProductStatus(id: number, status: 'on' | 'off'): Promise<void> {
    const res = await reqAdminToggleProductStatus(id, status);
    if (res.code !== 200) throw new Error(res.message || '切换上下架状态失败');
  }

  async function batchToggleProductStatus(ids: number[], status: 'on' | 'off'): Promise<number> {
    const res = await reqAdminBatchProductStatus(ids, status);
    if (res.code !== 200 || !res.data) throw new Error(res.message || '批量操作失败');
    return res.data.updatedCount;
  }

  async function deleteProduct(id: number): Promise<void> {
    const res = await reqAdminDeleteProduct(id);
    if (res.code !== 200) throw new Error(res.message || '删除商品失败');
  }

  async function exportProductsCsv(params?: {
    keyword?: string;
    category1Id?: number | string;
    status?: 'all' | 'on' | 'off';
    lowStock?: string | number;
  }): Promise<string> {
    const { blob, filename } = await reqAdminExportProductsCsv(params);
    triggerBlobDownload(blob, filename);
    return filename;
  }

  async function fetchOrders(params?: {
    status?: string;
    keyword?: string;
    range?: AdminDateRange;
    pageNo?: number;
    pageSize?: number;
  }): Promise<void> {
    loading.value = true;
    try {
      const res = await reqAdminOrders(params);
      if (res.code === 200 && res.data) {
        orderList.value = res.data;
        orders.value = res.data.records || [];
      }
    } finally {
      loading.value = false;
    }
  }

  async function updateOrderStatus(
    orderNo: string,
    status: OrderStatus,
    logistics?: { carrier?: string; trackingNo?: string; shipRemark?: string }
  ): Promise<void> {
    const res = await reqAdminUpdateOrderStatus(orderNo, status, logistics);
    if (res.code !== 200) throw new Error(res.message || '更新订单状态失败');
  }

  async function resolveOrderRefund(
    orderNo: string,
    decision: 'approve' | 'reject',
    adminNote?: string
  ): Promise<void> {
    const res = await reqAdminResolveOrderRefund(orderNo, { decision, adminNote });
    if (res.code !== 200) throw new Error(res.message || '处理售后申请失败');
  }

  async function exportOrdersCsv(params?: {
    status?: string;
    keyword?: string;
    range?: AdminDateRange;
  }): Promise<string> {
    const { blob, filename } = await reqAdminExportOrdersCsv(params);
    triggerBlobDownload(blob, filename);
    return filename;
  }

  async function fetchUsers(params?: {
    keyword?: string;
    role?: 'all' | UserRole;
    status?: 'all' | UserStatus;
    pageNo?: number;
    pageSize?: number;
  }): Promise<void> {
    loading.value = true;
    try {
      const res = await reqAdminUsers(params);
      if (res.code === 200 && res.data) {
        userList.value = res.data;
        users.value = res.data.records || [];
      }
    } finally {
      loading.value = false;
    }
  }

  async function createUser(payload: AdminUserCreatePayload): Promise<AdminUserRecord> {
    const res = await reqAdminCreateUser(payload);
    if (res.code !== 200 || !res.data) throw new Error(res.message || '新增用户失败');
    return res.data;
  }

  async function updateUser(id: number, payload: AdminUserUpdatePayload): Promise<AdminUserRecord> {
    const res = await reqAdminUpdateUser(id, payload);
    if (res.code !== 200 || !res.data) throw new Error(res.message || '更新用户失败');
    return res.data;
  }

  async function toggleUserStatus(id: number, status: UserStatus): Promise<AdminUserRecord> {
    const res = await reqAdminToggleUserStatus(id, status);
    if (res.code !== 200 || !res.data) throw new Error(res.message || '更新用户状态失败');
    return res.data;
  }

  async function deleteUser(id: number): Promise<void> {
    const res = await reqAdminDeleteUser(id);
    if (res.code !== 200) throw new Error(res.message || '删除用户失败');
  }

  async function fetchAuditLogs(params?: {
    module?: string;
    keyword?: string;
    pageNo?: number;
    pageSize?: number;
  }): Promise<void> {
    loading.value = true;
    try {
      const res = await reqAdminAuditLogs(params);
      if (res.code === 200 && res.data) {
        auditLogs.value = res.data;
      }
    } finally {
      loading.value = false;
    }
  }

  async function fetchReviews(params?: {
    keyword?: string;
    rating?: 'all' | 'good' | 'mid' | 'bad';
    pageNo?: number;
    pageSize?: number;
  }): Promise<void> {
    loading.value = true;
    try {
      const res = await reqAdminReviews(params);
      if (res.code === 200 && res.data) {
        reviewList.value = res.data;
      }
    } finally {
      loading.value = false;
    }
  }

  async function deleteReview(id: number): Promise<void> {
    const res = await reqAdminDeleteReview(id);
    if (res.code !== 200) throw new Error(res.message || '删除评价失败');
  }

  return {
    overview,
    productList,
    orderList,
    orders,
    userList,
    users,
    reviewList,
    auditLogs,
    loading,
    fetchOverview,
    fetchProducts,
    uploadImage,
    createProduct,
    updateProduct,
    adjustProductStock,
    toggleProductStatus,
    batchToggleProductStatus,
    deleteProduct,
    exportProductsCsv,
    fetchOrders,
    updateOrderStatus,
    resolveOrderRefund,
    exportOrdersCsv,
    fetchUsers,
    createUser,
    updateUser,
    toggleUserStatus,
    deleteUser,
    fetchReviews,
    deleteReview,
    fetchAuditLogs,
  };
});
