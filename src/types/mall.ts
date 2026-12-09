export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
  ok: boolean;
}

export interface CategoryNode {
  categoryId: number;
  categoryName: string;
  categoryChild?: CategoryNode[];
}

export interface TrademarkItem {
  tmId: number;
  tmName: string;
}

export interface BrandCard extends TrademarkItem {
  enName: string;
  accent: string;
  count: number;
  trademarkValue: string;
}

export interface AttrItem {
  attrId: number;
  attrName: string;
  attrValueList: string[];
}

export interface GoodsItem {
  id: number;
  defaultImg: string;
  title: string;
  price: number;
  originalPrice: number;
  stock?: number;
  subsidyEligible: boolean;
  subsidyAmount: number;
  subsidyRateText?: string;
  subsidyRuleText?: string;
  isFlashSale: boolean;
  flashDiscountText?: string;
  flashSavedAmount?: number;
  hotScore: number;
}

export interface FlashMeta {
  slotId: number;
  slotStartTime: number;
  slotEndTime: number;
  slotLabel: string;
  serverTime: number;
}

export interface FlashSaleData extends FlashMeta {
  goodsList: GoodsItem[];
}

export interface SearchQueryParams {
  category1Id?: string | number;
  category2Id?: string | number;
  category3Id?: string | number;
  categoryName?: string;
  keyword?: string;
  subsidy?: string | number | boolean;
  flash?: string | number | boolean;
  order?: string;
  pageNo?: number;
  pageSize?: number;
  props?: string[];
  trademark?: string;
}

export interface SearchResponse {
  trademarkList: TrademarkItem[];
  attrsList: AttrItem[];
  goodsList: GoodsItem[];
  total: number;
  pageSize: number;
  pageNo: number;
  totalPages: number;
  flashMeta: FlashMeta;
}

export interface HeroBanner {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaText: string;
  theme: 'emerald' | 'crimson' | 'indigo' | 'amber';
  imgUrl: string;
  secondaryImgUrl?: string;
  route: {
    name: string;
    query?: Record<string, string | number>;
  };
}

export interface FloorLinkItem {
  text: string;
  subsidy?: boolean;
  query: Record<string, string | number>;
}

export interface FloorProductItem {
  skuId: number;
  title: string;
  shortTitle: string;
  imgUrl: string;
  price: number;
  originalPrice: number;
  stock?: number;
  subsidyEligible: boolean;
  subsidyAmount: number;
  isFlashSale: boolean;
  flashDiscountText?: string;
}

export interface FloorData {
  id: string;
  name: string;
  titleQuery: Record<string, string | number>;
  navList: FloorLinkItem[];
  keywords: FloorLinkItem[];
  leftProduct: FloorProductItem | null;
  carouselList: FloorProductItem[];
  gridLeft: FloorProductItem[];
  bigProduct: FloorProductItem | null;
  gridRight: FloorProductItem[];
}

export interface SkuImage {
  id: number;
  imgUrl: string;
}

export interface VariantPricing {
  colorName: string;
  versionName: string;
  specLabel: string;
  price: number;
  originalPrice: number;
  subsidyEligible: boolean;
  subsidyAmount: number;
  subsidyRateText: string;
  subsidyCap: number;
  subsidyRuleText: string;
  isFlashSale: boolean;
  flashDiscountText: string;
  flashSavedAmount: number;
  flashStartTime: number | null;
  flashEndTime: number | null;
  flashSlotLabel: string;
  serverTime: number;
}

export interface SkuInfo extends VariantPricing {
  id: number;
  skuName: string;
  skuDesc: string;
  skuDefaultImg: string;
  skuImageList: SkuImage[];
  stock?: number;
  defaultSpecKey: string;
  priceMatrix: Record<string, VariantPricing>;
}

export interface CategoryView {
  id: number;
  category1Id: number;
  category1Name: string;
  category2Id: number;
  category2Name: string;
  category3Id: number;
  category3Name: string;
}

export interface SaleAttrValue {
  id: number;
  saleAttrValueName: string;
  isChecked: string;
  priceDelta?: number;
  versionPrice?: number;
}

export interface SaleAttrGroup {
  id: number;
  saleAttrName: string;
  spuSaleAttrValueList: SaleAttrValue[];
}

export interface ProductSpecRow {
  label: string;
  value: string;
}

