<script setup>
import { computed, reactive, ref } from 'vue'
import { ACTIONS } from '../../data/rules.js'
import { gm, people, log, send, channelOf } from '../../lib/gm/store.js'
import { EFFECTS, RISKS, SEGMENTS, STRAIN, extraLabel, poolFor, promptText, readDice } from '../../lib/gm/rolls.js'
import { outcomeLabel } from '../../lib/gm/recap.js'
import ChannelPick from './ChannelPick.vue'

const ask = reactive({ kind: 'action', action: 'Sense', who: [], risk: 'risky', effect: 'normal', extra: 0, why: '', stakes: '' })
const newName = ref('')
const busy = ref(false)
const copied = ref(false)

const everyone = computed(() => people(ask.action))
const asked = computed(() => everyone.value.filter((p) => ask.who.includes(p.id)))
const connected = computed(() => !!channelOf('rolls'))
const text = computed(() => promptText({ ...ask, people: asked.value }))
const preview = computed(() => text.value.replace(/\*\*|`/g, '').replace(/\\(.)/g, '$1'))

function toggle(id) {
  const i = ask.who.indexOf(id)
  if (i >= 0) ask.who.splice(i, 1)
  else ask.who.push(id)
}
function addName() {
  const name = newName.value.trim()
  if (!name || everyone.value.some((p) => p.name === name)) return
  gm.players.push(name)
  ask.who.push('name:' + name)
  newName.value = ''
}
function removeName(name) {
  gm.players.splice(gm.players.indexOf(name), 1)
  ask.who = ask.who.filter((id) => id !== 'name:' + name)
}

function logRoll() {
  const { kind, action, risk, effect, stakes } = ask
  const who = asked.value.length ? asked.value : [{ id: 'all', name: 'Everyone' }]
  return log('roll', { roll: kind, action, risk, effect, stakes: stakes.trim(), people: who.map((p) => ({ name: p.name, result: null })) })
}
async function prompt() {
  busy.value = true
  const message = text.value
  const entry = logRoll()
  const unsent = await send(entry, { use: 'rolls', name: 'Dice', messages: [message] })
  if (!unsent.length) Object.assign(ask, { stakes: '', why: '', extra: 0 })
  busy.value = false
}
async function copyPrompt() {
  await navigator.clipboard.writeText(text.value)
  logRoll()
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}

// The one roll a GM makes in narrative play (p21).
const fate = reactive({ dice: 1, question: '', result: null })
function rollFate() {
  const count = fate.dice || 2
  const dice = Array.from(crypto.getRandomValues(new Uint32Array(count)), (n) => (n % 6) + 1)
  const result = outcomeLabel('fortune', readDice(dice, fate.dice))
  fate.result = `${result} (${dice.join(', ')}${fate.dice ? '' : ', lowest'})`
  log('note', { text: `GM fortune roll: ${fate.question.trim() ? `${fate.question.trim()} ` : ''}${fate.result}` })
}
</script>

<template>
  <div class="gm-post">
    <div class="row gap wrap">
      <span v-for="p in everyone" :key="p.id" class="gm-person">
        <button class="small" :class="{ active: ask.who.includes(p.id) }" :aria-pressed="ask.who.includes(p.id)" @click="toggle(p.id)">
          {{ p.rating == null ? p.name : `${p.name} (${poolFor(p.rating, ask.extra)}d)` }}
        </button>
        <button v-if="p.id.startsWith('name:')" class="link" :aria-label="`Remove ${p.name}`" @click="removeName(p.name)">×</button>
      </span>
      <input v-model="newName" class="gm-short" placeholder="Add a name" aria-label="Add a player character" @keyup.enter="addName" />
    </div>
    <div class="row gap wrap">
      <select v-model="ask.action" aria-label="Action"><option v-for="a in ACTIONS" :key="a.name">{{ a.name }}</option></select>
      <select v-model="ask.kind" aria-label="Kind of roll"><option value="action">Action roll</option><option value="fortune">Fortune roll</option></select>
      <template v-if="ask.kind === 'action'">
        <select v-model="ask.risk" aria-label="Risk"><option v-for="r in RISKS" :key="r" :value="r">Risk: {{ r }}</option></select>
        <select v-model="ask.effect" aria-label="Effect"><option v-for="e in EFFECTS" :key="e" :value="e">Effect: {{ e }}</option></select>
      </template>
      <select v-model.number="ask.extra" aria-label="Boons and curses">
        <option v-for="n in [2, 1, 0, -1, -2]" :key="n" :value="n">{{ n ? extraLabel(n) : 'No boon or curse' }}</option>
      </select>
      <input v-if="ask.extra" v-model="ask.why" class="grow" maxlength="200" placeholder="What gives it (optional)" aria-label="What gives the boon or curse" />
    </div>
    <p v-if="ask.kind === 'action'" class="small muted">
      For you: success fills {{ SEGMENTS[ask.effect] }} clock segment{{ SEGMENTS[ask.effect] > 1 ? 's' : '' }}; if it goes wrong, strain is {{ STRAIN[ask.risk] }}.
    </p>
    <input v-model="ask.stakes" class="full" maxlength="500" placeholder="What’s at stake (optional, players see it)" aria-label="What’s at stake" />
    <pre class="gm-preview small">{{ preview }}</pre>
    <div class="row gap wrap">
      <span class="grow"></span>
      <button class="ghost" @click="copyPrompt">{{ copied ? 'Copied' : 'Copy' }}</button>
      <ChannelPick use="rolls" />
      <button class="primary" :disabled="busy || !connected" @click="prompt">{{ busy ? 'Posting' : 'Ask on Discord' }}</button>
    </div>
    <details class="small">
      <summary>GM fortune roll</summary>
      <div class="row gap wrap gm-fate">
        <select v-model.number="fate.dice" aria-label="Dice"><option v-for="n in [0, 1, 2, 3, 4]" :key="n" :value="n">{{ n }}d</option></select>
        <input v-model="fate.question" class="grow" placeholder="Is the warden in tonight?" aria-label="Question" @keyup.enter="rollFate" />
        <button class="small" @click="rollFate">Roll</button>
        <b v-if="fate.result" aria-live="polite">{{ fate.result }}</b>
      </div>
      <p class="muted">Only you see it. The more likely it is, the more dice.</p>
    </details>
  </div>
</template>
