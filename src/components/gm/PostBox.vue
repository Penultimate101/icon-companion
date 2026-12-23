<script setup>
import { computed, ref } from 'vue'
import { gm, uid, log, send, channelOf } from '../../lib/gm/store.js'
import { MESSAGE_LIMIT, buildMessages, publicPicture } from '../../lib/gm/discord.js'
import ChannelPick from './ChannelPick.vue'

const draft = computed(() => gm.draft)
const messages = computed(() => buildMessages(draft.value))
const length = computed(() => messages.value.reduce((sum, m) => sum + m.length, 0))
const connected = computed(() => !!channelOf('post'))
const busy = ref(false)
const problem = ref('')
const copied = ref(false)
let quoteBefore = null // the quote tick box before a half-sent post switched it off

const cast = computed(() => [...gm.cast].sort((a, b) => b.here - a.here || a.name.localeCompare(b.name)))
const speaker = computed(() => gm.cast.find((c) => c.name === draft.value.name)?.id || '')
function speakAs(id) {
  const who = gm.cast.find((c) => c.id === id)
  gm.draft.name = who?.name ?? 'Narrator'
  gm.draft.picture = who?.picture ?? ''
}
const canSave = computed(() => {
  const name = draft.value.name.trim()
  return name && name !== 'Narrator' && !gm.cast.some((c) => c.name === name)
})
function saveToCast() {
  gm.cast.push({ id: uid(), name: draft.value.name.trim(), picture: draft.value.picture, notes: '', here: true })
}

async function post() {
  if (busy.value || !messages.value.length || !connected.value) return
  busy.value = true
  problem.value = ''
  const { name, picture, title, text } = draft.value
  const entry = log('post', { who: name || 'Narrator', title: title.trim(), text: text.trim() })
  const unsent = await send(entry, { name, picture, messages: messages.value })
  if (!unsent.length) {
    Object.assign(gm.draft, { title: '', text: '', quote: quoteBefore ?? gm.draft.quote })
    quoteBefore = null
  } else {
    problem.value = entry.discord.why
    // Keep only what didn't arrive, already formatted, so posting again repeats nothing.
    if (entry.discord.status === 'partly') {
      quoteBefore ??= gm.draft.quote
      Object.assign(gm.draft, { title: '', text: unsent.join('\n'), quote: false })
    }
  }
  busy.value = false
}

async function copyText() {
  await navigator.clipboard.writeText(messages.value.join('\n\n'))
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}
</script>

<template>
  <div class="gm-post" @keydown.ctrl.enter.prevent="post" @keydown.meta.enter.prevent="post">
    <div class="row gap wrap">
      <img v-if="publicPicture(draft.picture)" :src="publicPicture(draft.picture)" class="gm-face" alt="" />
      <select :value="speaker" aria-label="Speak as" @change="speakAs($event.target.value)">
        <option value="">{{ speaker || draft.name === 'Narrator' ? 'Narrator' : 'Someone else' }}</option>
        <option v-for="c in cast" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <input v-model="draft.name" class="grow" maxlength="80" placeholder="Name on Discord" aria-label="Name on Discord" />
      <button v-if="canSave" class="small" @click="saveToCast">Add to cast</button>
    </div>
    <input v-model="draft.title" class="full" maxlength="200" placeholder="Title (optional)" aria-label="Title (optional)" />
    <textarea v-model="draft.text" class="gm-post-text" placeholder="What the players read" aria-label="What the players read"></textarea>
    <div class="row gap wrap">
      <label class="inline small"><input v-model="draft.quote" type="checkbox" /> In-world (quote block)</label>
      <span class="small muted grow">
        {{ length.toLocaleString() }}<template v-if="messages.length > 1"> characters, goes out as {{ messages.length }} posts</template><template v-else> / {{ MESSAGE_LIMIT.toLocaleString() }}</template>
      </span>
      <button class="ghost" :disabled="!messages.length" @click="copyText">{{ copied ? 'Copied' : 'Copy' }}</button>
      <ChannelPick use="post" />
      <button class="primary" :disabled="busy || !messages.length || !connected" title="Ctrl+Enter" @click="post">{{ busy ? 'Posting' : 'Post to Discord' }}</button>
    </div>
    <p v-if="problem" class="small error">{{ problem }}</p>
  </div>
</template>
