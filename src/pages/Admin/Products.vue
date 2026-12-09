<template>
  <div class="admin-products">
    <!-- 顶部筛选与操作栏 -->
    <div class="toolbar-card">
      <div class="filters">
        <input
          v-model.trim="filters.keyword"
          type="text"
          class="search-input"
          aria-label="搜索商品名称或品牌"
          placeholder="搜索商品名称 / 品牌 / 编号"
          @keyup.enter="onSearch"
        />
        <AdminSelect
          v-model="filters.category1Id"
          :options="categoryFilterOptions"
          aria-label="按分类筛选"
          @change="onSearch"
        />
        <div class="seg-tabs" role="group" aria-label="上下架状态筛选">
          <button
            type="button"
            :class="['seg-btn', { active: filters.status === 'all' }]"
            @click="filters.status = 'all'; onSearch()"
          >全部</button>
          <button
            type="button"
            :class="['seg-btn', { active: filters.status === 'on' }]"
            @click="filters.status = 'on'; onSearch()"
          >已上架</button>
          <button
            type="button"
            :class="['seg-btn', { active: filters.status === 'off' }]"
            @click="filters.status = 'off'; onSearch()"
          >已下架</button>
        </div>
        <button
          type="button"
          class="btn-low-stock"
          :class="{ active: filters.lowStock }"
          @click="toggleLowStockFilter"
        >
          库存偏低 (≤20)
        </button>
        <button type="button" class="btn-search" @click="onSearch">查询</button>
      </div>

      <div class="toolbar-right">
        <span class="notice-pill" v-if="notice">{{ notice }}</span>
        <button type="button" class="btn-export" :disabled="exporting" @click="handleExportCsv">
          {{ exporting ? '导出中...' : '导出表格' }}
        </button>
        <button type="button" class="btn-add" @click="openCreate">+ 新增商品</button>
      </div>
    </div>

    <!-- 批量操作栏 -->
    <div class="batch-bar" v-if="selectedIds.length > 0">
      <span class="batch-info">已勾选 <strong>{{ selectedIds.length }}</strong> 款商品</span>
      <div class="batch-actions">
        <button type="button" class="batch-btn success" @click="handleBatchStatus('on')">批量上架</button>
        <button type="button" class="batch-btn warn" @click="handleBatchStatus('off')">批量下架</button>
        <button type="button" class="batch-btn ghost" @click="selectedIds = []">取消选择</button>
      </div>
    </div>

    <!-- 商品管理表格 -->
    <div class="table-card">
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th class="col-check">
                <input
                  type="checkbox"
                  aria-label="全选当前页商品"
                  :checked="allPageSelected"
                  @change="toggleSelectAll"
                />
              </th>
              <th>商品</th>
              <th>分类 / 品牌</th>
              <th>售价</th>
              <th>当前库存</th>
              <th>状态</th>
              <th class="col-ops">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in records" :key="item.id" :class="{ 'row-off': item.status === 'off' }">
              <td class="col-check">
                <input
                  type="checkbox"
                  :aria-label="`选择商品 ${item.title}`"
                  :checked="selectedIds.includes(item.id)"
                  @change="toggleSelectOne(item.id)"
                />
              </td>
              <td>
                <div class="prod-cell">
                  <div class="thumb-frame">
                    <img :src="item.defaultImg" :alt="item.title" class="prod-thumb" loading="lazy" />
                  </div>
                  <div class="prod-meta">
                    <p class="prod-title">{{ item.title }}</p>
                    <div class="prod-sub">
                      <span class="mono-id">编号 {{ item.id }}</span>
                      <span class="custom-tag" v-if="item.isCustom">新增</span>
                      <span class="subsidy-tag" v-if="item.subsidyEligible">
                        国补 -¥{{ item.subsidyAmount }}
                      </span>
                    </div>
                  </div>
                </div>
              </td>
              <td>
                <div class="cat-cell">
                  <strong>{{ item.category1Name }}</strong>
                  <span>{{ item.category3Name }} · {{ item.tmName }}</span>
                </div>
              </td>
              <td class="price-cell">
                <strong>¥{{ item.price }}</strong>
                <span v-if="item.finalPrice < item.price" class="sub-final">折后 ¥{{ item.finalPrice }}</span>
              </td>
              <td class="stock-cell" :class="{ low: item.stock <= 20 }">
                <div class="stock-inline">
                  <span>{{ item.stock }}</span>
                  <button
                    type="button"
                    class="restock-mini"
                    @click="openRestock(item)"
                  >补货</button>
                </div>
              </td>
              <td>
                <span class="status-pill" :class="item.status === 'on' ? 'on' : 'off'">
                  <span class="s-dot"></span>
                  {{ item.status === 'on' ? '已上架' : '已下架' }}
                </span>
              </td>
              <td class="col-ops">
                <div class="ops-group">
                  <button type="button" class="op-btn" @click="openEdit(item)">编辑</button>
                  <button
                    v-if="item.status === 'on'"
                    type="button"
                    class="op-btn warn"
                    @click="pendingStatusItem = item"
                  >下架</button>
                  <button
                    v-else
                    type="button"
                    class="op-btn success"
                    @click="handleImmediateOnShelf(item)"
                  >上架</button>
                  <button type="button" class="op-btn danger" @click="pendingDeleteItem = item">
                    删除
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!records.length">
              <td colspan="7" class="empty-cell">暂无符合条件的商品</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        v-if="total > 0"
        :pageNo="filters.pageNo"
        :pageSize="filters.pageSize"
        :total="total"
        :continues="5"
        @getPageNo="onPageChange"
      />
    </div>

    <!-- 快捷补货弹窗 -->
    <Teleport to="body">
      <div
        v-if="restockItem"
        class="restock-mask"
        role="dialog"
        aria-modal="true"
        @click.self="restockItem = null"
      >
        <div class="restock-box">
          <div class="restock-head">
            <h4>商品补货</h4>
            <button type="button" class="close-x" @click="restockItem = null">×</button>
          </div>
          <p class="restock-title">{{ restockItem.title }}</p>
          <p class="restock-cur">当前库存：<strong>{{ restockItem.stock }}</strong> 件</p>
          <div class="quick-chips">
            <button type="button" class="q-chip" @click="restockDelta = 10">+10 件</button>
            <button type="button" class="q-chip" @click="restockDelta = 50">+50 件</button>
            <button type="button" class="q-chip" @click="restockDelta = 100">+100 件</button>
          </div>
          <div class="restock-input-row">
            <label for="restock-delta">补货数量</label>
            <input
              id="restock-delta"
              type="number"
              min="1"
              v-model.number="restockDelta"
            />
          </div>
          <div class="restock-foot">
            <button type="button" class="btn-cancel" @click="restockItem = null">取消</button>
            <button type="button" class="btn-confirm" @click="confirmRestock">确定补货</button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 新增 / 编辑商品弹窗 -->
    <ProductFormModal
      :visible="formVisible"
      :editProduct="editingProduct"
      :availableImages="availableImages"
      @close="formVisible = false"
      @saved="handleSaveProduct"
    />

    <!-- 下架确认 -->
    <ConfirmModal
      :visible="Boolean(pendingStatusItem)"
      title="下架商品"
      :message="
        pendingStatusItem
          ? `确定下架「${pendingStatusItem.title}」吗？下架后顾客将无法在商城看到或购买该商品。`
          : ''
      "
      confirm-text="确定下架"
      cancel-text="取消"
      tone="danger"
      @cancel="pendingStatusItem = null"
      @confirm="confirmOffShelf"
    />

    <!-- 删除确认 -->
    <ConfirmModal
      :visible="Boolean(pendingDeleteItem)"
      title="删除商品"
      :message="
        pendingDeleteItem
          ? `确定删除「${pendingDeleteItem.title}」吗？删除后无法恢复，请确认。`
          : ''
      "
      confirm-text="确定删除"
      cancel-text="取消"
      tone="danger"
      @cancel="pendingDeleteItem = null"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useAdminStore } from '@/stores/admin';
