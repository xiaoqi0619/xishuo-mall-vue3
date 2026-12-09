<template>
  <div class="register-page py-container">
    <div class="register-card">
      <div class="card-head">
        <div class="title-row">
          <h2>注册新账号</h2>
          <router-link :to="loginRoute" class="go-login">已有账号？去登录 ›</router-link>
        </div>
        <p class="card-sub">完成注册即可畅享商品搜索、国补专场与订单追踪</p>
      </div>

      <form class="reg-form" @submit.prevent="handleRegister">
        <div class="field">
          <label for="reg-phone">账号</label>
          <input
            id="reg-phone"
            type="text"
            placeholder="请输入 2–30 位手机号或用户名"
            autocomplete="username"
            v-model.trim="phone"
          />
        </div>

        <div class="field">
          <label for="reg-code">验证码</label>
          <div class="code-row">
            <input
              id="reg-code"
              type="text"
              maxlength="6"
              placeholder="请输入 6 位验证码"
              v-model.trim="code"
            />
            <button
              type="button"
              class="code-btn"
              :disabled="sendingCode || countdown > 0"
              @click="handleGetCode"
            >
              {{
                sendingCode
                  ? '发送中...'
                  : countdown > 0
                    ? `${countdown}s 后重发`
                    : '获取验证码'
              }}
            </button>
          </div>
          <p class="code-tip" v-if="codeHint">{{ codeHint }}</p>
        </div>

        <div class="field">
          <label for="reg-pwd">登录密码</label>
          <div class="pwd-wrap">
            <input
              id="reg-pwd"
              :type="showPassword ? 'text' : 'password'"
              placeholder="请设置密码（至少 6 位）"
              autocomplete="new-password"
              v-model="password"
            />
            <button
              type="button"
              class="pwd-toggle"
              :aria-label="showPassword ? '隐藏密码' : '显示密码'"
              @click="showPassword = !showPassword"
            >
              {{ showPassword ? '隐藏' : '显示' }}
            </button>
          </div>
        </div>

        <div class="field">
          <label for="reg-pwd2">确认密码</label>
          <input
            id="reg-pwd2"
            :type="showPassword ? 'text' : 'password'"
            placeholder="请再次输入密码"
            autocomplete="new-password"
            v-model="passwordConfirm"
          />
        </div>

        <label class="agree-row">
          <input type="checkbox" v-model="agree" />
          <span>我已阅读并同意《戏说商城用户服务协议》</span>
        </label>

        <p class="error-tip" role="alert" v-if="errorMsg">{{ errorMsg }}</p>

        <button type="submit" class="submit-btn" :disabled="submitting">
          {{ submitting ? '注册中...' : '完成注册' }}
        </button>
      </form>
    </div>

    <div class="auth-trust-bar">
      <span>账号加密保护</span>
      <span class="dot">·</span>
      <span>正品品质保障</span>
      <span class="dot">·</span>
      <span>7 天无理由退换</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router';
import { useUserStore } from '@/stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const phone = ref('');
const code = ref('');
const codeSentPhone = ref('');
const password = ref('');
const passwordConfirm = ref('');
const showPassword = ref(false);
const agree = ref(true);
const errorMsg = ref('');
const codeHint = ref('');
const submitting = ref(false);
const sendingCode = ref(false);
const countdown = ref(0);
let timerId: ReturnType<typeof setInterval> | null = null;

function clearCountdown(): void {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  countdown.value = 0;
}

watch(phone, (nextPhone) => {
  if (codeSentPhone.value && nextPhone.trim().toLowerCase() !== codeSentPhone.value) {
    code.value = '';
    codeHint.value = '';
    codeSentPhone.value = '';
    clearCountdown();
  }
});

const redirectPath = computed(() =>
  typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/')
    ? route.query.redirect
    : ''
);

const loginRoute = computed<RouteLocationRaw>(() => ({
  path: '/login',
  query: redirectPath.value ? { redirect: redirectPath.value } : {},
}));

function startCooldown(): void {
  if (timerId) clearInterval(timerId);
  countdown.value = 60;
  timerId = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0 && timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }, 1000);
}

async function handleGetCode(): Promise<void> {
  errorMsg.value = '';
  codeHint.value = '';
  if (!phone.value || phone.value.length < 2 || phone.value.length > 30) {
    errorMsg.value = '请先输入 2–30 位手机号或用户名';
    return;
  }
  sendingCode.value = true;
  try {
    const generated = await userStore.sendCode(phone.value);
    code.value = generated;
    codeSentPhone.value = phone.value.trim().toLowerCase();
    codeHint.value = `验证码已生成并自动填入（5 分钟内有效）`;
    startCooldown();
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '获取验证码失败';
  } finally {
    sendingCode.value = false;
  }
}

