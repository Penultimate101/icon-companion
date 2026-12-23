<script setup>
import KeywordTip from './components/KeywordTip.vue'
import { THEMES, theme } from './lib/theme.js'
import { useRoute } from 'vue-router'

// Players don't need the GM screen, so its tab only shows in a browser that has used it.
const route = useRoute()
const isGm = () => route.path === '/gm' || !!localStorage.getItem('icon-companion.gm.v1')
</script>

<template>
  <header class="topbar">
    <router-link to="/" class="brand">ICON <span>Companion</span></router-link>
    <nav>
      <router-link to="/">Characters</router-link>
      <router-link to="/party">Party</router-link>
      <router-link to="/compendium">Compendium</router-link>
      <router-link to="/rules">Rules</router-link>
      <router-link to="/guide">Playing ICON</router-link>
      <router-link to="/reference">Quick reference</router-link>
      <router-link v-if="isGm()" to="/gm">GM screen</router-link>
    </nav>
    <label class="theme-pick muted">
      Colours
      <select v-model="theme">
        <option v-for="t in THEMES" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
    </label>
  </header>
  <main class="page">
    <router-view />
  </main>
  <footer class="foot">
    Fan-made companion for the ICON 1.5 playtest by Massif Press. Rules text is from the free playtest PDF; page numbers refer to it.
    Characters are saved in this browser only. Export them to keep a copy.
    <router-link to="/gm">GM screen</router-link>
  </footer>
  <KeywordTip />
</template>
