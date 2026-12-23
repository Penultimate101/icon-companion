<script setup>
import { reactive } from 'vue'
import { links, client, linkFor } from '../../lib/gm/store.js'
import { parseLink } from '../../lib/gm/discord.js'

const emit = defineEmits(['close'])
const ROWS = [
  { kind: 'story', label: 'Story channel', hint: 'Descriptions and characters’ lines.' },
  { kind: 'rolls', label: 'Rolls channel', hint: 'Optional. Without it, roll prompts go to the story channel.' },
]
const typed = reactive({ story: '', rolls: '' })
const notes = reactive({ story: null, rolls: null })

async function connect(kind) {
  const link = parseLink(typed[kind])
  if (!link) {
    notes[kind] = { bad: true, text: 'That isn’t a Discord webhook link. It starts with https://discord.com/api/webhooks/' }
    return
  }
  notes[kind] = { text: 'Checking' }
  try {
    const name = await client.check(link)
    notes[kind] = { text: `Connected${name ? ` to the webhook “${name}”` : ''}.` }
  } catch (error) {
    if (error.dead) {
      notes[kind] = { bad: true, text: 'Discord doesn’t know this link. Copy it again from the channel’s settings.' }
      return
    }
    notes[kind] = { bad: true, text: 'Saved, but Discord didn’t answer. Turn off privacy protection or ad blocking for this page, then press Connect again.' }
  }
  links[kind] = typed[kind].trim()
  if (!notes[kind].bad) typed[kind] = '' // kept after a failed check, so Connect can be pressed again
}
function disconnect(kind) {
  links[kind] = ''
  notes[kind] = null
}
</script>

<template>
  <section class="card gm-setup">
    <h2>Discord channels</h2>
    <p class="small">In Discord: Edit Channel, Integrations, Webhooks, New Webhook, Copy Webhook URL. Paste it here.</p>
    <form v-for="r in ROWS" :key="r.kind" @submit.prevent="connect(r.kind)">
      <b>{{ r.label }}</b> <span class="small muted">{{ r.hint }}</span>
      <div class="row gap wrap">
        <input v-model="typed[r.kind]" type="password" autocomplete="off" class="grow" :placeholder="links[r.kind] ? 'Connected. Paste a link to replace it.' : 'https://discord.com/api/webhooks/'" :aria-label="`${r.label} link`" />
        <button>Connect</button>
        <button v-if="links[r.kind]" type="button" class="ghost danger" @click="disconnect(r.kind)">Remove</button>
      </div>
      <p v-if="notes[r.kind]" class="small" :class="{ error: notes[r.kind].bad }" aria-live="polite">{{ notes[r.kind].text }}</p>
    </form>
    <p class="small muted">Anyone with a link can post in that channel. It stays in this browser and is left out of exports, so connect once on each computer.</p>
    <button v-if="linkFor('story')" class="small" @click="emit('close')">Done</button>
  </section>
</template>
