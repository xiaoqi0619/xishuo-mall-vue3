import request, { requestBlob } from './request';
import type {
  AddressItem,
  AdminDateRange,
  AdminOrderListResponse,
  AdminOrderRecord,
  AdminOverview,
  AdminProductListResponse,
  AdminProductPayload,
  AdminProductRecord,
  AdminReviewListResponse,
  AdminUploadResult,
  AdminUserCreatePayload,
  AdminUserListResponse,
  AdminUserRecord,
  AdminUserUpdatePayload,
  AuditLogListResponse,
  BrandCard,
  BuyNowPayload,
  CartBucket,
  CategoryNode,
  FavoriteItem,
  FlashSaleData,
  FloorData,
  HeroBanner,
  HotWordsResponse,
  LoginResult,
  OrderRecord,
  OrderStatus,
  ProductReviewSummary,
  RegionProvince,
  ReviewEligibility,
  SearchPrefsResponse,
  SearchQueryParams,
  SearchResponse,
  SkuDetailResponse,
  SuggestItem,
  UserInfo,
  UserRole,
  UserStatus,
} from '@/types/mall';

// 首页 & 分类
export const reqCategoryList = () =>
  request<CategoryNode[]>({ url: '/product/getBaseCategoryList', method: 'get' });

export const reqHeroBanners = () =>
  request<HeroBanner[]>({ url: '/banners', method: 'get' });

export const reqBrandWall = () =>
  request<BrandCard[]>({ url: '/brands', method: 'get' });

export const reqFloorList = () =>
  request<FloorData[]>({ url: '/floor', method: 'get' });

export const reqFlashSale = () =>
  request<FlashSaleData>({ url: '/flash-sale', method: 'get' });

export const reqSearchSuggest = (q: string) =>
  request<SuggestItem[]>({ url: '/suggest', method: 'get', params: { q } });

export const reqHotWords = (params: {
  mode: 'default' | 'focus' | 'search' | 'product' | 'category';
  skuId?: string | number;
  keyword?: string;
  topKeyword?: string;
  topCount?: number;
  category1Id?: string | number;
  category2Id?: string | number;
  category3Id?: string | number;
}) => request<HotWordsResponse>({ url: '/hot-words', method: 'get', params });

export const reqGetUserSearchPrefs = () =>
  request<SearchPrefsResponse>({ url: '/user/search-prefs', method: 'get' });

export const reqRecordUserSearch = (keyword: string) =>
  request<SearchPrefsResponse>({ url: '/user/search-prefs', method: 'post', data: { keyword } });

export const reqClearUserSearchPrefs = () =>
  request<SearchPrefsResponse>({ url: '/user/search-prefs', method: 'delete' });

// 商品列表 & 详情
export const reqSearchList = (params: SearchQueryParams) =>
  request<SearchResponse>({ url: '/list', method: 'post', data: params });

export const reqGoodsDetail = (skuId: number | string) =>
  request<SkuDetailResponse>({ url: `/item/${skuId}`, method: 'get' });

export const reqCreateProductReview = (
  skuId: number | string,
  data: { rating: number; content: string; spec?: string }
) =>
  request<{ reviews: ProductReviewSummary; reviewEligibility: ReviewEligibility }>({
    url: `/item/${skuId}/reviews`,
    method: 'post',
    data,
  });

// 商品收藏夹
export const reqFavorites = () =>
  request<FavoriteItem[]>({ url: '/favorites', method: 'get' });

export const reqAddFavorite = (skuId: number | string) =>
  request<{ skuId: number; isFavorited: boolean }>({
    url: `/favorites/${skuId}`,
    method: 'post',
  });

export const reqRemoveFavorite = (skuId: number | string) =>
  request<{ skuId: number; isFavorited: boolean }>({
    url: `/favorites/${skuId}`,
    method: 'delete',
  });

// 购物车
export const reqAddOrUpdateCart = (
  skuId: number | string,
  skuNum: number,
  payload?: { colorName?: string; versionName?: string; cartItemId?: number }
) =>
  request<null>({
    url: `/cart/addToCart/${skuId}/${skuNum}`,
    method: 'post',
    data: payload || {},
  });

