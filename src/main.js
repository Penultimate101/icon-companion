import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import Roster from './views/Roster.vue'
import Builder from './views/Builder.vue'
import Sheet from './views/Sheet.vue'
import Compendium from './views/Compendium.vue'
import Rules from './views/Rules.vue'
import LevelUp from './views/LevelUp.vue'
import Party from './views/Party.vue'
import './style.css'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: Roster },
    { path: '/build/:id/:step?', component: Builder, props: true },
    { path: '/sheet/:id', component: Sheet, props: true },
    { path: '/level/:id', component: LevelUp, props: true },
    { path: '/compendium/:tab?/:item?', component: Compendium, props: true },
    { path: '/rules', component: Rules },
    { path: '/party', component: Party },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

createApp(App).use(router).mount('#app')
