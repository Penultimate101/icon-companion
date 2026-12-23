import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import Roster from './views/Roster.vue'
import Builder from './views/Builder.vue'
import Sheet from './views/Sheet.vue'
import Compendium from './views/Compendium.vue'
import Reference from './views/Reference.vue'
import Guide from './views/Guide.vue'
import LevelUp from './views/LevelUp.vue'
import Party from './views/Party.vue'
import stickyFit from './lib/stickyFit.js'
import './style.css'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: Roster },
    { path: '/build/:id/:step?', component: Builder, props: true },
    { path: '/sheet/:id', component: Sheet, props: true },
    { path: '/level/:id', component: LevelUp, props: true },
    { path: '/compendium/:tab?/:item?', component: Compendium, props: true },
    { path: '/reference', component: Reference },
    { path: '/guide', component: Guide },
    { path: '/rules/:chapter?', component: () => import('./views/Rules.vue') },
    { path: '/party', component: Party },
    { path: '/gm', component: () => import('./views/GM.vue') },
  ],
  scrollBehavior(to, from) {
    // Deep links: /compendium/relics/Maiden, /compendium/fixtures/Cauldron, /reference?g=appendix
    const item = to.params.item
    if (to.path.startsWith('/compendium/relics/') && item) return { el: '#' + CSS.escape('relic-' + item), top: 72 }
    if (to.path.startsWith('/compendium/fixtures/') && item) return { el: '#' + CSS.escape('fixture-' + item), top: 72 }
    if (to.path === '/reference' && to.query.g) return { el: '#ref-' + CSS.escape(String(to.query.g)), top: 72 }
    if (to.path === from.path || to.path.startsWith('/rules')) return false
    return { top: 0 }
  },
})

createApp(App).use(router).directive('sticky-fit', stickyFit).mount('#app')