export interface ProductReviewItem {
  id: number;
  user: string;
  rating: number;
  spec: string;
  date: string;
  content: string;
  isUserReview?: boolean;
}

export interface ProductReviewSummary {
  goodRate: string;
  totalCount: number;
  list: ProductReviewItem[];
}

export interface ReviewEligibility {
  canReview: boolean;
  reason: 'guest' | 'not_purchased' | 'already_reviewed' | 'eligible';
  message: string;
}

export interface SkuDetailResponse {
  categoryView: CategoryView;
  skuInfo: SkuInfo;
  spuSaleAttrList: SaleAttrGroup[];
  specs: ProductSpecRow[];
  reviews: ProductReviewSummary;
  relatedGoods: GoodsItem[];
  isFavorited?: boolean;
  reviewEligibility?: ReviewEligibility;
}

export interface FavoriteItem {
  skuId: number;
  title: string;
  skuDesc?: string;
  defaultImg: string;
  price: number;
  originalPrice: number;
  stock: number;
  isAvailable: boolean;
  subsidyEligible: boolean;
  subsidyAmount: number;
  isFlashSale: boolean;
  flashDiscountText: string;
  createdAt: string;
}

export interface CartItem {
  id: number;
  skuId: number;
  skuName: string;
  imgUrl: string;
  colorName: string;
  versionName: string;
  specKey: string;
  specLabel: string;
  skuPrice: number;
  originalPrice?: number;
  skuNum: number;
  isChecked: number;
  stock?: number;
  isAvailable?: boolean;
  unavailableReason?: string;
  subsidyEligible?: boolean;
  subsidyAmount?: number;
  isFlashSale?: boolean;
  flashDiscountText?: string;
}

export interface CartBucket {
  cartInfoList: CartItem[];
}

export type UserRole = 'admin' | 'user';
export type UserStatus = 'active' | 'disabled';

export interface UserInfo {
  id: number;
  loginName: string;
  nickName: string;
  name: string;
  phoneNum: string;
  role?: UserRole;
}

export interface LoginResult {
  nickName: string;
  name: string;
  userId: number;
  role?: UserRole;
  token: string;
}

export interface RegionProvince {
  province: string;
  cities: string[];
}

export interface AddressItem {
  id: number;
  receiver: string;
  phone: string;
  province?: string;
  city?: string;
  region: string;
  detail: string;
  tag: string;
  isDefault: boolean;
}

export interface OrderLineItem {
  skuId: number;
  skuName: string;
  imgUrl: string;
  specLabel: string;
  skuPrice: number;
  originalPrice: number;
  skuNum: number;
  subsidyEligible: boolean;
  subsidyAmount: number;
  isFlashSale: boolean;
  flashDiscountText: string;
}

export type OrderStatus =
  | 'paid'
  | 'shipped'
  | 'completed'
  | 'refund_pending'
  | 'refunded'
  | 'cancelled';

export interface OrderLogistics {
  carrier: string;
  trackingNo: string;
  shipRemark?: string;
  shippedAt: string;
}

export interface OrderRefundInfo {
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reason: string;
  description?: string;
  previousStatus?: OrderStatus;
  requestedAt: string;
  resolvedAt?: string | null;
  adminNote?: string;
}

export interface OrderRecord {
  orderNo: string;
  status: OrderStatus;
  paymentMethod: string;
  address: AddressItem;
  items: OrderLineItem[];
  totalCount: number;
  totalOriginal: number;
  totalSubsidy: number;
  totalDiscount: number;
  totalPayable: number;
  logistics?: OrderLogistics | null;
  refund?: OrderRefundInfo | null;
  createdAt: string;
  paidAt: string;
  shippedAt?: string | null;
}

export interface BuyNowPayload {
  skuId: number;
  skuName: string;
  imgUrl: string;
  colorName: string;
  versionName: string;
  specLabel: string;
  skuPrice: number;
  originalPrice: number;
  skuNum: number;
  subsidyEligible: boolean;
  subsidyAmount: number;
  isFlashSale: boolean;
  flashDiscountText: string;
}

export interface SuggestItem {
  type: 'category' | 'brand' | 'product';
  label: string;
  sub: string;
  skuId?: number;
  query?: Record<string, string | number>;
}

export interface HotWordItem {
  label: string;
  kind: 'category' | 'brand';
  keyword?: string;
  query?: Record<string, string>;
}

export interface HotWordsResponse {
  mode: 'category' | 'brand';
  items: HotWordItem[];
}

