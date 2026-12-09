<template>
  <Teleport to="body">
    <div v-if="visible && order" class="modal-mask" role="dialog" aria-modal="true" @click.self="emit('close')">
      <div class="modal-box">
        <div class="modal-head">
          <div class="head-title">
            <span class="head-dot" aria-hidden="true"></span>
            <h3>订单发货 · {{ order.orderNo }}</h3>
          </div>
          <button type="button" class="close-btn" aria-label="关闭弹窗" @click="emit('close')">×</button>
        </div>

        <form class="ship-form" @submit.prevent="handleSubmit">
          <div class="order-brief">
            <div class="brief-line">
              <span>收货人：</span>
              <strong>{{ order.address.receiver }}（{{ order.address.phone }}）</strong>
            </div>
            <div class="brief-line">
              <span>地址：</span>
              <span>{{ order.address.region }} {{ order.address.detail }}</span>
            </div>
          </div>

          <div class="field">
            <label for="ship-carrier">快递公司</label>
            <AdminSelect
              id="ship-carrier"
              v-model="form.carrier"
              size="md"
              :options="carrierOptions"
              aria-label="选择快递公司"
              @change="onCarrierChange"
            />
          </div>

          <div class="field">
            <div class="label-row">
              <label for="ship-tracking">快递单号</label>
              <button type="button" class="gen-btn" @click="generateTrackingNo">自动填单号</button>
            </div>
            <input
              id="ship-tracking"
              v-model.trim="form.trackingNo"
              type="text"
              placeholder="请输入快递单号，如 SF1689..."
              required
            />
          </div>

          <div class="field">
            <label for="ship-remark">发货备注（选填）</label>
            <input
              id="ship-remark"
              v-model.trim="form.shipRemark"
              type="text"
              placeholder="如：已打包发出，请注意查收"
            />
          </div>

          <p class="form-err" v-if="errMsg || serverError">{{ errMsg || serverError }}</p>

          <div class="modal-foot">
            <button type="button" class="btn-cancel" @click="emit('close')">取消</button>
            <button type="submit" class="btn-submit" :disabled="submitting">
              {{ submitting ? '发货中...' : '确认发货' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import AdminSelect from './AdminSelect.vue';
import type { AdminOrderRecord } from '@/types/mall';

const props = defineProps<{
  visible: boolean;
  order: AdminOrderRecord | null;
  submitting?: boolean;
  serverError?: string;
}>();

const emit = defineEmits<{
  close: [];
  confirm: [payload: { carrier: string; trackingNo: string; shipRemark: string }];
}>();

const carrierOptions = [
  { label: '顺丰速运', value: '顺丰速运' },
  { label: '京东物流', value: '京东物流' },
  { label: '中通快递', value: '中通快递' },
  { label: '圆通速递', value: '圆通速递' },
  { label: '韵达快递', value: '韵达快递' },
  { label: '极兔速递', value: '极兔速递' },
];

const carrierPrefixMap: Record<string, string> = {
  顺丰速运: 'SF',
  京东物流: 'JD',
  中通快递: 'ZTO',
  圆通速递: 'YT',
  韵达快递: 'YD',
  极兔速递: 'JT',
};

const form = reactive({
  carrier: '顺丰速运',
  trackingNo: '',
  shipRemark: '已打包发出，请注意查收',
});

const errMsg = ref('');

function generateTrackingNo(): void {
  const prefix = carrierPrefixMap[form.carrier] || 'SF';
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(100000 + Math.random() * 900000));
  form.trackingNo = `${prefix}${yy}${mm}${dd}${rand}`;
}

function onCarrierChange(): void {
  generateTrackingNo();
}

watch(
  () => [props.visible, props.order] as const,
  ([vis]) => {
    if (!vis) return;
    errMsg.value = '';
    form.carrier = '顺丰速运';
    form.shipRemark = '已打包发出，请注意查收';
    generateTrackingNo();
  }
);

function handleSubmit(): void {
  errMsg.value = '';
  const cleanCarrier = form.carrier.trim();
  const cleanTrackingNo = form.trackingNo.trim().toUpperCase();
  if (!cleanCarrier || !cleanTrackingNo) {
    errMsg.value = '请填写快递公司和快递单号';
    return;
  }
  if (!/^[A-Z0-9-]{6,32}$/.test(cleanTrackingNo)) {
    errMsg.value = '请输入有效的快递单号（6–32 位字母或数字）';
    return;
  }
  emit('confirm', {
    carrier: cleanCarrier,
    trackingNo: cleanTrackingNo,
    shipRemark: form.shipRemark.trim(),
  });
}
</script>

<style lang="less" scoped>
.modal-box {
  max-width: 460px;

  .ship-form {
    padding: 18px 20px 20px;
    display: flex;
    flex-direction: column;
    gap: 13px;

    .order-brief {
      padding: 10px 12px;
      border-radius: 8px;
      background: #f8f9fb;
      border: 1px solid #e5e7ef;
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12px;
      color: #6b7280;

      strong {
        color: #111827;
        font-weight: 600;
      }
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 5px;

      .label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;

        .gen-btn {
          border: none;
          background: transparent;
          color: #1677ff;
          font-family: inherit;
          font-size: 12px;
          font-weight: 500;

          &:hover {
            color: #0958d9;
          }
        }
      }

      label {
        font-size: 12px;
        font-weight: 500;
        color: #4b5563;
      }

      input {
        height: 34px;
        padding: 0 11px;
        border-radius: 7px;
        border: 1px solid #dcdfe6;
        background: #ffffff;
        font-family: inherit;
        font-size: 13px;
        font-variant-numeric: tabular-nums;
        color: #111827;
        outline: none;

        &:focus {
          border-color: #1677ff;
          box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.14);
        }
      }
    }

    .modal-foot {
      margin-top: 6px;
    }
  }
}
</style>
