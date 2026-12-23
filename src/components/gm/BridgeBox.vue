<script setup>
import { computed, ref } from 'vue'
import { links, watchChannels } from '../../lib/gm/store.js'
import { connectBridge, sync } from '../../lib/gm/sync.js'
import { bridge } from '../../lib/gm/bridge.js'

// View Channels, Send Messages, Send Messages in Threads, Read Message History.
const PERMISSIONS = '274877975552'
const code = ref('')
const invite = computed(() => bridge.discord.app && `https://discord.com/oauth2/authorize?client_id=${bridge.discord.app}&scope=bot&permissions=${PERMISSIONS}`)
const problems = computed(() => links.channels.filter((c) => bridge.problems[c.place]).map((c) => ({ name: c.name, why: bridge.problems[c.place] })))
const state = computed(() => {
  if (bridge.status === 'refused') return { bad: true, text: 'That pairing code isn’t the one on this computer. Ask Claude “Check the City Bridge status” to see it.' }
  if (bridge.status === 'no-answer') return { bad: true, text: 'City Bridge doesn’t answer. Open the Claude desktop app on this computer, and allow this page to reach your computer if the browser asks. Trying again by itself.' }
  if (bridge.status === 'connecting') return { text: 'Connecting' }
  if (bridge.status !== 'on') return null
  const { state, name, why } = bridge.discord
  if (state === 'on') return { text: `The bot “${name}” is online.` }
  if (state === 'no-token') return { bad: true, text: 'City Bridge has no Discord bot yet. In the Claude desktop app, open the City Bridge extension’s settings and paste the bot token there.' }
  if (state === 'failed') return { bad: true, text: why }
  return { text: 'The bot is connecting to Discord.' }
})
const time = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
function pair() {
  if (!code.value.trim()) return
  connectBridge(code.value.trim())
  code.value = ''
}
</script>

<template>
  <div class="gm-bridge">
    <h3>Your bot, through City Bridge</h3>
    <p class="small">Optional. It keeps the players’ chat in the session log, adds a Roll button to prompts and reads rolls made with your dice bot. It can also keep this page the same on your other computer, through a folder in Dropbox or similar. The Claude desktop app has to be open.</p>
    <form class="row gap wrap" @submit.prevent="pair">
      <input v-model="code" type="password" autocomplete="off" class="grow" :placeholder="links.bridge.code ? 'Paired. Paste a code to replace it.' : 'Pairing code'" aria-label="City Bridge pairing code" />
      <button>Connect</button>
      <button v-if="links.bridge.code" type="button" class="ghost danger" @click="connectBridge('')">Disconnect</button>
    </form>
    <p v-if="state" class="small" :class="{ error: state.bad }" aria-live="polite">{{ state.text }} <a v-if="invite" :href="invite" target="_blank" rel="noopener noreferrer">Add the bot to your server</a></p>
    <p v-for="p in problems" :key="p.name" class="small error">{{ p.name }}: {{ p.why }} <button class="link" @click="(bridge.problems = {}), watchChannels()">Check again</button></p>
    <template v-if="bridge.status === 'on'">
      <p v-if="!bridge.sync" class="small muted">To share this page with your other computer, pick a sync folder inside Dropbox, Google Drive or similar in the City Bridge extension’s settings.</p>
      <p v-else-if="sync.why" class="small error">Not synced: {{ sync.why }}</p>
      <p v-else-if="sync.at" class="small">Your sync folder was up to date at {{ time(sync.at) }}.</p>
    </template>
    <label class="inline small"><input v-model="links.bridge.capture" type="checkbox" /> Keep the channels’ chat in the session log. Let your players know.</label>
  </div>
</template>
