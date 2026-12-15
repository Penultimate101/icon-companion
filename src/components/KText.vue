<script setup>
import { computed, markRaw } from 'vue'
import { segments, tip } from '../lib/keywords.js'

const props = defineProps({ text: { type: String, default: '' }, plain: Boolean, inline: Boolean, allow: { type: Object, default: null } })
// With `allow`, link only those keywords, each at its first mention in this text.
function limit(segs) {
  if (!props.allow) return segs
  const used = new Set()
  return segs.map((s) => {
    if (!s.k) return s
    if (props.allow.has(s.k.base) && !used.has(s.k.base)) { used.add(s.k.base); return s }
    return { t: s.t }
  })
}
// Lines starting with "- " or "• " become bullet lines.
const lines = computed(() =>
  props.inline
    ? [{ bullet: false, segs: limit(segments(props.text || '')) }]
    : (props.text || '')
    .replace(/\s•\s/g, '\n• ')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => ({ bullet: /^(-|•)\s/.test(l), segs: segments(l.replace(/^(-|•)\s/, '')) }))
    .map((l) => ({ ...l, segs: limit(l.segs) })),
)
// The tip anchors to the word's element; KeywordTip measures it (and keeps
// following it on scroll), opening below or above the line under the cursor.
function show(e, entry) {
  tip.anchor = markRaw(e.target)
  tip.pointerY = e.clientY || 0
  tip.entry = entry
  tip.n++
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
      <span :class="line.bullet ? 'kbullet' : 'kline'">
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
    </template>
  </span>
</template>
