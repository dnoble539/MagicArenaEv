import './assets/main.css'
import ui from '@nuxt/ui/vue-plugin'
import { createApp } from 'vue'
import { createWebHistory } from 'vue-router'
import App from './App.vue'
import { createAppI18n } from './i18n'
import { createAppRouter } from './router'

createApp(App).use(createAppI18n()).use(createAppRouter(createWebHistory())).use(ui).mount('#app')
