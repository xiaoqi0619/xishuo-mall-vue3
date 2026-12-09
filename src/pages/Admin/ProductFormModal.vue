<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-mask" role="dialog" aria-modal="true" @click.self="emit('close')">
      <div class="modal-box">
        <div class="modal-head">
          <div class="head-title">
            <span class="head-dot" aria-hidden="true"></span>
            <h3>{{ editProduct ? '编辑商品' : '新增商品' }}</h3>
          </div>
          <button type="button" class="close-btn" aria-label="关闭弹窗" @click="emit('close')">×</button>
        </div>

        <form class="product-form" @submit.prevent="handleSubmit">
          <div class="form-grid">
            <div class="field full">
              <label for="pf-title">商品名称</label>
              <input id="pf-title" v-model.trim="form.title" placeholder="例如：华为 Mate 70 Pro 12GB+512GB" required />
            </div>

            <div class="field full">
              <label for="pf-desc">卖点描述</label>
              <input id="pf-desc" v-model.trim="form.skuDesc" placeholder="核心卖点简述" />
            </div>

            <div class="field">
              <label for="pf-c1">一级分类</label>
              <AdminSelect
                id="pf-c1"
                :modelValue="form.category1Id"
                size="md"
                :options="c1SelectOptions"
                aria-label="一级分类"
                @update:modelValue="onC1Select"
              />
            </div>

            <div class="field">
              <label for="pf-c2">二级分类</label>
              <AdminSelect
                id="pf-c2"
                :modelValue="form.category2Id"
                size="md"
                :options="c2SelectOptions"
                aria-label="二级分类"
                @update:modelValue="onC2Select"
              />
            </div>

            <div class="field">
              <label for="pf-c3">三级分类</label>
              <AdminSelect
                id="pf-c3"
                :modelValue="form.category3Id"
                size="md"
                :options="c3SelectOptions"
                aria-label="三级分类"
                @update:modelValue="onC3Select"
              />
            </div>

            <div class="field">
              <label for="pf-brand">品牌</label>
              <input id="pf-brand" v-model.trim="form.tmName" placeholder="如：华为、小米、网易严选" required />
            </div>

            <div class="field">
              <label for="pf-price">默认规格售价 (元)</label>
              <input
                id="pf-price"
                type="number"
                min="1"
                v-model.number="form.price"
                required
                @input="syncPriceToDefaultRow"
              />
            </div>

            <div class="field">
              <label for="pf-stock">库存数量</label>
              <input id="pf-stock" type="number" min="0" v-model.number="form.stock" required />
            </div>

            <div class="field">
              <label for="pf-colors">可选颜色 / 口味（逗号分隔）</label>
              <input id="pf-colors" v-model.trim="colorsInput" placeholder="如：曜石黑, 极地白" />
            </div>

            <div class="field">
              <label for="pf-status">上架状态</label>
              <AdminSelect
                id="pf-status"
                v-model="form.status"
                size="md"
                :options="statusSelectOptions"
                aria-label="上架状态"
              />
            </div>

            <div class="field full">
              <div class="sub-label-row">
                <label>规格与阶梯价格（点击「设为默认」指定列表展示规格）</label>
                <button type="button" class="mini-add" @click="addVersionRow">+ 添加规格</button>
              </div>
              <div class="version-rows">
                <div class="v-row" v-for="(row, idx) in versionRows" :key="idx">
                  <input v-model.trim="row.name" placeholder="规格名称，如 256GB" aria-label="规格名称" required />
                  <input
                    type="number"
                    min="1"
                    v-model.number="row.price"
                    placeholder="价格"
                    aria-label="规格价格"
                    required
                    @input="onVersionPriceInput(idx)"
                  />
                  <button
                    type="button"
                    class="v-def"
                    :class="{ active: defaultVersionIndex === idx }"
                    @click="selectDefaultVersion(idx)"
                  >
                    {{ defaultVersionIndex === idx ? '默认规格' : '设为默认' }}
                  </button>
                  <button
                    v-if="versionRows.length > 1"
                    type="button"
                    class="v-del"
                    aria-label="删除规格"
                    @click="removeVersionRow(idx)"
                  >×</button>
                </div>
              </div>
            </div>

            <div class="field full">
              <div class="sub-label-row">
                <label for="pf-img">商品图片</label>
                <div class="img-actions">
                  <button
                    type="button"
                    class="mini-add"
                    :disabled="uploading"
                    @click="triggerFileUpload"
                  >
                    {{ uploading ? '上传中...' : '上传图片' }}
                  </button>
                  <span class="action-sep">·</span>
                  <button type="button" class="mini-add muted-btn" @click="showGallery = !showGallery">
                    {{ showGallery ? '收起图库' : '从图库选择' }}
                  </button>
                </div>
              </div>

              <input
                ref="fileInputRef"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="hidden-file-input"
                @change="onFileSelected"
              />

              <div
                class="upload-dropzone"
                :class="{ dragging: isDragging }"
                @dragover.prevent="isDragging = true"
                @dragleave.prevent="isDragging = false"
                @drop.prevent="onFileDrop"
              >
                <div class="img-preview-box" v-if="form.defaultImg">
                  <img :src="form.defaultImg" alt="主图预览" class="img-preview" />
                </div>
                <div class="drop-right">
                  <input id="pf-img" v-model.trim="form.defaultImg" placeholder="图片地址（也可直接点击上方上传或选图）" required />
                  <span class="drop-hint">
                    {{ uploadTip || '支持拖拽图片到此处上传，支持 JPG / PNG / WebP，5MB 以内' }}
                  </span>
                </div>
              </div>

              <div class="gallery-grid" v-if="showGallery">
                <button
                  v-for="imgUrl in availableImages"
                  :key="imgUrl"
                  type="button"
                  class="gal-item"
                  :class="{ active: form.defaultImg === imgUrl }"
                  @click="form.defaultImg = imgUrl; showGallery = false"
                >
                  <img :src="imgUrl" :alt="imgUrl" loading="lazy" />
                </button>
              </div>
            </div>
          </div>

          <p class="form-err" v-if="errMsg">{{ errMsg }}</p>

          <div class="modal-foot">
            <button type="button" class="btn-cancel" @click="emit('close')">取消</button>
            <button type="submit" class="btn-submit" :disabled="saving">
              {{ saving ? '保存中...' : editProduct ? '保存修改' : '发布商品' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useHomeStore } from '@/stores/home';
import { useAdminStore } from '@/stores/admin';
import AdminSelect from './AdminSelect.vue';
import type { AdminProductPayload, AdminProductRecord } from '@/types/mall';

const props = defineProps<{
  visible: boolean;
  editProduct: AdminProductRecord | null;
  availableImages: string[];
}>();

const emit = defineEmits<{
  close: [];
  saved: [payload: AdminProductPayload, editId: number | null];
}>();

const homeStore = useHomeStore();
const adminStore = useAdminStore();
const showGallery = ref(false);
const saving = ref(false);
const uploading = ref(false);
const isDragging = ref(false);
const uploadTip = ref('');
const errMsg = ref('');
const fileInputRef = ref<HTMLInputElement | null>(null);

const form = reactive({
  title: '',
  skuDesc: '',
  category1Id: 1,
  category2Id: 101,
  category3Id: 1001,
  tmName: '',
  price: 199,
  stock: 100,
  defaultImg: '/api/static/products/phone_iphone.jpg',
  status: 'on' as 'on' | 'off',
});

const colorsInput = ref('默认款');
const defaultVersionIndex = ref(0);
const versionRows = ref<{ name: string; price: number }[]>([{ name: '标准版', price: 199 }]);

const statusSelectOptions = [
  { label: '立即上架', value: 'on' },
  { label: '暂不上架', value: 'off' },
];

const c1SelectOptions = computed(() =>
  homeStore.categoryList.map((c1) => ({ label: c1.categoryName, value: c1.categoryId }))
);

const c2Options = computed(() => {
  const c1 = homeStore.categoryList.find((x) => x.categoryId === form.category1Id);
  return c1?.categoryChild || [];
});

const c2SelectOptions = computed(() =>
  c2Options.value.map((c2) => ({ label: c2.categoryName, value: c2.categoryId }))
);

const c3Options = computed(() => {
  const c2 = c2Options.value.find((x) => x.categoryId === form.category2Id);
  return c2?.categoryChild || [];
});

const c3SelectOptions = computed(() =>
  c3Options.value.map((c3) => ({ label: c3.categoryName, value: c3.categoryId }))
);

function onC1Select(val: string | number): void {
  form.category1Id = Number(val);
  const firstC2 = c2Options.value[0];
  form.category2Id = firstC2?.categoryId || 0;
  const firstC3 = firstC2?.categoryChild?.[0];
  form.category3Id = firstC3?.categoryId || 0;
}

function onC2Select(val: string | number): void {
  form.category2Id = Number(val);
  const firstC3 = c3Options.value[0];
  form.category3Id = firstC3?.categoryId || 0;
}

function onC3Select(val: string | number): void {
  form.category3Id = Number(val);
}

function addVersionRow(): void {
  versionRows.value.push({ name: '', price: form.price || 199 });
}

function selectDefaultVersion(idx: number): void {
  defaultVersionIndex.value = idx;
  const row = versionRows.value[idx];
  if (row && row.price > 0) {
    form.price = row.price;
  }
}

function syncPriceToDefaultRow(): void {
  const row = versionRows.value[defaultVersionIndex.value];
  if (row && form.price > 0) {
    row.price = form.price;
  }
}

function onVersionPriceInput(idx: number): void {
  if (idx === defaultVersionIndex.value) {
    const row = versionRows.value[idx];
    if (row && row.price > 0) {
      form.price = row.price;
    }
  }
}

function removeVersionRow(idx: number): void {
  if (versionRows.value.length <= 1) return;
  versionRows.value.splice(idx, 1);
  if (defaultVersionIndex.value >= versionRows.value.length) {
    defaultVersionIndex.value = versionRows.value.length - 1;
  } else if (idx < defaultVersionIndex.value) {
    defaultVersionIndex.value -= 1;
  }
  const active = versionRows.value[defaultVersionIndex.value];
  if (active && active.price > 0) {
    form.price = active.price;
  }
}

function triggerFileUpload(): void {
  fileInputRef.value?.click();
}

async function processUploadFile(file: File): Promise<void> {
  errMsg.value = '';
  uploadTip.value = '';
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
    errMsg.value = '仅支持上传 JPG、PNG 或 WebP 格式图片';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    errMsg.value = '图片大小不能超过 5MB';
    return;
  }
  uploading.value = true;
  try {
    const res = await adminStore.uploadImage(file);
    form.defaultImg = res.url;
    uploadTip.value = `图片上传成功（${Math.max(1, Math.round(res.size / 1024))} KB）`;
  } catch (err) {
    errMsg.value = err instanceof Error ? err.message : '图片上传失败';
  } finally {
    uploading.value = false;
  }
}