import { useHomeStore } from '@/stores/home';
import { useNotice } from '@/composables/useNotice';
import AdminSelect from './AdminSelect.vue';
import ProductFormModal from './ProductFormModal.vue';
import type { AdminProductPayload, AdminProductRecord } from '@/types/mall';

const route = useRoute();
const adminStore = useAdminStore();
const homeStore = useHomeStore();

const filters = reactive({
  keyword: '',
  category1Id: '' as string | number,
  status: 'all' as 'all' | 'on' | 'off',
  lowStock: false,
  pageNo: 1,
  pageSize: 10,
});

const selectedIds = ref<number[]>([]);
const formVisible = ref(false);
const editingProduct = ref<AdminProductRecord | null>(null);
const restockItem = ref<AdminProductRecord | null>(null);
const restockDelta = ref(50);
const pendingStatusItem = ref<AdminProductRecord | null>(null);
const pendingDeleteItem = ref<AdminProductRecord | null>(null);
const exporting = ref(false);
const { notice, showNotice } = useNotice();

const records = computed(() => adminStore.productList?.records || []);
const total = computed(() => adminStore.productList?.total || 0);
const availableImages = computed(() => adminStore.productList?.availableImages || []);
const categoryFilterOptions = computed(() => [
  { label: '全部分类', value: '' },
  ...homeStore.categoryList.map((c1) => ({
    label: c1.categoryName,
    value: c1.categoryId,
  })),
]);

