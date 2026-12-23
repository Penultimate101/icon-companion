<script setup>
import { computed, ref } from 'vue'
import { gm, keepForLater } from '../../lib/gm/store.js'

const text = ref('')
const showPaid = ref(false)
const open = computed(() => gm.later.filter((l) => !l.paid))
const paid = computed(() => gm.later.filter((l) => l.paid))
const from = (l) => gm.sessions.find((s) => s.id === l.session)?.name || ''

function add() {
  if (!text.value.trim()) return
  keepForLater({ text: text.value.trim() })
  text.value = ''
}
const remove = (l) => gm.later.splice(gm.later.findIndex((x) => x.id === l.id), 1)
</script>

<template>
  <section class="card">
    <h2>Pay off later</h2>
    <form class="row gap" @submit.prevent="add">
      <input v-model="text" class="grow" placeholder="A promise, a clue, a line" aria-label="Something to pay off later" />
      <button class="small">Add</button>
    </form>
    <ul class="gm-list">
      <li v-for="l in open" :key="l.id" class="row gap gm-later">
        <input type="checkbox" :aria-label="`Paid off: ${l.text}`" @change="l.paid = true" />
        <div class="grow"><b v-if="l.who">{{ l.who }}: </b>{{ l.text }} <span class="tiny muted">{{ from(l) }}</span></div>
      </li>
    </ul>
    <p v-if="!gm.later.length" class="small muted">Lines you press Keep on in the log land here too. They stay from session to session.</p>
    <button v-if="paid.length" class="link" @click="showPaid = !showPaid">{{ showPaid ? 'Hide' : 'Show' }} {{ paid.length }} paid off</button>
    <ul v-if="showPaid" class="gm-list">
      <li v-for="l in paid" :key="l.id" class="row gap gm-later muted">
        <input type="checkbox" checked :aria-label="`Not paid off yet: ${l.text}`" @change="l.paid = false" />
        <div class="grow"><b v-if="l.who">{{ l.who }}: </b>{{ l.text }}</div>
        <button class="tiny ghost" :aria-label="`Remove: ${l.text}`" @click="remove(l)">×</button>
      </li>
    </ul>
  </section>
</template>