function onFileSelected(event: Event): void {
  const input = event.target as HTMLInputElement;
  const file = input.files && input.files[0];
  if (file) {
    processUploadFile(file);
  }
  input.value = '';
}

function onFileDrop(event: DragEvent): void {
  isDragging.value = false;
  const file = event.dataTransfer?.files?.[0];
  if (file) {
    processUploadFile(file);
  }
}

watch(
  () => [props.visible, props.editProduct] as const,
  ([vis, prod]) => {
    if (!vis) return;
    errMsg.value = '';
    uploadTip.value = '';
    showGallery.value = false;
    if (prod) {
      form.title = prod.title;
      form.skuDesc = prod.skuDesc;
      form.category1Id = prod.category1Id;
      form.category2Id = prod.category2Id;
      form.category3Id = prod.category3Id;
      form.tmName = prod.tmName;
      form.price = prod.price;
      form.stock = prod.stock;
      form.defaultImg = prod.defaultImg;
      form.status = prod.status;
      colorsInput.value = (prod.colors || ['默认款']).join(', ');
      const vers = prod.versions && prod.versions.length ? prod.versions : ['标准版'];
      const vps =
        prod.versionPrices && prod.versionPrices.length === vers.length
          ? prod.versionPrices
          : vers.map(() => prod.price);
      versionRows.value = vers.map((name, i) => ({ name, price: vps[i] ?? prod.price }));
      defaultVersionIndex.value = Math.min(
        Math.max(0, Number(prod.defaultVersionIndex ?? 0)),
        vers.length - 1
      );
      form.price = versionRows.value[defaultVersionIndex.value]?.price ?? prod.price;
    } else {
      form.title = '';
      form.skuDesc = '';
      form.category1Id = 1;
      form.category2Id = 101;
      form.category3Id = 1001;
      form.tmName = '';
      form.price = 1999;
      form.stock = 100;
      form.defaultImg = props.availableImages[0] || '/api/static/products/phone_iphone.jpg';
      form.status = 'on';
      colorsInput.value = '曜石黑, 极地白';
      defaultVersionIndex.value = 0;
      versionRows.value = [
        { name: '标准版', price: 1999 },
        { name: '高配版', price: 2499 },
      ];
    }
  }
);