async function handleRegister(): Promise<void> {
  errorMsg.value = '';
  if (!phone.value || phone.value.length < 2 || phone.value.length > 30) {
    errorMsg.value = '请输入 2–30 位手机号或用户名';
    return;
  }
  if (!code.value) {
    errorMsg.value = '请先获取并填写 6 位验证码';
    return;
  }
  if (!password.value || password.value.length < 6) {
    errorMsg.value = '登录密码长度不能少于 6 位';
    return;
  }
  if (password.value !== passwordConfirm.value) {
    errorMsg.value = '两次输入的密码不一致';
    return;
  }
  if (!agree.value) {
    errorMsg.value = '请先勾选同意用户服务协议';
    return;
  }
  submitting.value = true;
  try {
    await userStore.register({ phone: phone.value, code: code.value, password: password.value });
    router.replace({
      path: '/login',
      query: {
        account: phone.value,
        registered: '1',
        ...(redirectPath.value ? { redirect: redirectPath.value } : {}),
      },
    });
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '账号已存在或验证码无效';
  } finally {
    submitting.value = false;
  }
}

onBeforeUnmount(() => {
  if (timerId) clearInterval(timerId);
});
</script>

<style lang="less" scoped>
.register-page {
  padding: 16px 16px 64px;
  display: flex;
  flex-direction: column;
  align-items: center;

  .register-card {
    width: 100%;
    max-width: 432px;
    background: #ffffff;
    border-radius: 16px;
    padding: 28px 32px 26px;
    border: 1px solid #eceef3;
    box-shadow: 0 12px 36px rgba(15, 23, 42, 0.06), 0 2px 8px rgba(15, 23, 42, 0.03);

    .card-head {
      padding-bottom: 18px;
      border-bottom: 1px solid #f0f1f5;
      margin-bottom: 20px;

      .title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;

        h2 {
          font-size: 19px;
          font-weight: 700;
          color: #111827;
        }

        .go-login {
          font-size: 12px;
          color: #ff0f23;
          font-weight: 600;
          white-space: nowrap;
        }
      }

      .card-sub {
        margin-top: 6px;
        font-size: 12px;
        color: #6b7280;
      }
    }

    .reg-form {
      .field {
        margin-bottom: 15px;

        label {
          display: block;
          font-size: 12px;
          font-weight: 600;
          color: #374151;
          margin-bottom: 6px;
        }

        input {
          width: 100%;
          height: 42px;
          padding: 0 14px;
          border-radius: 9px;
          border: 1px solid #dce0e8;
          background: #fafbfc;
          font-size: 14px;
          color: #111827;
          outline: none;
          transition: all 0.16s ease;

          &::placeholder {
            color: #9ca3af;
          }

          &:focus {
            border-color: #ff0f23;
            background: #ffffff;
            box-shadow: 0 0 0 3px rgba(255, 15, 35, 0.1);
          }
        }

        .pwd-wrap {
          position: relative;

          input {
            padding-right: 54px;
          }

          .pwd-toggle {
            position: absolute;
            right: 10px;
            top: 50%;
            transform: translateY(-50%);
            border: none;
            background: transparent;
            color: #6b7280;
            font-size: 12px;
            padding: 4px 6px;
            border-radius: 4px;

            &:hover {
              color: #111827;
              background: #f3f4f6;
            }
          }
        }

        .code-row {
          display: flex;
          gap: 10px;

          input {
            flex: 1;
            min-width: 0;
          }

          .code-btn {
            width: 112px;
            flex-shrink: 0;
            height: 42px;
            border-radius: 9px;
            border: 1px solid #ffccd1;
            background: #fff5f6;
            color: #ff0f23;
            font-size: 12px;
            font-weight: 600;
            transition: all 0.16s ease;

            &:hover:not(:disabled) {
              background: #ff0f23;
              border-color: #ff0f23;
              color: #ffffff;
            }

            &:disabled {
              opacity: 0.6;
              cursor: not-allowed;
            }
          }
        }

        .code-tip {
          margin-top: 6px;
          font-size: 11px;
          color: #047857;
        }
      }

      .agree-row {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: #4b5563;
        margin: 10px 0 16px;
        cursor: pointer;

        input {
          accent-color: #ff0f23;
        }
      }

      .error-tip {
        margin-bottom: 14px;
        font-size: 12px;
        color: #dc2626;
        background: #fef2f2;
        border: 1px solid #fecaca;
        padding: 8px 12px;
        border-radius: 8px;
      }

      .submit-btn {
        width: 100%;
        height: 44px;
        border: none;
        border-radius: 10px;
        background: linear-gradient(90deg, #ff0f23 0%, #ff3b30 100%);
        color: #ffffff;
        font-size: 15px;
        font-weight: 600;
        letter-spacing: 0.5px;
        box-shadow: 0 6px 16px rgba(255, 15, 35, 0.22);
        transition: all 0.16s ease;

        &:hover:not(:disabled) {
          opacity: 0.94;
        }

        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      }
    }
  }

  .auth-trust-bar {
    margin-top: 22px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 12px;
    color: #9ca3af;

    .dot {
      color: #d1d5db;
    }
  }
}

@media (max-width: 480px) {
  .register-page {
    padding: 8px 14px 48px;

    .register-card {
      padding: 22px 20px 20px;
    }
  }
}
</style>
