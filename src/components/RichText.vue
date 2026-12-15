<script setup>
import { computed } from 'vue'
import KText from './KText.vue'
// Renders **bold** and _italic_ runs; plain runs get keyword tooltips.
const props = defineProps({ text: { type: String, default: '' } })
const parts = computed(() =>
  (props.text || '')
    .split(/(\*\*[^*]+\*\*|(?<![\w])_[^_]+_(?![\w]))/)
    .filter(Boolean)
    .map((t) =>
      t.startsWith('**') && t.endsWith('**') && t.length > 4
        ? { k: 'b', t: t.slice(2, -2) }
        : t.startsWith('_') && t.endsWith('_') && t.length > 2
          ? { k: 'i', t: t.slice(1, -1) }
          : { k: 'n', t: t.replace(/\*\*/g, '') },
    )
    .map((p) => ({ ...p, lead: /^\s/.test(p.t), trail: /\s$/.test(p.t) })),
)
</script>

<template>
  <span class="rich"
    ><template v-for="(p, i) in parts" :key="i"
      >{{ p.lead ? ' ' : '' }}<b v-if="p.k === 'b'"><KText :text="p.t" inline /></b
      ><i v-else-if="p.k === 'i'"><KText :text="p.t" inline /></i
      ><KText v-else :text="p.t" inline />{{ p.trail ? ' ' : '' }}</template
  ></span>
</template>
