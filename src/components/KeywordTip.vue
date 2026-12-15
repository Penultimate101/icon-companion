<script setup>
import { tip } from '../lib/keywords.js'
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
    <div v-if="tip.entry.plain" class="kt-plain">{{ tip.entry.plain }}</div>
    <div v-if="tip.entry.book" class="kt-book"><span class="label">Book:</span> {{ tip.entry.book }}</div>
    <div v-if="tip.entry.note" class="kt-note">{{ tip.entry.note }}</div>
    <div v-if="tip.entry.page" class="kt-page">ICON 1.5 p{{ tip.entry.page }}</div>
  </div>
</template>
