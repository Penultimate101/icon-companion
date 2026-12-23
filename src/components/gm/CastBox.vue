<script setup>
import { computed, ref } from 'vue'
import { gm, uid, setNarrator } from '../../lib/gm/store.js'
import FacePic from './FacePic.vue'
import PictureField from './PictureField.vue'

const emit = defineEmits(['use'])
const find = ref('')
const openId = ref(null)
const confirming = ref(null)
const shown = computed(() => {
  const q = find.value.trim().toLowerCase()
  return gm.cast
    .filter((c) => !q || (c.name + ' ' + c.notes).toLowerCase().includes(q))
    .sort((a, b) => b.here - a.here || a.name.localeCompare(b.name))
})
function add() {
  const id = uid()
  gm.cast.push({ id, name: find.value.trim() || 'New character', picture: '', notes: '', here: true })
  find.value = ''
  openId.value = id
}
function speak(c) {
  Object.assign(gm.draft, { name: c.name, picture: c.picture })
  emit('use')
}
function remove(c) {
  if (confirming.value !== c.id) return (confirming.value = c.id)
  gm.cast.splice(gm.cast.findIndex((x) => x.id === c.id), 1)
  confirming.value = null
}
</script>

<template>
  <section class="card">
    <h2>Cast</h2>
    <div class="row gap">
      <input v-model="find" class="grow" placeholder="Find or add" aria-label="Find or add a character" @keyup.enter="!shown.length && add()" />
      <button class="small" @click="add">Add</button>
    </div>
    <ul class="gm-list">
      <li v-if="!find.trim()">
        <div class="row gap">
          <FacePic :address="gm.narrator.picture" class="small" />
          <button class="link grow gm-name on" :aria-expanded="openId === 'narrator'" @click="openId = openId === 'narrator' ? null : 'narrator'">{{ gm.narrator.name }}</button>
          <span v-if="gm.narrator.name !== 'Narrator'" class="tiny muted">Narrator</span>
          <button class="tiny" @click="speak(gm.narrator)">Speak as</button>
        </div>
        <div v-if="openId === 'narrator'" class="gm-edit">
          <input :value="gm.narrator.name" class="full" maxlength="80" aria-label="Narrator’s name" @change="setNarrator({ name: $event.target.value })" />
          <PictureField :model-value="gm.narrator.picture" label="Narrator’s picture address" @update:model-value="setNarrator({ picture: $event })" />
        </div>
      </li>
      <li v-for="c in shown" :key="c.id">
        <div class="row gap">
          <FacePic :address="c.picture" class="small" />
          <button class="link grow gm-name" :class="{ on: c.here }" :aria-expanded="openId === c.id" @click="openId = openId === c.id ? null : c.id">{{ c.name }}</button>
          <button class="tiny" @click="speak(c)">Speak as</button>
        </div>
        <p v-if="openId !== c.id && c.notes" class="small muted gm-oneline">{{ c.notes }}</p>
        <div v-if="openId === c.id" class="gm-edit">
          <input v-model="c.name" class="full" maxlength="80" aria-label="Name" />
          <textarea v-model="c.notes" placeholder="Wants, voice, secrets" aria-label="Notes"></textarea>
          <PictureField v-model="c.picture" />
          <div class="row gap wrap">
            <label class="inline small grow"><input v-model="c.here" type="checkbox" /> In this session</label>
            <button class="small ghost danger" @click="remove(c)">{{ confirming === c.id ? 'Really remove' : 'Remove' }}</button>
          </div>
        </div>
      </li>
    </ul>
    <p v-if="!gm.cast.length" class="small muted">Everyone you speak as. Their name and picture go with the post.</p>
  </section>
</template>
