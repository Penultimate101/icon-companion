<script setup>
import { computed } from 'vue'
import KText from './KText.vue'
import { richParts, firstMentions } from '../lib/rich.js'
// Renders **bold** and _italic_ runs with keyword tooltips. With `allow`, only
// keywords in that set are linked, and each only at its first mention here.
const props = defineProps({ text: { type: String, default: '' }, allow: { type: Object, default: null } })
const parts = computed(() => {
  const ps = richParts(props.text)
  if (!props.allow) return ps
  const firsts = firstMentions(ps.map((p) => [p.t]))
  return ps.map((p, i) => ({ ...p, allow: new Set([...firsts[i]].filter((b) => props.allow.has(b))) }))
})
</script>

<template>
  <span class="rich"
    ><template v-for="(p, i) in parts" :key="i"
      >{{ p.lead ? ' ' : '' }}<b v-if="p.k === 'b'"><KText :text="p.t" :allow="p.allow" inline /></b
      ><i v-else-if="p.k === 'i'"><KText :text="p.t" :allow="p.allow" inline /></i
      ><KText v-else :text="p.t" :allow="p.allow" inline />{{ p.trail ? ' ' : '' }}</template
  ></span>
</template>
