<script setup>
import { computed } from 'vue'
import { segments, tip } from '../lib/keywords.js'

const props = defineProps({ text: { type: String, default: '' }, plain: Boolean })
// Lines starting with "- " or "• " become bullet lines.
const lines = computed(() =>
  (props.text || '')
    .split(/\n|\s•\s/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => ({ bullet: /^(-|•)\s/.test(l), segs: segments(l.replace(/^(-|•)\s/, '')) })),
)
function show(e, entry) {
  const r = e.target.getBoundingClientRect()
  tip.entry = entry
  tip.x = r.left + window.scrollX
  tip.y = r.bottom + window.scrollY + 6
}
function hide() {
  if (!tip.pinned) tip.entry = null
}
function pin(e, entry) {
  show(e, entry)
  tip.pinned = true
}
</script>

<template>
  <span class="ktext">
    <template v-for="(line, i) in lines" :key="i">
      <span :class="{ kbullet: line.bullet }">
        <template v-for="(s, j) in line.segs" :key="j">
          <span
            v-if="s.k && !plain"
            class="kw"
            tabindex="0"
            @mouseenter="show($event, s.k)"
            @mouseleave="hide"
            @focus="show($event, s.k)"
            @blur="hide"
            @click.stop="pin($event, s.k)"
            >{{ s.t }}</span
          ><template v-else>{{ s.t }}</template>
        </template>
      </span>
      <br v-if="i < lines.length - 1" />
    </template>
  </span>
</template>
