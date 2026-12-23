<script setup>
import { links, channelOf } from '../../lib/gm/store.js'

defineProps({ use: { type: String, required: true } }) // 'post' or 'rolls'
</script>

<template>
  <select v-if="links.channels.length > 1" class="gm-channel" :value="channelOf(use).id" aria-label="Discord channel" @change="links[use] = $event.target.value">
    <option v-for="c in links.channels" :key="c.id" :value="c.id">To: {{ c.name }}</option>
  </select>
</template>
