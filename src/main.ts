import { createApp } from 'vue';
import { createPinia } from 'pinia';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import '@/styles/reset.css';

import App from './App.vue';
import router from './router';
import TypeNav from '@/components/TypeNav/index.vue';
import Pagination from '@/components/Pagination/index.vue';
import InfoTip from '@/components/InfoTip/index.vue';
import ConfirmModal from '@/components/ConfirmModal/index.vue';

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.component('TypeNav', TypeNav);
app.component('Pagination', Pagination);
app.component('InfoTip', InfoTip);
app.component('ConfirmModal', ConfirmModal);

app.mount('#app');
