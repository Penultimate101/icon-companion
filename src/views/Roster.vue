<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { state, newCharacter, removeCharacter, duplicateCharacter, importCharacter, progress, bondOf, jobOf, classOf, exportJson } from '../lib/store.js'

const router = useRouter()
const confirming = ref(null)
const importError = ref('')

function create() {
  const c = newCharacter()
  router.push(`/build/${c.id}`)
}
function download(c) {
  const blob = new Blob([exportJson(c)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = (c.name || 'character').replace(/[^\w\- ]+/g, '') + '.icon.json'
  a.click()
  URL.revokeObjectURL(a.href)
}
function onImport(e) {
  importError.value = ''
  const f = e.target.files[0]
  if (!f) return
  f.text()
    .then((t) => importCharacter(JSON.parse(t)))
    .catch(() => (importError.value = 'That file could not be read as a character.'))
  e.target.value = ''
}
</script>

<template>
  <section class="hero">
    <h1>Your characters</h1>
    <p>
      An ICON character has two halves. Your <b>bond</b> is who you are in narrative play: it sets your actions, your
      powers and how you earn xp. Your <b>job</b> is what you do in tactical combat: it sets your HP, defense, speed and
      abilities. The builder walks you through both, one choice at a time, and explains each option as you look at it.
    </p>
    <div class="row gap">
      <button class="primary" @click="create">New character</button>
      <label class="button">Import a file<input type="file" accept=".json,application/json" hidden @change="onImport" /></label>
      <router-link class="button ghost" to="/reference">Quick reference</router-link>
    </div>
    <p v-if="importError" class="error">{{ importError }}</p>
  </section>

  <p v-if="!state.characters.length" class="muted">No characters yet. Start one with New character.</p>

  <div class="grid cards3">
    <div v-for="c in state.characters" :key="c.id" class="card roster" :style="{ borderTopColor: classOf(c)?.color || '#555' }">
      <div class="card-title">{{ c.name || 'Unnamed character' }}</div>
      <div class="meta">
        {{ bondOf(c)?.name || 'No bond yet' }} · {{ jobOf(c)?.name || 'No job yet' }} · Level {{ c.level }}
      </div>
      <p v-if="c.concept" class="small">{{ c.concept }}</p>
      <div class="progress">
        <div class="bar" :style="{ width: (progress(c).done / progress(c).total) * 100 + '%' }"></div>
      </div>
      <div class="small muted">{{ progress(c).done }} of {{ progress(c).total }} creation steps done</div>
      <div class="row gap wrap actions">
        <router-link class="button small" :to="`/build/${c.id}`">{{ progress(c).done === progress(c).total ? 'Edit' : 'Continue' }}</router-link>
        <template v-if="!progress(c).missing.length">
          <router-link class="button small" :to="`/sheet/${c.id}`">Sheet</router-link>
          <router-link class="button small" :to="`/level/${c.id}`">Level up</router-link>
        </template>
        <button class="small ghost" @click="duplicateCharacter(c.id)">Copy</button>
        <button class="small ghost" @click="download(c)">Export</button>
        <button v-if="confirming !== c.id" class="small ghost danger" @click="confirming = c.id">Delete</button>
        <template v-else>
          <button class="small danger" @click="removeCharacter(c.id); confirming = null">Really delete</button>
          <button class="small ghost" @click="confirming = null">Keep</button>
        </template>
      </div>
    </div>
  </div>
</template>
