<template>
  <div class="home-page">
    <TypeNav />
    <ListContainer />
    <Recommend />
    <Like />
    <Rank />
    <Floor v-for="floor in homeStore.floors" :key="floor.id" :list="floor" />
    <Brand />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import ListContainer from '@/pages/Home/ListContainer/index.vue';
import Recommend from '@/pages/Home/Recommend/index.vue';
import Rank from '@/pages/Home/Rank/index.vue';
import Like from '@/pages/Home/Like/index.vue';
import Floor from '@/pages/Home/Floor/index.vue';
import Brand from '@/pages/Home/Brand/index.vue';
import { useHomeStore } from '@/stores/home';

const homeStore = useHomeStore();

onMounted(() => {
  homeStore.fetchFloors().catch(() => {});
});
</script>

<style lang="less" scoped>
.home-page {
  padding-bottom: 12px;
}
</style>
