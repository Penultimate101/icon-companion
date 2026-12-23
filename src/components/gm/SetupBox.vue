<script setup>
import { reactive, ref } from 'vue'
import { links, client, uid, watchChannels } from '../../lib/gm/store.js'
import { parseLink } from '../../lib/gm/discord.js'
import { findSame } from '../../lib/gm/channels.js'
import BridgeBox from './BridgeBox.vue'

const emit = defineEmits(['close'])
const fresh = reactive({ name: '', url: '' })
const note = ref(null)
const busy = ref(false)

async function connect() {
  const url = fresh.url.trim()
  const link = parseLink(url)
  if (!link) {
    note.value = { bad: true, text: 'That isn’t a Discord webhook link. It starts with https://discord.com/api/webhooks/' }
    return
  }
  busy.value = true
  note.value = { text: 'Checking' }
  let hook = {}
  let answered = true
  try {
    hook = await client.check(link)
  } catch (error) {
    if (error.dead) {
      note.value = { bad: true, text: 'Discord doesn’t know this link. Copy it again from the channel’s settings.' }
      return
    }
    answered = false
  } finally {
    busy.value = false
  }
  const known = findSame(links.channels, link)
  const name = fresh.name.trim() || known?.name || hook.name || `Channel ${links.channels.length + 1}`
  if (known) Object.assign(known, { name, url })
  else links.channels.push({ id: uid(), name, url, place: hook.place })
  watchChannels()
  if (answered) {
    note.value = { text: `Connected “${name}”.` }
    Object.assign(fresh, { name: '', url: '' })
  } else {
    // The link stays in the box, so Connect can be pressed again.
    note.value = { bad: true, text: `Saved “${name}”, but Discord didn’t answer. Turn off privacy protection or ad blocking for this page, then press Connect again.` }
  }
}
function rename(channel, event) {
  channel.name = event.target.value.trim() || channel.name
  event.target.value = channel.name
}
function remove(channel) {
  links.channels.splice(links.channels.indexOf(channel), 1)
  watchChannels()
  note.value = null
}
</script>

<template>
  <section class="card gm-setup">
    <h2>Discord channels</h2>
    <ul v-if="links.channels.length" class="gm-list">
      <li v-for="c in links.channels" :key="c.id" class="row gap">
        <input :value="c.name" class="grow" maxlength="60" aria-label="Channel name" @change="rename(c, $event)" />
        <button class="small ghost danger" :aria-label="`Remove ${c.name}`" @click="remove(c)">Remove</button>
      </li>
    </ul>
    <p class="small">Each channel needs its own webhook. In Discord: Edit Channel, Integrations, Webhooks, New Webhook, Copy Webhook URL. Paste it here.</p>
    <form class="row gap wrap" @submit.prevent="connect">
      <input v-model="fresh.name" maxlength="60" placeholder="Name, such as Tavern" aria-label="Name for the new channel" />
      <input v-model="fresh.url" type="password" autocomplete="off" class="grow" placeholder="https://discord.com/api/webhooks/" aria-label="Webhook link" />
      <button :disabled="busy">Connect</button>
    </form>
    <p v-if="note" class="small" :class="{ error: note.bad }" aria-live="polite">{{ note.text }}</p>
    <p class="small muted">For a thread, add ?thread_id= and the thread’s ID to the end of its channel’s link.</p>
    <p class="small muted">Anyone with a link can post in that channel. Links stay in this browser and are left out of exports, so connect once on each computer.</p>
    <BridgeBox v-if="links.channels.length" />
    <button v-if="links.channels.length" class="small" @click="emit('close')">Done</button>
  </section>
</template>