export const reqCartList = () =>
  request<CartBucket[]>({ url: '/cart/cartList', method: 'get' });

export const reqDeleteCartItem = (targetId: number | string) =>
  request<null>({ url: `/cart/deleteCart/${targetId}`, method: 'delete' });

export const reqBatchDeleteCart = (itemIds: number[]) =>
  request<null>({ url: '/cart/batchDelete', method: 'post', data: { itemIds } });

export const reqCheckCartItem = (targetId: number | string, isChecked: number) =>
  request<null>({ url: `/cart/checkCart/${targetId}/${isChecked}`, method: 'get' });

export const reqCheckAllCart = (isChecked: number) =>
  request<null>({ url: '/cart/checkAll', method: 'post', data: { isChecked } });

// 收货地址 & 省市级联 & 订单
export const reqRegions = () =>
  request<RegionProvince[]>({ url: '/regions', method: 'get' });

export const reqAddresses = () =>
  request<AddressItem[]>({ url: '/addresses', method: 'get' });

export const reqCreateAddress = (data: Omit<AddressItem, 'id'>) =>
  request<AddressItem>({ url: '/addresses', method: 'post', data });

export const reqUpdateAddress = (id: number, data: Omit<AddressItem, 'id'>) =>
  request<AddressItem[]>({ url: `/addresses/${id}`, method: 'put', data });

export const reqSetDefaultAddress = (id: number) =>
  request<AddressItem[]>({ url: `/addresses/${id}/default`, method: 'put' });

export const reqDeleteAddress = (id: number) =>
  request<AddressItem[]>({ url: `/addresses/${id}`, method: 'delete' });

export const reqOrders = () =>
  request<OrderRecord[]>({ url: '/orders', method: 'get' });

export const reqCreateOrder = (data: {
  addressId: number;
  paymentMethod: string;
  buyNowItem?: Pick<BuyNowPayload, 'skuId' | 'skuNum' | 'colorName' | 'versionName'> | null;
}) => request<OrderRecord>({ url: '/orders', method: 'post', data });

export const reqUpdateOrderStatus = (
  orderNo: string,
  status: Extract<OrderStatus, 'completed' | 'cancelled'>
) => request<OrderRecord>({ url: `/orders/${orderNo}/status`, method: 'put', data: { status } });

export const reqOrderRefund = (
  orderNo: string,
  data: { action?: 'request' | 'cancel'; reason?: string; description?: string }
) => request<OrderRecord>({ url: `/orders/${orderNo}/refund`, method: 'post', data });

// 用户认证与个人设置
export const reqSendCode = (phone: string) =>
  request<string>({ url: `/user/passport/sendCode/${encodeURIComponent(phone)}`, method: 'get' });

export const reqRegister = (data: { phone: string; code: string; password: string }) =>
  request<null>({ url: '/user/passport/register', method: 'post', data });

export const reqLogin = (data: { phone: string; password: string; requireAdmin?: boolean }) =>
  request<LoginResult>({ url: '/user/passport/login', method: 'post', data });

export const reqUserInfo = () =>
  request<UserInfo>({ url: '/user/passport/auth/getUserInfo', method: 'get' });

export const reqUpdateUserProfile = (data: { nickName: string }) =>
  request<UserInfo>({ url: '/user/profile', method: 'put', data });

export const reqUpdateUserPassword = (data: { oldPassword: string; newPassword: string }) =>
  request<null>({ url: '/user/password', method: 'put', data });

export const reqLogout = () =>
  request<null>({ url: '/user/passport/logout', method: 'get' });

// 管理员后台接口
export const reqAdminOverview = (params?: { range?: AdminDateRange }) =>
  request<AdminOverview>({ url: '/admin/overview', method: 'get', params });

export const reqAdminProducts = (params: {
  keyword?: string;
  category1Id?: number | string;
  status?: 'all' | 'on' | 'off';
  subsidy?: 'all' | '1' | '0';
  lowStock?: string | number;
  pageNo?: number;
  pageSize?: number;
}) => request<AdminProductListResponse>({ url: '/admin/products', method: 'get', params });