function handleSubmit(): void {
  errMsg.value = '';
  if (!form.title.trim() || !form.tmName.trim() || form.price <= 0) {
    errMsg.value = '请完整填写商品名称、品牌与有效售价';
    return;
  }
  const validIndices: number[] = [];
  const cleanVersions: { name: string; price: number }[] = [];
  versionRows.value.forEach((r, idx) => {
    if (r.name.trim() && r.price > 0) {
      validIndices.push(idx);
      cleanVersions.push(r);
    }
  });
  const firstVer = cleanVersions[0];
  if (!firstVer) {
    errMsg.value = '请至少填写一个有效版本与价格';
    return;
  }
  const mappedDefaultIdx = Math.max(0, validIndices.indexOf(defaultVersionIndex.value));
  const defaultVer = cleanVersions[mappedDefaultIdx] || firstVer;
  const colors = colorsInput.value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const payload: AdminProductPayload = {
    title: form.title.trim(),
    skuDesc: form.skuDesc.trim(),
    price: Math.round(Number(defaultVer.price)),
    stock: Math.max(0, Number(form.stock) || 0),
    defaultImg: form.defaultImg.trim(),
    tmName: form.tmName.trim(),
    category1Id: form.category1Id,
    category2Id: form.category2Id,
    category3Id: form.category3Id,
    colors: colors.length ? colors : ['默认款'],
    versions: cleanVersions.map((v) => v.name.trim()),
    versionPrices: cleanVersions.map((v) => Math.round(Number(v.price))),
    defaultVersionIndex: mappedDefaultIdx,
    status: form.status,
  };

  emit('saved', payload, props.editProduct ? props.editProduct.id : null);
}
</script>

