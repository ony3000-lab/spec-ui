import { createApp, h } from 'vue'
import { ThemeProvider } from '@spec-ui/vue'
import '@spec-ui/vue/styles.css'
import '../../web-playground.css'
import App from './App.vue'

createApp({ render: () => h(ThemeProvider, null, () => h(App)) }).mount('#root')
