<script setup>
import { computed, ref, watch } from 'vue'
import { publicPicture } from '../../lib/gm/discord.js'

const props = defineProps({ address: { type: String, default: '' } })
const src = computed(() => publicPicture(props.address))
const broken = ref(false)
watch(src, () => (broken.value = false))
</script>

<template>
  <!-- Some picture hosts refuse other sites, so don't tell them which page is asking. -->
  <img v-if="src && !broken" :src="src" class="gm-face" referrerpolicy="no-referrer" alt="" @error="broken = true" />
</template>
