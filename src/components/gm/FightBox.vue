<script setup>
import { computed, ref } from 'vue'
import { links, channelOf } from '../../lib/gm/store.js'
import { botReady, bridge, request } from '../../lib/gm/bridge.js'
import ChannelPick from './ChannelPick.vue'

const foes = ref(true)
const busy = ref(false)
const why = ref('')
const fight = computed(() => bridge.fight)
const where = computed(() => links.channels.find((c) => c.place === fight.value?.channel)?.name || 'Discord')
// What has to happen first, if anything.
const missing = computed(() => {
  if (!botReady()) return 'Connect your bot first, under Discord channels.'
  if (!fight.value) return 'Install the newest City Bridge in the Claude desktop app first.'
  if (!fight.value.foundry) return 'Foundry isn’t connected. Open your world as the GM on this computer, with “Connect to Claude” ticked in City Bridge’s module settings.'
  return ''
})
async function run(msg) {
  busy.value = true
  why.value = ''
  await request(msg).catch((error) => (why.value = error.message))
  busy.value = false
}
const start = () => run({ type: 'fight-start', channel: channelOf('rolls')?.place, foes: foes.value })
</script>

<template>
  <div class="stack">
    <template v-if="fight?.on">
      <p>A fight is on in <b>{{ where }}</b>. <span v-if="!fight.foundry" class="error">Foundry isn’t connected, so players can’t roll. The fight goes on when it’s back.</span></p>
      <p class="small muted">Keep Foundry open on the fight’s map. When an attack needs a choice, such as where an area goes, Foundry asks you. You apply damage there as usual.</p>
      <div class="row gap"><button :disabled="busy" @click="run({ type: 'fight-stop' })">End the fight</button></div>
    </template>
    <template v-else>
      <p>Players attack and save with buttons in Discord, and the rolls land in Foundry.</p>
      <p class="small muted">Open the fight’s map in Foundry first. Players can pick any character on it as a target, by its token’s name, unless you hide the token.</p>
      <p v-if="missing" class="small error">{{ missing }}</p>
      <label class="inline"><input v-model="foes" type="checkbox" /> Post the foes’ rolls too</label>
      <div class="row gap wrap"><ChannelPick use="rolls" /><button class="primary" :disabled="busy || !!missing || !channelOf('rolls')?.place" @click="start">Start the fight</button></div>
    </template>
    <p v-if="why" class="small error" aria-live="polite">{{ why }}</p>
  </div>
</template>
