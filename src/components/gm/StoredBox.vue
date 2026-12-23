<script setup>
import { computed, ref } from 'vue'
import { gm, uid, draftUnsaved, loadStored } from '../../lib/gm/store.js'

const emit = defineEmits(['use'])
const find = ref('')
const openId = ref(null)
const removing = ref(null)
const replacing = ref(null)
const label = (d) => d.title.trim() || d.text.trim().split('\n')[0].slice(0, 60) || 'Untitled'
const shown = computed(() => {
  const q = find.value.trim().toLowerCase()
  return gm.stored.filter((d) => !q || `${d.title} ${d.text}`.toLowerCase().includes(q)).sort((a, b) => !!a.posted - !!b.posted)
})

function add() {
  const id = uid()
  gm.stored.push({ id, title: find.value.trim(), text: '', name: '', picture: '', quote: true, posted: 0 })
  find.value = ''
  openId.value = id
}
function use(d) {
  // Ask once before writing over a post that isn't stored anywhere.
  if (draftUnsaved() && replacing.value !== d.id) return (replacing.value = d.id)
  replacing.value = null
  loadStored(d)
  emit('use')
}
function remove(d) {
  if (removing.value !== d.id) return (removing.value = d.id)
  gm.stored.splice(gm.stored.findIndex((x) => x.id === d.id), 1)
  removing.value = null
}
</script>

<template>
  <section class="card">
    <h2>Stored descriptions</h2>
    <div class="row gap">
      <input v-model="find" class="grow" placeholder="Find or add" aria-label="Find or add a description" @keyup.enter="!shown.length && add()" />
      <button class="small" @click="add">Add</button>
    </div>
    <ul class="gm-list">
      <li v-for="d in shown" :key="d.id">
        <div class="row gap">
          <button class="link grow gm-name" :class="{ on: !d.posted }" :aria-expanded="openId === d.id" @click="openId = openId === d.id ? null : d.id">{{ label(d) }}</button>
          <span v-if="d.posted" class="tiny muted">Posted</span>
          <button class="tiny" :disabled="!d.text.trim() && !d.title.trim()" @click="use(d)">{{ replacing === d.id ? 'Replace your post?' : 'Put in post' }}</button>
        </div>
        <p v-if="openId !== d.id && d.title.trim() && d.text.trim()" class="small muted gm-oneline">{{ d.text }}</p>
        <div v-if="openId === d.id" class="gm-edit">
          <input v-model="d.title" class="full" maxlength="200" placeholder="Title (players see it)" aria-label="Description title" />
          <textarea v-model="d.text" class="gm-stored-text" placeholder="What the players read" aria-label="Description text"></textarea>
          <div class="row gap wrap">
            <span class="small muted grow">Spoken by {{ d.name || gm.narrator.name }}</span>
            <button class="small ghost danger" @click="remove(d)">{{ removing === d.id ? 'Really remove' : 'Remove' }}</button>
          </div>
        </div>
      </li>
    </ul>
    <p v-if="!gm.stored.length" class="small muted">Write descriptions before the session and post them when you need them. They stay from session to session.</p>
  </section>
</template>