export const reqAdminUploadImage = (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  return request<AdminUploadResult>({
    url: '/admin/upload',
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const reqAdminCreateProduct = (data: AdminProductPayload) =>
  request<AdminProductRecord>({ url: '/admin/products', method: 'post', data });

export const reqAdminUpdateProduct = (id: number, data: Partial<AdminProductPayload>) =>
  request<AdminProductRecord>({ url: `/admin/products/${id}`, method: 'put', data });

export const reqAdminUpdateStock = (id: number, data: { delta?: number; stock?: number }) =>
  request<{ id: number; stock: number }>({
    url: `/admin/products/${id}/stock`,
    method: 'patch',
    data,
  });

export const reqAdminToggleProductStatus = (id: number, status: 'on' | 'off') =>
  request<{ id: number; status: 'on' | 'off' }>({
    url: `/admin/products/${id}/status`,
    method: 'patch',
    data: { status },
  });

export const reqAdminBatchProductStatus = (ids: number[], status: 'on' | 'off') =>
  request<{ updatedCount: number; status: 'on' | 'off' }>({
    url: '/admin/products/batch-status',
    method: 'post',
    data: { ids, status },
  });

export const reqAdminDeleteProduct = (id: number) =>
  request<null>({ url: `/admin/products/${id}`, method: 'delete' });

export const reqAdminOrders = (params?: {
  status?: string;
  keyword?: string;
  range?: AdminDateRange;
  pageNo?: number;
  pageSize?: number;
}) => request<AdminOrderListResponse>({ url: '/admin/orders', method: 'get', params });

export const reqAdminUpdateOrderStatus = (
  orderNo: string,
  status: OrderStatus,
  logistics?: { carrier?: string; trackingNo?: string; shipRemark?: string }
) =>
  request<AdminOrderRecord>({
    url: `/admin/orders/${orderNo}/status`,
    method: 'put',
    data: { status, ...(logistics || {}) },
  });

export const reqAdminResolveOrderRefund = (
  orderNo: string,
  data: { decision: 'approve' | 'reject'; adminNote?: string }
) =>
  request<AdminOrderRecord>({
    url: `/admin/orders/${orderNo}/refund`,
    method: 'post',
    data,
  });

export const reqAdminExportOrdersCsv = (params?: {
  status?: string;
  keyword?: string;
  range?: AdminDateRange;
}) => requestBlob({ url: '/admin/export/orders', method: 'get', params });

export const reqAdminExportProductsCsv = (params?: {
  keyword?: string;
  category1Id?: number | string;
  status?: 'all' | 'on' | 'off';
  lowStock?: string | number;
}) => requestBlob({ url: '/admin/export/products', method: 'get', params });

export const reqAdminAuditLogs = (params?: {
  module?: string;
  keyword?: string;
  pageNo?: number;
  pageSize?: number;
}) => request<AuditLogListResponse>({ url: '/admin/audit-logs', method: 'get', params });

export const reqAdminReviews = (params?: {
  keyword?: string;
  rating?: 'all' | 'good' | 'mid' | 'bad';
  pageNo?: number;
  pageSize?: number;
}) => request<AdminReviewListResponse>({ url: '/admin/reviews', method: 'get', params });

export const reqAdminDeleteReview = (id: number) =>
  request<null>({ url: `/admin/reviews/${id}`, method: 'delete' });

export const reqAdminUsers = (params?: {
  keyword?: string;
  role?: 'all' | UserRole;
  status?: 'all' | UserStatus;
  pageNo?: number;
  pageSize?: number;
}) => request<AdminUserListResponse>({ url: '/admin/users', method: 'get', params });

export const reqAdminCreateUser = (data: AdminUserCreatePayload) =>
  request<AdminUserRecord>({ url: '/admin/users', method: 'post', data });

export const reqAdminUpdateUser = (id: number, data: AdminUserUpdatePayload) =>
  request<AdminUserRecord>({ url: `/admin/users/${id}`, method: 'put', data });

export const reqAdminToggleUserStatus = (id: number, status: UserStatus) =>
  request<AdminUserRecord>({
    url: `/admin/users/${id}/status`,
    method: 'patch',
    data: { status },
  });

export const reqAdminDeleteUser = (id: number) =>
  request<null>({ url: `/admin/users/${id}`, method: 'delete' });
