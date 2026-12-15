<script setup>
import KeywordTip from './components/KeywordTip.vue'
</script>

<template>
  <header class="topbar">
    <router-link to="/" class="brand">ICON <span>Companion</span></router-link>
    <nav>
      <router-link to="/">Characters</router-link>
      <router-link to="/party">Party</router-link>
      <router-link to="/compendium">Compendium</router-link>
      <router-link to="/rules">How to play</router-link>
    </nav>
  </header>
  <main class="page">
    <router-view />
  </main>
  <footer class="foot">
    Fan-made companion for the ICON 1.5 playtest by Massif Press. Rules text is from the free playtest PDF; page numbers refer to it.
    Characters are saved in this browser only. Export them to keep a copy.
  </footer>
  <KeywordTip />
</template>