<style lang="less" scoped>
.modal-box {
  max-width: 660px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;

  .product-form {
    padding: 18px 20px 20px;
    overflow-y: auto;

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 13px;

      .field {
        display: flex;
        flex-direction: column;
        gap: 5px;

        &.full {
          grid-column: span 2;
        }

        label {
          font-size: 12px;
          font-weight: 500;
          color: #4b5563;
        }

        input {
          height: 34px;
          line-height: 32px;
          padding: 0 11px;
          border-radius: 7px;
          border: 1px solid #dcdfe6;
          background-color: #ffffff;
          font-family: inherit;
          font-size: 13px;
          color: #111827;
          outline: none;
          color-scheme: light;
          transition: border-color 0.14s ease, box-shadow 0.14s ease;

          &::placeholder {
            color: #9ca3af;
          }

          &:focus {
            border-color: #1677ff;
            box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.14);
          }
        }
      }

      .sub-label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;

        .img-actions {
          display: inline-flex;
          align-items: center;
          gap: 6px;

          .action-sep {
            color: #d1d5db;
          }
        }

        .mini-add {
          border: none;
          background: transparent;
          color: #1677ff;
          font-family: inherit;
          font-size: 12px;
          font-weight: 500;

          &:hover:not(:disabled) {
            color: #0958d9;
          }

          &.muted-btn {
            color: #6b7280;

            &:hover {
              color: #111827;
            }
          }
        }
      }

      .hidden-file-input {
        display: none;
      }

      .version-rows {
        display: flex;
        flex-direction: column;
        gap: 7px;

        .v-row {
          display: grid;
          grid-template-columns: 1fr 116px 76px 30px;
          gap: 8px;

          .v-def {
            height: 34px;
            padding: 0 8px;
            border-radius: 7px;
            border: 1px solid #dcdfe6;
            background: #ffffff;
            color: #6b7280;
            font-size: 11px;
            font-weight: 500;
            white-space: nowrap;

            &:hover:not(.active) {
              border-color: #93c5fd;
              color: #1677ff;
            }

            &.active {
              border-color: #93c5fd;
              background: #eff6ff;
              color: #1677ff;
              font-weight: 600;
            }
          }

          .v-del {
            border: 1px solid #e2e5ee;
            background: #f8f9fb;
            border-radius: 7px;
            color: #6b7280;

            &:hover {
              border-color: #fecaca;
              background: #fef2f2;
              color: #dc2626;
            }
          }
        }
      }

      .upload-dropzone {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px dashed #cbd2df;
        background: #f8f9fb;
        transition: border-color 0.16s ease, background 0.16s ease;

        &.dragging {
          border-color: #1677ff;
          background: #eff6ff;
        }

        .img-preview-box {
          width: 48px;
          height: 48px;
          border-radius: 7px;
          background: #ffffff;
          border: 1px solid #e5e7ef;
          padding: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;

          .img-preview {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }
        }

        .drop-right {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 5px;

          input {
            width: 100%;
          }

          .drop-hint {
            font-size: 11px;
            color: #6b7280;
          }
        }
      }

      .gallery-grid {
        margin-top: 8px;
        max-height: 176px;
        overflow-y: auto;
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        gap: 8px;
        padding: 10px;
        border-radius: 8px;
        background: #f8f9fb;
        border: 1px solid #e5e7ef;

        .gal-item {
          aspect-ratio: 1 / 1;
          border-radius: 7px;
          border: 1.5px solid #e5e7ef;
          background: #ffffff;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;

          &.active,
          &:hover {
            border-color: #1677ff;
            box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.2);
          }

          img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
        }
      }
    }
  }
}

@media (max-width: 560px) {
  .modal-box .product-form .form-grid {
    grid-template-columns: 1fr;

    .field.full {
      grid-column: span 1;
    }

    .gallery-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
}
</style>
