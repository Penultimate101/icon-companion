<script setup>
import { reactive, ref } from 'vue'
import { gm, uid, links, setClock, log, send, channelOf } from '../../lib/gm/store.js'
import { plain } from '../../lib/gm/discord.js'
import ClockFace from './ClockFace.vue'

const LENGTHS = [4, 6, 8, 10, 12] // p26
const fresh = reactive({ name: '', len: 6 })
const openId = ref(null)
const confirming = ref(null)

function add() {
  if (!fresh.name.trim()) return
  gm.clocks.push({ id: uid(), name: fresh.name.trim(), len: fresh.len, value: 0, notes: '' })
  fresh.name = ''
}
function remove(c) {
  if (confirming.value !== c.id) return (confirming.value = c.id)
  gm.clocks.splice(gm.clocks.findIndex((x) => x.id === c.id), 1)
  confirming.value = null
}
function show(c) {
  const text = `**${plain(c.name)}**: ${'●'.repeat(c.value)}${'○'.repeat(c.len - c.value)} (${c.value} of ${c.len})`
  send(log('post', { who: 'Clock', title: '', text: `${c.name}, ${c.value} of ${c.len}` }), { name: 'Clock', messages: [text] })
}
</script>

<template>
  <section class="card">
    <h2>Clocks</h2>
    <ul class="gm-list">
      <li v-for="c in gm.clocks" :key="c.id" :class="{ full: c.value >= c.len }">
        <div class="row gap">
          <ClockFace :len="c.len" :value="c.value" :name="c.name" @set="setClock(c, $event)" />
          <div class="grow">
            <button class="link gm-name on" :aria-expanded="openId === c.id" @click="openId = openId === c.id ? null : c.id">{{ c.name }}</button>
            <div class="row gap wrap">
              <button class="tiny" :disabled="!c.value" :aria-label="`Take one off ${c.name}`" @click="setClock(c, c.value - 1)">−1</button>
              <button v-for="n in [1, 2, 3]" :key="n" class="tiny" :disabled="c.value >= c.len" :aria-label="`Add ${n} to ${c.name}`" @click="setClock(c, c.value + n)">+{{ n }}</button>
              <span class="small muted">{{ c.value }} of {{ c.len }}</span>
            </div>
          </div>
        </div>
        <p v-if="openId !== c.id && c.notes" class="small muted gm-oneline">{{ c.notes }}</p>
        <div v-if="openId === c.id" class="gm-edit">
          <input v-model="c.name" class="full" aria-label="Clock name" />
          <textarea v-model="c.notes" placeholder="What moves it, and what happens when it fills" aria-label="Clock notes"></textarea>
          <div class="row gap wrap">
            <button class="small" :disabled="!channelOf('post')" @click="show(c)">Show players{{ links.channels.length > 1 ? ` in ${channelOf('post').name}` : '' }}</button>
            <button class="small ghost danger" @click="remove(c)">{{ confirming === c.id ? 'Really remove' : 'Remove' }}</button>
          </div>
        </div>
      </li>
    </ul>
    <form class="row gap" @submit.prevent="add">
      <input v-model="fresh.name" class="grow" placeholder="New clock" aria-label="New clock" />
      <select v-model.number="fresh.len" aria-label="Segments"><option v-for="n in LENGTHS" :key="n" :value="n">{{ n }}</option></select>
      <button class="small">Add</button>
    </form>
    <p v-if="gm.clocks.length" class="small muted">Only you see clocks, unless you open one and press Show players.</p>
  </section>
</template>
