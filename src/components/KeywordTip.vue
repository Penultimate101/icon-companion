<script setup>
import { tip } from '../lib/keywords.js'
import KwDef from './KwDef.vue'
import { onMounted, onBeforeUnmount, computed } from 'vue'
const style = computed(() => ({ left: Math.max(8, Math.min(tip.x, window.innerWidth - 340)) + 'px', top: tip.y + 'px' }))
function close() {
  tip.pinned = false
  tip.entry = null
}
onMounted(() => document.addEventListener('click', close))
onBeforeUnmount(() => document.removeEventListener('click', close))
</script>

<template>
  <div
    v-if="tip.entry"
    class="keyword-tip"
    :style="style"
    @click.stop
  >
    <div class="kt-term">{{ tip.entry.term }}</div>
    <KwDef :entry="tip.entry" />
    <div v-if="tip.entry.page" class="kt-page">ICON 1.5 p{{ tip.entry.page }}</div>
  </div>
</template>
