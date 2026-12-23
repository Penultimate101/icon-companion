<script setup>
import { computed } from 'vue'

const props = defineProps({ len: { type: Number, required: true }, value: { type: Number, required: true }, name: { type: String, default: '' } })
const emit = defineEmits(['set'])

const point = (i) => {
  const angle = (i / props.len) * 2 * Math.PI - Math.PI / 2
  return `${(24 + 21 * Math.cos(angle)).toFixed(2)} ${(24 + 21 * Math.sin(angle)).toFixed(2)}`
}
const slices = computed(() => Array.from({ length: props.len }, (_, i) => `M24 24 L${point(i)} A21 21 0 0 1 ${point(i + 1)} Z`))
</script>

<template>
  <!-- The +1 and −1 buttons do the same for the keyboard and screen readers. -->
  <svg class="gm-clock" viewBox="0 0 48 48" role="img" :aria-label="`${name}: ${value} of ${len}`">
    <path v-for="(d, i) in slices" :key="i" :d="d" :class="{ on: i < value }" @click="emit('set', value === i + 1 ? i : i + 1)" />
  </svg>
</template>