export interface SearchPrefsResponse {
  history: string[];
  topKeyword: string;
  topCount: number;
}

export interface AdminCategoryStat {
  categoryId: number;
  categoryName: string;
  totalCount: number;
  onShelfCount: number;
  avgPrice: number;
}

export interface AdminOrderRecord extends OrderRecord {
  userId: number;
  buyerName: string;
  buyerPhone: string;
}

export interface AdminStorageStats {
  engine: string;
  journalMode: string;
  dbFile: string;
  auditLogCount: number;
}

export interface AuditLogRecord {
  id: number;
  adminId: number;
  adminName: string;
  module: 'product' | 'order' | 'user' | 'system' | string;
  action: string;
  targetId: string;
  targetName: string;
  detail: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string;
}

export interface AuditLogListResponse {
  records: AuditLogRecord[];
  total: number;
  pageNo: number;
  pageSize: number;
}

export interface AdminUploadResult {
  url: string;
  filename: string;
  size: number;
}

export type AdminDateRange = 'all' | 'today' | '7d' | '30d';

export interface AdminOverview {
  range?: AdminDateRange;
  kpis: {
    totalRevenue: number;
    totalSubsidySaved: number;
    totalOrders: number;
    pendingShipOrders: number;
    pendingRefundOrders?: number;
    totalProducts: number;
    onShelfProducts: number;
    offShelfProducts: number;
    subsidyProducts: number;
    lowStockProducts: number;
    totalUsers: number;
    totalReviews?: number;
  };
  statusCounts: {
    paid: number;
    shipped: number;
    completed: number;
    refund_pending?: number;
    refunded?: number;
    cancelled: number;
  };
  categoryStats: AdminCategoryStat[];
  recentOrders: AdminOrderRecord[];
  recentAudits?: AuditLogRecord[];
  storage?: AdminStorageStats;
}

export interface AdminOrderListResponse {
  records: AdminOrderRecord[];
  total: number;
  pageNo: number;
  pageSize: number;
  pendingShipCount: number;
  pendingRefundCount: number;
}

export interface AdminUserListResponse {
  records: AdminUserRecord[];
  total: number;
  pageNo: number;
  pageSize: number;
  summary: {
    totalAll: number;
    adminCount: number;
    disabledCount: number;
  };
}

export interface AdminReviewRecord {
  id: number;
  skuId: number;
  userId: number;
  userName: string;
  rating: number;
  spec: string;
  content: string;
  createdAt: string;
  productTitle: string;
  productImg: string;
}

export interface AdminReviewListResponse {
  records: AdminReviewRecord[];
  total: number;
  pageNo: number;
  pageSize: number;
}

export interface AdminProductRecord {
  id: number;
  title: string;
  skuDesc: string;
  price: number;
  finalPrice: number;
  stock: number;
  status: 'on' | 'off';
  defaultImg: string;
  tmId: number;
  tmName: string;
  category1Id: number;
  category1Name: string;
  category2Id: number;
  category2Name: string;
  category3Id: number;
  category3Name: string;
  colors: string[];
  versions: string[];
  versionPrices: number[] | null;
  defaultVersionIndex?: number;
  hotScore: number;
  isCustom: boolean;
  subsidyEligible: boolean;
  subsidyAmount: number;
  isFlashSale: boolean;
  flashDiscountText?: string;
}

export interface AdminProductListResponse {
  records: AdminProductRecord[];
  total: number;
  pageNo: number;
  pageSize: number;
  availableImages: string[];
}

export interface AdminProductPayload {
  title: string;
  skuDesc?: string;
  price: number;
  stock: number;
  defaultImg: string;
  tmName: string;
  category1Id: number;
  category2Id: number;
  category3Id: number;
  colors: string[];
  versions: string[];
  versionPrices: number[];
  defaultVersionIndex?: number;
  status: 'on' | 'off';
}

export interface AdminUserRecord {
  id: number;
  phone: string;
  name: string;
  nickName: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  orderCount: number;
  totalSpent: number;
  topSearchKeyword: string;
}

export interface AdminUserCreatePayload {
  phone: string;
  name: string;
  password: string;
  role: UserRole;
  status: UserStatus;
}

export interface AdminUserUpdatePayload {
  phone?: string;
  name?: string;
  password?: string;
  role?: UserRole;
  status?: UserStatus;
}
