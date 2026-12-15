<script setup>
import { computed } from 'vue'
import KText from './KText.vue'
import { defOf } from '../lib/keywords.js'
const props = defineProps({ entry: Object })
const d = computed(() => defOf(props.entry))
</script>

<template>
  <div class="kwdef">
    <div v-if="d.extra" class="kw-extra small"><span class="kw-extra-label">In short:</span> {{ d.extra }}</div>
    <div><KText :text="d.main" plain /></div>
  </div>
</template>
