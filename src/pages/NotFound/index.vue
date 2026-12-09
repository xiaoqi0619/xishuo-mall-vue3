<template>
  <div class="not-found py-container">
    <div class="nf-card">
      <h1>404</h1>
      <p>抱歉，您访问的页面不存在或已被移除。</p>
      <div class="nf-actions">
        <router-link to="/home" class="btn-primary">返回首页</router-link>
        <router-link to="/search" class="btn-outline">浏览全部商品</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// 404 兜底页
</script>

<style lang="less" scoped>
.not-found {
  padding: 72px 16px;

  .nf-card {
    max-width: 460px;
    margin: 0 auto;
    background: #ffffff;
    border-radius: 16px;
    padding: 48px 32px;
    text-align: center;
    box-shadow: 0 8px 28px rgba(15, 23, 42, 0.06);

    h1 {
      font-size: 64px;
      font-weight: 800;
      color: #ff0f23;
      line-height: 1;
    }

    p {
      margin-top: 16px;
      font-size: 15px;
      color: #505259;
    }

    .nf-actions {
      margin-top: 28px;
      display: flex;
      justify-content: center;
      gap: 12px;

      .btn-primary {
        height: 40px;
        line-height: 40px;
        padding: 0 24px;
        border-radius: 20px;
        background: #ff0f23;
        color: #ffffff;
        font-weight: 600;
      }

      .btn-outline {
        height: 40px;
        line-height: 38px;
        padding: 0 24px;
        border-radius: 20px;
        border: 1px solid #dfe2ea;
        color: #505259;
        font-weight: 600;
      }
    }
  }
}
</style>