const allPageSelected = computed(
  () => records.value.length > 0 && records.value.every((r) => selectedIds.value.includes(r.id))
);

function loadList(): void {
  selectedIds.value = [];
  adminStore
    .fetchProducts({
      keyword: filters.keyword,
      category1Id: filters.category1Id,
      status: filters.status,
      lowStock: filters.lowStock ? '1' : undefined,
      pageNo: filters.pageNo,
      pageSize: filters.pageSize,
    })
    .catch(() => {});
}

function onSearch(): void {
  filters.pageNo = 1;
  loadList();
}

function toggleLowStockFilter(): void {
  filters.lowStock = !filters.lowStock;
  onSearch();
}

function onPageChange(page: number): void {
  filters.pageNo = page;
  loadList();
}

function toggleSelectAll(): void {
  if (allPageSelected.value) {
    selectedIds.value = [];
  } else {
    selectedIds.value = records.value.map((r) => r.id);
  }
}

function toggleSelectOne(id: number): void {
  if (selectedIds.value.includes(id)) {
    selectedIds.value = selectedIds.value.filter((x) => x !== id);
  } else {
    selectedIds.value = [...selectedIds.value, id];
  }
}

async function handleBatchStatus(status: 'on' | 'off'): Promise<void> {
  if (!selectedIds.value.length) return;
  try {
    const cnt = await adminStore.batchToggleProductStatus(selectedIds.value, status);
    showNotice(`已批量${status === 'on' ? '上架' : '下架'} ${cnt} 款商品`);
    loadList();
  } catch {
    // ignore
  }
}

function openRestock(item: AdminProductRecord): void {
  restockItem.value = item;
  restockDelta.value = 50;
}

async function confirmRestock(): Promise<void> {
  const item = restockItem.value;
  const delta = Math.max(1, Math.round(Number(restockDelta.value) || 0));
  if (!item || delta <= 0) return;
  restockItem.value = null;
  try {
    const nextStock = await adminStore.adjustProductStock(item.id, { delta });
    showNotice(`补货成功，当前库存 ${nextStock} 件`);
    loadList();
  } catch {
    // ignore
  }
}

async function handleExportCsv(): Promise<void> {
  exporting.value = true;
  try {
    await adminStore.exportProductsCsv({
      keyword: filters.keyword,
      category1Id: filters.category1Id,
      status: filters.status,
      lowStock: filters.lowStock ? '1' : undefined,
    });
    showNotice('商品表格已导出');
  } finally {
    exporting.value = false;
  }
}

function openCreate(): void {
  editingProduct.value = null;
  formVisible.value = true;
}

function openEdit(item: AdminProductRecord): void {
  editingProduct.value = item;
  formVisible.value = true;
}

async function handleSaveProduct(payload: AdminProductPayload, editId: number | null): Promise<void> {
  try {
    if (editId) {
      await adminStore.updateProduct(editId, payload);
      showNotice('商品信息已保存');
    } else {
      await adminStore.createProduct(payload);
      filters.pageNo = 1;
      showNotice('新商品已发布');
    }
    formVisible.value = false;
    loadList();
  } catch {
    // ignore
  }
}

