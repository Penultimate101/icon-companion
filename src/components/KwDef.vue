<script setup>
import { computed } from 'vue'
import { defOf, KW_MODE } from '../lib/keywords.js'
const props = defineProps({ entry: Object, showNote: { type: Boolean, default: true } })
const d = computed(() => defOf(props.entry))
</script>

<template>
  <div class="kwdef">
    <div>{{ d.main }}</div>
    <template v-if="d.extra">
      <div v-if="KW_MODE === 'book-first'" class="kw-extra small"><span class="kw-extra-label">In short:</span> {{ d.extra }}</div>
      <details v-else class="book-inline"><summary>Book wording</summary>{{ d.extra }}</details>
    </template>
    <div v-if="showNote && entry.note" class="small note">{{ entry.note }}</div>
  </div>
</template>
