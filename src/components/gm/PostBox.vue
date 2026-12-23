<script setup>
import { computed, ref, watch } from 'vue'
import { gm, uid, log, send, channelOf, setNarrator, storeDraft, markPosted } from '../../lib/gm/store.js'
import { MESSAGE_LIMIT, buildMessages, publicPicture } from '../../lib/gm/discord.js'
import ChannelPick from './ChannelPick.vue'

const draft = computed(() => gm.draft)
const messages = computed(() => buildMessages(draft.value))
const length = computed(() => messages.value.reduce((sum, m) => sum + m.length, 0))
// Once the box is emptied by hand, what comes next is a new description.
watch(() => !draft.value.title && !draft.value.text, (empty) => empty && (gm.draft.stored = ''))
const connected = computed(() => !!channelOf('post'))
const busy = ref(false)
const problem = ref('')
const copied = ref(false)
let quoteBefore = null // the quote tick box before a half-sent post switched it off

const cast = computed(() => [...gm.cast].sort((a, b) => b.here - a.here || a.name.localeCompare(b.name)))
const speaker = computed(() => gm.cast.find((c) => c.name === draft.value.name)?.id || (draft.value.name === gm.narrator.name ? 'narrator' : 'other'))
function speakAs(id) {
  const { name, picture } = gm.cast.find((c) => c.id === id) || gm.narrator
  Object.assign(gm.draft, { name, picture })
}
const isNew = computed(() => !!draft.value.name.trim() && speaker.value === 'other')
function saveToCast() {
  gm.cast.push({ id: uid(), name: draft.value.name.trim(), picture: draft.value.picture, notes: '', here: true })
}

function clear() {
  Object.assign(gm.draft, { title: '', text: '', quote: quoteBefore ?? gm.draft.quote, stored: '' })
  quoteBefore = null
}
function store() {
  storeDraft()
  clear()
}

async function post() {
  if (busy.value || !messages.value.length || !connected.value) return
  busy.value = true
  problem.value = ''
  const { name, picture, title, text } = draft.value
  const entry = log('post', { who: name || gm.narrator.name, title: title.trim(), text: text.trim() })
  const unsent = await send(entry, { name: name || gm.narrator.name, picture, messages: messages.value })
  if (entry.discord.status !== 'failed') markPosted()
  if (!unsent.length) {
    clear()
  } else {
    problem.value = entry.discord.why
    // Keep only what didn't arrive, already formatted, so posting again repeats nothing.
    if (entry.discord.status === 'partly') {
      quoteBefore ??= gm.draft.quote
      Object.assign(gm.draft, { title: '', text: unsent.join('\n'), quote: false, stored: '' })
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
        <option value="narrator">{{ gm.narrator.name }}{{ gm.narrator.name === 'Narrator' ? '' : ' (narrator)' }}</option>
        <option v-if="speaker === 'other'" value="other">Someone else</option>
        <option v-for="c in cast" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <input v-model="draft.name" class="grow" maxlength="80" placeholder="Name on Discord" aria-label="Name on Discord" />
      <template v-if="isNew">
        <button class="small" title="Use this name whenever the narrator speaks" @click="setNarrator(draft)">Name the narrator this</button>
        <button class="small" @click="saveToCast">Add to cast</button>
      </template>
    </div>
    <input v-model="draft.title" class="full" maxlength="200" placeholder="Title (optional)" aria-label="Title (optional)" />
    <textarea v-model="draft.text" class="gm-post-text" placeholder="What the players read" aria-label="What the players read"></textarea>
    <div class="row gap wrap">
      <label class="inline small"><input v-model="draft.quote" type="checkbox" /> In-world (quote block)</label>
      <span class="small muted grow">
        {{ length.toLocaleString() }}<template v-if="messages.length > 1"> characters, goes out as {{ messages.length }} posts</template><template v-else> / {{ MESSAGE_LIMIT.toLocaleString() }}</template>
      </span>
      <button class="ghost" :disabled="!messages.length" @click="copyText">{{ copied ? 'Copied' : 'Copy' }}</button>
      <button class="ghost" :disabled="busy || !messages.length" title="Move it to Stored descriptions" @click="store">Store</button>
      <ChannelPick use="post" />
      <button class="primary" :disabled="busy || !messages.length || !connected" title="Ctrl+Enter" @click="post">{{ busy ? 'Posting' : 'Post to Discord' }}</button>
    </div>
    <p v-if="problem" class="small error">{{ problem }}</p>
  </div>
</template>
