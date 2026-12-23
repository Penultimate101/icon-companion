<script setup>
import { ref, watch } from 'vue'
import { directPicture, publicPicture } from '../../lib/gm/discord.js'

const props = defineProps({ modelValue: { type: String, default: '' }, label: { type: String, default: 'Picture address' } })
const emit = defineEmits(['update:modelValue'])
const state = ref('') // '', loading, ok, broken
watch(() => props.modelValue, (address) => (state.value = publicPicture(address) ? 'loading' : ''), { immediate: true })
const isDiscord = (address) => /^https:\/\/(cdn|media)\.discordapp\.(com|net)\//.test(address)
</script>

<template>
  <div class="gm-picture">
    <input :value="modelValue" class="full" placeholder="Picture address (https://…)" :aria-label="label" @change="emit('update:modelValue', directPicture($event.target.value))" />
    <img v-if="publicPicture(modelValue)" v-show="state === 'ok'" :key="modelValue" :src="publicPicture(modelValue)" referrerpolicy="no-referrer" alt="How the picture looks" @load="state = 'ok'" @error="state = 'broken'" />
    <p v-if="modelValue && !publicPicture(modelValue)" class="small error">Discord needs a full https address, and can’t show SVG files.</p>
    <p v-else-if="state === 'broken'" class="small error">
      This picture doesn’t load. The address has to be the picture itself, not a page that shows it: right-click the picture and choose Copy Image Address. A Google Drive picture must be shared with anyone who has the link.
    </p>
    <p v-else-if="isDiscord(modelValue)" class="small muted">Links to pictures uploaded in Discord stop working after about a day.</p>
  </div>
</template>
