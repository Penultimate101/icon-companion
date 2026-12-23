<script setup>
import { computed, ref } from 'vue'
import { gm, session, blankScene } from '../../lib/gm/store.js'

const emit = defineEmits(['use'])
const openId = ref(null)
const area = ref(null)
const confirming = ref(false)
const scene = computed(() => session().scenes.find((s) => s.id === openId.value) || session().scenes.find((s) => !s.done) || session().scenes[0])

function open(id) {
  openId.value = id
  confirming.value = false
}
function add() {
  session().scenes.push(blankScene())
  open(session().scenes.at(-1).id)
}
function remove() {
  if ((scene.value.text.trim() || scene.value.title.trim()) && !confirming.value) return (confirming.value = true)
  const scenes = session().scenes
  scenes.splice(scenes.indexOf(scene.value), 1)
  if (!scenes.length) scenes.push(blankScene())
  open(null)
}
// The selected words, or the whole note, go to the post box.
function use() {
  const { selectionStart: a, selectionEnd: b } = area.value
  gm.draft.text = a === b ? scene.value.text : scene.value.text.slice(a, b)
  gm.draft.stored = ''
  emit('use')
}
</script>

<template>
  <section class="card">
    <h2>Scenes</h2>
    <ol class="gm-scenes">
      <li v-for="(s, i) in session().scenes" :key="s.id">
        <input v-model="s.done" type="checkbox" :aria-label="`${s.title || 'Scene ' + (i + 1)} is done`" />
        <button class="link" :class="{ on: s === scene, gone: s.done }" @click="open(s.id)">{{ s.title || `Scene ${i + 1}` }}</button>
      </li>
    </ol>
    <button class="small" @click="add">Add a scene</button>
    <div class="gm-scene">
      <input v-model="scene.title" class="full" placeholder="Scene title" aria-label="Scene title" />
      <textarea ref="area" v-model="scene.text" placeholder="Beats, what they can find, who is here" aria-label="Scene notes"></textarea>
      <div class="row gap wrap">
        <button class="small" :disabled="!scene.text.trim()" title="Select some words first to use only those" @click="use">Put in post</button>
        <button class="small ghost danger" @click="remove">{{ confirming ? 'Really remove' : 'Remove scene' }}</button>
      </div>
    </div>
  </section>
</template>
