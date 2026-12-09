<template>
  <div class="account-page py-container">
    <div class="page-head">
      <div class="head-left">
        <span class="bar"></span>
        <h2>账号与收货地址</h2>
      </div>
      <div class="section-tabs" role="tablist">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.key"
          :class="['tab-pill', { active: activeTab === tab.key }]"
          @click="switchTab(tab.key)"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- 1. 基本资料 -->
    <section class="panel-card" v-if="activeTab === 'profile'">
      <div class="card-head">
        <h3>基本资料</h3>
        <span class="sub-hint">修改后的昵称将同步展示在顶部导航及您的商品评价中</span>
      </div>

      <form class="account-form" @submit.prevent="handleSaveProfile">
        <div class="info-row">
          <span class="info-label">用户编号</span>
          <span class="info-val mono">编号 {{ userStore.userInfo?.id || '—' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">登录账号</span>
          <span class="info-val mono">{{ userStore.userInfo?.loginName || '—' }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">账号类型</span>
          <span class="role-badge">{{ userStore.isAdmin ? '商家管理员' : '商城会员' }}</span>
        </div>

        <div class="form-field">
          <label for="acc-nick">用户昵称</label>
          <input
            id="acc-nick"
            v-model.trim="profileNick"
            type="text"
            maxlength="20"
            placeholder="请输入 2–20 位昵称"
            @input="profileMsg = ''"
          />
          <span class="field-tip">支持中文、字母或数字，长度 2–20 个字符</span>
        </div>

        <p v-if="profileMsg" class="feedback-msg" :class="profileMsgType">{{ profileMsg }}</p>

        <div class="form-actions">
          <button type="submit" class="btn-save" :disabled="savingProfile">
            {{ savingProfile ? '保存中...' : '保存资料' }}
          </button>
        </div>
      </form>
    </section>

    <!-- 2. 修改密码 -->
    <section class="panel-card" v-else-if="activeTab === 'password'">
      <div class="card-head">
        <h3>修改登录密码</h3>
        <span class="sub-hint">密码采用加盐哈希安全存储，修改成功后其他设备的旧会话将自动下线</span>
      </div>

      <form class="account-form" @submit.prevent="handleSavePassword">
        <div class="form-field">
          <label for="pwd-old">当前原密码</label>
          <div class="pwd-box">
            <input
              id="pwd-old"
              v-model="pwdForm.oldPassword"
              :type="showPwd ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="请输入当前正在使用的登录密码"
              @input="pwdMsg = ''"
            />
          </div>
        </div>

        <div class="form-field">
          <label for="pwd-new">新登录密码</label>
          <div class="pwd-box">
            <input
              id="pwd-new"
              v-model="pwdForm.newPassword"
              :type="showPwd ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="请设置不少于 6 位的新密码"
              @input="pwdMsg = ''"
            />
            <button type="button" class="toggle-pwd" @click="showPwd = !showPwd">
              {{ showPwd ? '隐藏' : '显示' }}
            </button>
          </div>
        </div>

        <div class="form-field">
          <label for="pwd-confirm">确认新密码</label>
          <div class="pwd-box">
            <input
              id="pwd-confirm"
              v-model="pwdForm.confirmPassword"
              :type="showPwd ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="请再次输入新登录密码"
              @input="pwdMsg = ''"
            />
          </div>
        </div>

        <p v-if="pwdMsg" class="feedback-msg" :class="pwdMsgType">{{ pwdMsg }}</p>

        <div class="form-actions">
          <button type="submit" class="btn-save" :disabled="savingPwd">
            {{ savingPwd ? '提交中...' : '确认修改密码' }}
          </button>
        </div>
      </form>
    </section>

    <!-- 3. 收货地址管理 -->
    <section class="panel-card" v-else>
      <div class="card-head">
        <div>
          <h3>收货地址管理</h3>
          <span class="sub-hint">已保存 {{ orderStore.addresses.length }} 条常用收货地址，下单结算时可直接选用</span>
        </div>
        <button type="button" class="btn-add-addr" @click="openCreateAddr">
          + 新增收货地址
        </button>
      </div>

      <!-- 新增 / 编辑地址表单 -->
      <form class="addr-editor" v-if="showAddrForm" @submit.prevent="handleSubmitAddress">
        <div class="editor-head">
          <h4>{{ editingAddrId ? '编辑收货地址' : '新增收货地址' }}</h4>
          <button type="button" class="btn-close-editor" @click="cancelAddrForm">收起</button>
        </div>

        <div class="editor-grid">
          <div class="e-field">
            <label for="addr-rec">收货人姓名</label>
            <input
              id="addr-rec"
              v-model.trim="addrForm.receiver"
              maxlength="30"
              placeholder="请填写收货人真实姓名"
            />
          </div>

          <div class="e-field">
            <label for="addr-phone">手机号码</label>
            <input
              id="addr-phone"
              :value="addrForm.phone"
              type="tel"
              inputmode="numeric"
              maxlength="11"
              placeholder="11 位大陆手机号"
              @input="onPhoneInput"
            />
          </div>

          <div class="e-field">
            <label>所在省份 / 直辖市</label>
            <AppSelect
              v-model="addrForm.province"
              :options="provinceOptions"
              searchable
              placeholder="请选择省份"
              @change="addrForm.city = ''"
            />
          </div>

          <div class="e-field">
            <label>所在城市 / 城区</label>
            <AppSelect
              v-model="addrForm.city"
              :options="cityOptions"
              :disabled="!addrForm.province"
              searchable
              placeholder="请先选择城市"
            />
          </div>

          <div class="e-field full">
            <label for="addr-detail">详细街道与门牌号</label>
            <input
              id="addr-detail"
              v-model.trim="addrForm.detail"
              maxlength="120"
              placeholder="街道、小区、楼栋单元及门牌号（至少 4 个字）"
            />
          </div>

          <div class="e-field">
            <label>地址标签</label>
            <div class="tag-pills">
              <button
                v-for="tg in presetTags"
                :key="tg"
                type="button"
                :class="['tag-pill', { active: addrForm.tag === tg }]"
                @click="addrForm.tag = tg"
              >{{ tg }}</button>
            </div>
          </div>

          <div class="e-field check-field">
            <label class="default-check">
              <input type="checkbox" v-model="addrForm.isDefault" />
              <span>设为默认收货地址</span>
            </label>
          </div>
        </div>

        <p v-if="addrErr" class="feedback-msg err">{{ addrErr }}</p>

        <div class="editor-foot">
          <button type="button" class="btn-cancel" @click="cancelAddrForm">取消</button>
          <button type="submit" class="btn-save" :disabled="savingAddr">
            {{ savingAddr ? '保存中...' : editingAddrId ? '保存修改' : '保存地址' }}
          </button>
        </div>
      </form>

      <div class="addr-list" v-if="orderStore.addresses.length > 0">
        <div
          v-for="addr in orderStore.addresses"
          :key="addr.id"
          class="addr-item"
          :class="{ default: addr.isDefault }"
        >
          <div class="addr-main">
            <div class="top-line">
              <strong>{{ addr.receiver }}</strong>
              <span class="phone">{{ addr.phone }}</span>
              <span class="badge-default" v-if="addr.isDefault">默认地址</span>
              <span class="badge-tag" v-if="addr.tag">{{ addr.tag }}</span>
            </div>
            <p class="detail-line">{{ addr.region }} {{ addr.detail }}</p>
          </div>
          <div class="addr-actions">
            <button
              v-if="!addr.isDefault"
              type="button"
              class="link-btn"
              @click="orderStore.setDefaultAddress(addr.id)"
            >设为默认</button>
            <button type="button" class="link-btn" @click="openEditAddr(addr)">编辑</button>
            <button type="button" class="link-btn danger" @click="pendingDeleteAddr = addr">删除</button>
          </div>
        </div>
      </div>

      <div class="empty-addr" v-else-if="!showAddrForm">
        <p>您还没有添加收货地址，点击右上角「新增收货地址」即可提前备好收件信息。</p>
      </div>
    </section>

    <ConfirmModal
      :visible="Boolean(pendingDeleteAddr)"
      title="删除收货地址"
      :message="
        pendingDeleteAddr
          ? `确定删除收货人「${pendingDeleteAddr.receiver}」的收货地址吗？`
          : ''
      "
      confirm-text="确认删除"
      cancel-text="取消"
      tone="danger"
      @cancel="pendingDeleteAddr = null"
      @confirm="confirmDeleteAddr"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { reqRegions } from '@/api';
import { useUserStore } from '@/stores/user';
import { useOrderStore } from '@/stores/order';
import AppSelect from '@/components/AppSelect/index.vue';
import type { AddressItem, RegionProvince } from '@/types/mall';

type TabKey = 'profile' | 'password' | 'address';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const orderStore = useOrderStore();

const tabs: { key: TabKey; label: string }[] = [
  { key: 'profile', label: '基本资料' },
  { key: 'password', label: '修改密码' },
  { key: 'address', label: '收货地址' },
];

const activeTab = ref<TabKey>('profile');

// 1. 基本资料
const profileNick = ref('');
const savingProfile = ref(false);
const profileMsg = ref('');
const profileMsgType = ref<'ok' | 'err'>('ok');

// 2. 修改密码
const pwdForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
});
const showPwd = ref(false);
const savingPwd = ref(false);
const pwdMsg = ref('');
const pwdMsgType = ref<'ok' | 'err'>('ok');

// 3. 收货地址管理
const regionList = ref<RegionProvince[]>([]);
const showAddrForm = ref(false);
const editingAddrId = ref<number | null>(null);
const savingAddr = ref(false);
const addrErr = ref('');
const pendingDeleteAddr = ref<AddressItem | null>(null);
const presetTags = ['家', '公司', '学校', '父母'];

const addrForm = reactive({
  receiver: '',
  phone: '',
  province: '',
  city: '',
  detail: '',
  tag: '家',
  isDefault: false,
});

const provinceOptions = computed(() =>
  regionList.value.map((r) => ({ label: r.province, value: r.province }))
);

const availableCities = computed(() => {
  const found = regionList.value.find((r) => r.province === addrForm.province);
  return found ? found.cities : [];
});

const cityOptions = computed(() =>
  availableCities.value.map((c) => ({ label: c, value: c }))
);

function syncTabFromQuery(): void {
  const q = route.query.tab;
  if (q === 'password' || q === 'address' || q === 'profile') {
    activeTab.value = q;
  }
}

function switchTab(key: TabKey): void {
  activeTab.value = key;
  router.replace({ name: 'account', query: key === 'profile' ? {} : { tab: key } });
}

watch(
  () => userStore.userInfo,
  (info) => {
    if (info) {
      profileNick.value = info.nickName || info.name || '';
    }
  },
  { immediate: true }
);

watch(() => route.query.tab, syncTabFromQuery, { immediate: true });

async function handleSaveProfile(): Promise<void> {
  const clean = profileNick.value.trim();
  if (clean.length < 2 || clean.length > 20) {
    profileMsgType.value = 'err';
    profileMsg.value = '昵称长度需在 2–20 个字符之间';
    return;
  }
  savingProfile.value = true;
  profileMsg.value = '';
  try {
    await userStore.updateProfile(clean);
    profileMsgType.value = 'ok';
    profileMsg.value = '个人昵称已保存更新';
  } catch (err) {
    profileMsgType.value = 'err';
    profileMsg.value = err instanceof Error ? err.message : '保存失败';
  } finally {
    savingProfile.value = false;
  }
}

async function handleSavePassword(): Promise<void> {
  if (!pwdForm.oldPassword) {
    pwdMsgType.value = 'err';
    pwdMsg.value = '请输入当前原密码';
    return;
  }
  if (pwdForm.newPassword.length < 6) {
    pwdMsgType.value = 'err';
    pwdMsg.value = '新登录密码长度不能少于 6 位';
    return;
  }
  if (pwdForm.newPassword !== pwdForm.confirmPassword) {
    pwdMsgType.value = 'err';
    pwdMsg.value = '两次输入的新密码不一致，请核对';
    return;
  }
  if (pwdForm.oldPassword === pwdForm.newPassword) {
    pwdMsgType.value = 'err';
    pwdMsg.value = '新密码不能与原密码相同';
    return;
  }

  savingPwd.value = true;
  pwdMsg.value = '';
  try {
    await userStore.updatePassword(pwdForm.oldPassword, pwdForm.newPassword);
    pwdForm.oldPassword = '';
    pwdForm.newPassword = '';
    pwdForm.confirmPassword = '';
    pwdMsgType.value = 'ok';
    pwdMsg.value = '登录密码修改成功，下次登录请使用新密码';
  } catch (err) {
    pwdMsgType.value = 'err';
    pwdMsg.value = err instanceof Error ? err.message : '修改密码失败';
  } finally {
    savingPwd.value = false;
  }
}

function onPhoneInput(event: Event): void {
  const input = event.target as HTMLInputElement;
  const digits = input.value.replace(/\D/g, '').slice(0, 11);
  addrForm.phone = digits;
  if (input.value !== digits) input.value = digits;
  addrErr.value = '';
}

function openCreateAddr(): void {
  editingAddrId.value = null;
  addrForm.receiver = '';
  addrForm.phone = '';
  addrForm.province = '';
  addrForm.city = '';
  addrForm.detail = '';
  addrForm.tag = '家';
  addrForm.isDefault = orderStore.addresses.length === 0;
  addrErr.value = '';
  showAddrForm.value = true;
}

function openEditAddr(addr: AddressItem): void {
  editingAddrId.value = addr.id;
  const parts = (addr.region || '').trim().split(/\s+/);
  addrForm.receiver = addr.receiver;
  addrForm.phone = addr.phone;
  addrForm.province = addr.province || parts[0] || '';
  addrForm.city = addr.city || parts[1] || '';
  addrForm.detail = addr.detail;
  addrForm.tag = addr.tag || '家';
  addrForm.isDefault = addr.isDefault;
  addrErr.value = '';
  showAddrForm.value = true;
}

function cancelAddrForm(): void {
  showAddrForm.value = false;
  editingAddrId.value = null;
  addrErr.value = '';
}

async function handleSubmitAddress(): Promise<void> {
  addrErr.value = '';
  if (!addrForm.receiver.trim()) {
    addrErr.value = '请填写收货人姓名';
    return;
  }
  if (!/^1[3-9]\d{9}$/.test(addrForm.phone.trim())) {
    addrErr.value = '请输入正确的 11 位手机号码';
    return;
  }
  if (!addrForm.province || !addrForm.city || !availableCities.value.includes(addrForm.city)) {
    addrErr.value = '请选择有效的省份与城市';
    return;
  }
  if (addrForm.detail.trim().length < 4) {
    addrErr.value = '详细地址至少填写 4 个字';
    return;
  }

  savingAddr.value = true;
  try {
    const payload = {
      receiver: addrForm.receiver.trim(),
      phone: addrForm.phone.trim(),
      province: addrForm.province,
      city: addrForm.city,
      region: `${addrForm.province} ${addrForm.city}`,
      detail: addrForm.detail.trim(),
      tag: addrForm.tag || '家',
      isDefault: addrForm.isDefault,
    };
    if (editingAddrId.value !== null) {
      await orderStore.updateAddress(editingAddrId.value, payload);
    } else {
      await orderStore.addAddress(payload);
    }
    cancelAddrForm();
  } catch (err) {
    addrErr.value = err instanceof Error ? err.message : '保存收货地址失败';
  } finally {
    savingAddr.value = false;
  }
}

async function confirmDeleteAddr(): Promise<void> {
  const target = pendingDeleteAddr.value;
  pendingDeleteAddr.value = null;
  if (!target) return;
  await orderStore.deleteAddress(target.id).catch(() => {});
  if (editingAddrId.value === target.id) {
    cancelAddrForm();
  }
}

onMounted(async () => {
  if (!userStore.userInfo) {
    await userStore.fetchUserInfo().catch(() => {});
  }
  orderStore.fetchAddresses().catch(() => {});
  reqRegions()
    .then((res) => {
      if (res.code === 200 && Array.isArray(res.data)) {
        regionList.value = res.data;
      }
    })
    .catch(() => {});
});
</script>

<style lang="less" scoped>
.account-page {
  margin-top: 20px;
  margin-bottom: 40px;

  .page-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;

    .head-left {
      display: flex;
      align-items: center;
      gap: 10px;

      .bar {
        width: 4px;
        height: 20px;
        border-radius: 2px;
        background: #ff0f23;
      }

      h2 {
        font-size: 20px;
        font-weight: 700;
        color: #1a1a1a;
      }
    }

    .section-tabs {
      display: flex;
      gap: 6px;
      background: #ffffff;
      padding: 4px;
      border-radius: 20px;
      border: 1px solid #eceef3;

      .tab-pill {
        border: none;
        background: transparent;
        padding: 5px 16px;
        border-radius: 16px;
        font-size: 13px;
        color: #505259;

        &.active {
          background: #ff0f23;
          color: #ffffff;
          font-weight: 600;
        }
      }
    }
  }

  .panel-card {
    background: #ffffff;
    border-radius: 16px;
    padding: 26px 28px;
    border: 1px solid #eceef3;
    box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);

    .card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding-bottom: 18px;
      border-bottom: 1px solid #f0f1f5;

      h3 {
        font-size: 17px;
        font-weight: 700;
        color: #1a1a1a;
      }

      .sub-hint {
        display: block;
        margin-top: 4px;
        font-size: 12px;
        color: #8c9099;
      }

      .btn-add-addr {
        height: 34px;
        padding: 0 16px;
        border-radius: 17px;
        border: 1px solid #ff0f23;
        background: #fff5f6;
        color: #ff0f23;
        font-size: 13px;
        font-weight: 600;

        &:hover {
          background: #ff0f23;
          color: #ffffff;
        }
      }
    }
  }

  .account-form {
    max-width: 480px;
    padding-top: 20px;
    display: flex;
    flex-direction: column;
    gap: 16px;

    .info-row {
      display: flex;
      align-items: center;
      gap: 16px;
      font-size: 13px;

      .info-label {
        width: 84px;
        color: #6b7280;
        flex-shrink: 0;
      }

      .info-val {
        color: #1a1a1a;
        font-weight: 600;
      }

      .mono {
        font-variant-numeric: tabular-nums;
      }

      .role-badge {
        padding: 2px 10px;
        border-radius: 10px;
        background: #f5f6fa;
        color: #505259;
        font-size: 12px;
        font-weight: 600;
      }
    }

    .form-field {
      display: flex;
      flex-direction: column;
      gap: 6px;

      label {
        font-size: 13px;
        font-weight: 600;
        color: #374151;
      }

      input {
        width: 100%;
        height: 40px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid #dfe2ea;
        font-size: 14px;
        color: #1a1a1a;
        outline: none;

        &:focus {
          border-color: #ff0f23;
          box-shadow: 0 0 0 3px rgba(255, 15, 35, 0.08);
        }
      }

      .pwd-box {
        position: relative;
        display: flex;
        align-items: center;

        input {
          padding-right: 58px;
        }

        .toggle-pwd {
          position: absolute;
          right: 8px;
          height: 26px;
          padding: 0 8px;
          border: none;
          border-radius: 5px;
          background: #f3f4f6;
          color: #505259;
          font-size: 12px;
        }
      }

      .field-tip {
        font-size: 12px;
        color: #9ca3af;
      }
    }

    .form-actions {
      padding-top: 4px;
    }
  }

  .feedback-msg {
    padding: 9px 12px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;

    &.ok {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #047857;
    }

    &.err {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #dc2626;
    }
  }

  .btn-save {
    height: 38px;
    padding: 0 24px;
    border: none;
    border-radius: 19px;
    background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
    color: #ffffff;
    font-size: 14px;
    font-weight: 600;

    &:disabled {
      opacity: 0.6;
    }
  }

  .btn-cancel {
    height: 38px;
    padding: 0 20px;
    border-radius: 19px;
    border: 1px solid #dfe2ea;
    background: #ffffff;
    color: #505259;
    font-size: 13px;
    font-weight: 600;
  }

  .addr-editor {
    margin-top: 18px;
    padding: 18px 20px;
    border-radius: 12px;
    background: #f8f9fc;
    border: 1px solid #e5e7ef;

    .editor-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 14px;

      h4 {
        font-size: 15px;
        font-weight: 700;
        color: #1a1a1a;
      }

      .btn-close-editor {
        border: none;
        background: transparent;
        color: #6b7280;
        font-size: 12px;
      }
    }

    .editor-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;

      .e-field {
        display: flex;
        flex-direction: column;
        gap: 6px;

        &.full {
          grid-column: 1 / -1;
        }

        &.check-field {
          justify-content: flex-end;
        }

        label {
          font-size: 12px;
          font-weight: 600;
          color: #374151;
        }

        input[type='text'],
        input[type='tel'],
        input:not([type]) {
          height: 38px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid #dfe2ea;
          background: #ffffff;
          font-size: 13px;
          outline: none;

          &:focus {
            border-color: #ff0f23;
          }
        }

        .tag-pills {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;

          .tag-pill {
            height: 32px;
            padding: 0 12px;
            border-radius: 16px;
            border: 1px solid #dfe2ea;
            background: #ffffff;
            color: #505259;
            font-size: 12px;

            &.active {
              border-color: #ff0f23;
              background: #fff2f3;
              color: #ff0f23;
              font-weight: 600;
            }
          }
        }

        .default-check {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          height: 32px;
          cursor: pointer;
          font-weight: 500;
        }
      }
    }

    .feedback-msg {
      margin-top: 12px;
    }

    .editor-foot {
      margin-top: 16px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
  }

  .addr-list {
    margin-top: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;

    .addr-item {
      padding: 16px 18px;
      border-radius: 12px;
      border: 1px solid #eceef3;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      transition: border-color 0.16s ease;

      &.default {
        border-color: #fecdd3;
        background: #fffafb;
      }

      .addr-main {
        min-width: 0;

        .top-line {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;

          strong {
            font-size: 15px;
            color: #1a1a1a;
          }

          .phone {
            font-size: 13px;
            color: #505259;
            font-variant-numeric: tabular-nums;
          }

          .badge-default {
            padding: 1px 8px;
            border-radius: 10px;
            background: #ff0f23;
            color: #ffffff;
            font-size: 11px;
            font-weight: 600;
          }

          .badge-tag {
            padding: 1px 8px;
            border-radius: 10px;
            background: #f3f4f6;
            color: #6b7280;
            font-size: 11px;
          }
        }

        .detail-line {
          margin-top: 6px;
          font-size: 13px;
          color: #505259;
        }
      }

      .addr-actions {
        display: flex;
        align-items: center;
        gap: 12px;

        .link-btn {
          border: none;
          background: transparent;
          color: #2563eb;
          font-size: 13px;
          font-weight: 500;

          &:hover {
            text-decoration: underline;
          }

          &.danger {
            color: #dc2626;
          }
        }
      }
    }
  }

  .empty-addr {
    padding: 48px 16px;
    text-align: center;
    color: #6b7280;
    font-size: 13px;
  }
}

@media (max-width: 640px) {
  .account-page {
    .panel-card {
      padding: 18px 16px;
    }

    .addr-editor .editor-grid {
      grid-template-columns: 1fr;
    }
  }
}
</style>