async function confirmOffShelf(): Promise<void> {
  const item = pendingStatusItem.value;
  pendingStatusItem.value = null;
  if (!item) return;
  await adminStore.toggleProductStatus(item.id, 'off').catch(() => {});
  showNotice('商品已下架');
  loadList();
}

async function handleImmediateOnShelf(item: AdminProductRecord): Promise<void> {
  await adminStore.toggleProductStatus(item.id, 'on').catch(() => {});
  showNotice('商品已重新上架');
  loadList();
}

async function confirmDelete(): Promise<void> {
  const item = pendingDeleteItem.value;
  pendingDeleteItem.value = null;
  if (!item) return;
  await adminStore.deleteProduct(item.id).catch(() => {});
  showNotice('商品已删除');
  loadList();
}

onMounted(() => {
  if (route.query.lowStock === '1') {
    filters.lowStock = true;
  }
  loadList();
});
</script>

<style lang="less" scoped>
.admin-products {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.toolbar-card {
  .filters {
    flex: 1 1 360px;

    .btn-low-stock {
      height: 32px;
      padding: 0 10px;
      border-radius: 7px;
      border: 1px solid #dcdfe6;
      background: #ffffff;
      color: #4b5563;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      flex-shrink: 0;

      &:hover:not(.active) {
        background: #f5f6fa;
        color: #111827;
      }

      &.active {
        border-color: #fde68a;
        background: #fffbeb;
        color: #b45309;
        font-weight: 600;
      }
    }
  }

  .toolbar-right .btn-export {
    height: 32px;
    padding: 0 12px;
    border-radius: 7px;
    border: 1px solid #dcdfe6;
    background: #ffffff;
    color: #374151;
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    flex-shrink: 0;

    &:hover:not(:disabled) {
      background: #f5f6fa;
      border-color: #cbd2df;
      color: #111827;
    }
  }
}

.batch-bar {
  background: #eff6ff;
  border-radius: 8px;
  border: 1px solid #bfdbfe;
  padding: 10px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;

  .batch-info {
    font-size: 12px;
    color: #1d4ed8;

    strong {
      color: #1e293b;
    }
  }

  .batch-actions {
    display: flex;
    align-items: center;
    gap: 8px;

    .batch-btn {
      height: 26px;
      padding: 0 10px;
      border-radius: 6px;
      font-family: inherit;
      font-size: 11px;
      font-weight: 500;
      white-space: nowrap;

      &.success {
        border: 1px solid #a7f3d0;
        background: #ecfdf5;
        color: #047857;
      }

      &.warn {
        border: 1px solid #fde68a;
        background: #fffbeb;
        color: #b45309;
      }

      &.ghost {
        border: 1px solid #bfdbfe;
        background: #ffffff;
        color: #4b5563;
      }
    }
  }
}

.table-card {
  padding: 6px 16px 16px;
}

.data-table {
  width: 100%;
  min-width: 820px;
  border-collapse: collapse;

  .col-check {
    width: 34px;
    text-align: center;

    input[type='checkbox'] {
      accent-color: #1677ff;
      cursor: pointer;
    }
  }

  th {
    text-align: left;
    padding: 11px 10px;
    font-size: 11px;
    font-weight: 600;
    color: #6b7280;
    white-space: nowrap;
    border-bottom: 1px solid #eef0f4;
  }

  td {
    padding: 11px 10px;
    border-bottom: 1px solid #f3f4f8;
    vertical-align: middle;
  }

  tbody tr:hover td {
    background: #f9fafc;
  }

  tr.row-off {
    .prod-title,
    .thumb-frame {
      opacity: 0.55;
    }
  }

  .empty-cell {
    text-align: center;
    padding: 40px 10px;
    color: #9ca3af;
    font-size: 12px;
  }

  .prod-cell {
    display: flex;
    align-items: center;
    gap: 11px;
    max-width: 330px;

    .thumb-frame {
      width: 44px;
      height: 44px;
      border-radius: 7px;
      background: #f8f9fb;
      border: 1px solid #eceef3;
      padding: 3px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      .prod-thumb {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    }

    .prod-meta {
      min-width: 0;

      .prod-title {
        font-size: 13px;
        font-weight: 500;
        color: #111827;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .prod-sub {
        margin-top: 4px;
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        white-space: nowrap;

        .mono-id {
          font-variant-numeric: tabular-nums;
          color: #9ca3af;
        }

        .custom-tag {
          padding: 1px 5px;
          border-radius: 4px;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          color: #1677ff;
          font-size: 10px;
          font-weight: 500;
        }

        .subsidy-tag {
          padding: 1px 6px;
          border-radius: 4px;
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #047857;
          font-size: 10px;
          font-weight: 600;
        }
      }
    }
  }

  .cat-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
    white-space: nowrap;

    strong {
      font-size: 12px;
      font-weight: 500;
      color: #1f2937;
    }

    span {
      font-size: 11px;
      color: #6b7280;
    }
  }

  .price-cell {
    white-space: nowrap;

    strong {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: #111827;
      font-variant-numeric: tabular-nums;
    }

    .sub-final {
      font-size: 11px;
      color: #047857;
      font-variant-numeric: tabular-nums;
    }
  }

  .stock-cell {
    font-size: 12px;
    font-weight: 500;
    color: #374151;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;

    &.low {
      color: #dc2626;
      font-weight: 600;
    }

    .stock-inline {
      display: inline-flex;
      align-items: center;
      gap: 6px;

      .restock-mini {
        height: 20px;
        padding: 0 7px;
        border-radius: 4px;
        border: 1px solid #bfdbfe;
        background: #eff6ff;
        color: #1677ff;
        font-family: inherit;
        font-size: 11px;
        font-weight: 500;

        &:hover {
          background: #dbeafe;
        }
      }
    }
  }

  .status-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: 5px;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;

    .s-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
    }

    &.on {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #047857;

      .s-dot { background: #10b981; }
    }

    &.off {
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
      color: #6b7280;

      .s-dot { background: #9ca3af; }
    }
  }

  .col-ops {
    text-align: right;
    white-space: nowrap;
  }
}

.restock-mask {
  position: fixed;
  inset: 0;
  z-index: 2150;
  background: rgba(15, 23, 42, 0.42);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.restock-box {
  width: 100%;
  max-width: 360px;
  background: #ffffff;
  border: 1px solid #e5e7ef;
  border-radius: 12px;
  padding: 18px 20px;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.18);
  color: #111827;

  .restock-head {
    display: flex;
    align-items: center;
    justify-content: space-between;

    h4 {
      font-size: 14px;
      font-weight: 600;
    }

    .close-x {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      border: 1px solid #e5e7ef;
      background: #f8f9fb;
      color: #6b7280;
    }
  }

  .restock-title {
    margin-top: 10px;
    font-size: 12px;
    color: #374151;
  }

  .restock-cur {
    margin-top: 4px;
    font-size: 12px;
    color: #6b7280;

    strong {
      color: #d97706;
    }
  }

  .quick-chips {
    margin-top: 12px;
    display: flex;
    gap: 6px;

    .q-chip {
      flex: 1;
      height: 28px;
      border-radius: 6px;
      border: 1px solid #dcdfe6;
      background: #f8f9fb;
      color: #374151;
      font-family: inherit;
      font-size: 12px;

      &:hover {
        border-color: #1677ff;
        background: #eff6ff;
        color: #1677ff;
      }
    }
  }

  .restock-input-row {
    margin-top: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;

    label {
      font-size: 12px;
      color: #4b5563;
    }

    input {
      width: 140px;
      height: 32px;
      padding: 0 10px;
      border-radius: 6px;
      border: 1px solid #d1d5db;
      background: #ffffff;
      color: #111827;
      font-family: inherit;
      font-size: 13px;
      outline: none;

      &:focus {
        border-color: #1677ff;
        box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.14);
      }
    }
  }

  .restock-foot {
    margin-top: 16px;
    display: flex;
    justify-content: flex-end;
    gap: 8px;

    .btn-cancel {
      height: 30px;
      padding: 0 12px;
      border-radius: 6px;
      border: 1px solid #d1d5db;
      background: #ffffff;
      color: #4b5563;
      font-size: 12px;
    }

    .btn-confirm {
      height: 30px;
      padding: 0 14px;
      border-radius: 6px;
      border: none;
      background: #1677ff;
      color: #ffffff;
      font-size: 12px;
      font-weight: 500;

      &:hover {
        background: #0958d9;
      }
    }
  }
}
</style>
