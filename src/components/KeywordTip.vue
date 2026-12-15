<script setup>
import { tip } from '../lib/keywords.js'
import KwDef from './KwDef.vue'
import { onMounted, onBeforeUnmount, ref, watch, nextTick } from 'vue'

// The tip is position: fixed, so every coordinate here is relative to the
// viewport. It opens below the word, or above it when there is no room below,
// and is clamped so it always stays on screen.
const el = ref(null)
const pos = ref({ left: '0px', top: '0px', visibility: 'hidden' })
const GAP = 6
const EDGE = 8

async function place() {
  if (!tip.entry) return
  await nextTick()
  const t = el.value
  if (!t) return
  const a = tip.anchor
  if (!a || !a.isConnected) return close()
  const rects = [...a.getClientRects()]
  const py = tip.pointerY
  const r = (py && rects.find((q) => py >= q.top - 2 && py <= q.bottom + 2)) || rects[0]
  if (!r) return close()
  const w = t.offsetWidth
  const h = t.offsetHeight
  const vw = window.innerWidth
  const vh = window.innerHeight
  const left = Math.max(EDGE, Math.min(r.left, vw - w - EDGE))
  const below = r.bottom + GAP
  const above = r.top - GAP - h
  let top
  if (below + h <= vh - EDGE) top = below
  else if (above >= EDGE) top = above
  else top = Math.max(EDGE, vh - h - EDGE)
  pos.value = { left: left + 'px', top: top + 'px', visibility: 'visible' }
}
watch(
  () => [tip.entry, tip.n],
  () => {
    pos.value = { ...pos.value, visibility: 'hidden' }
    place()
  },
)

function close() {
  tip.pinned = false
  tip.entry = null
  tip.anchor = null
}
// Follow the word when the page scrolls; close once it leaves the screen.
let raf = 0
function onScroll(e) {
  if (!tip.entry) return
  if (el.value && e.target instanceof Node && el.value.contains(e.target)) return
  tip.pointerY = 0
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(() => {
    const a = tip.anchor
    const r = a && a.isConnected ? a.getBoundingClientRect() : null
    if (!r || r.bottom < 0 || r.top > window.innerHeight) close()
    else place()
  })
}
onMounted(() => {
  document.addEventListener('click', close)
  window.addEventListener('scroll', onScroll, true)
  window.addEventListener('resize', onScroll)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', close)
  window.removeEventListener('scroll', onScroll, true)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <div v-if="tip.entry" ref="el" class="keyword-tip" :style="pos" @click.stop>
    <div class="kt-term">{{ tip.entry.term }}</div>
    <KwDef :entry="tip.entry" />
    <div v-if="tip.entry.page" class="kt-page">ICON 1.5 p{{ tip.entry.page }}</div>
  </div>
</template>
