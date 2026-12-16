<script setup>
import { computed, ref } from 'vue'
import KText from './KText.vue'

// The Seer's Wheel of Fate (p197-198): one suit of 13 playing cards. Hand and deck
// persist between fights; draw up to 5 at the start of a combat; hand limit 7;
// when the deck runs out, the discard pile is shuffled into a new deck.
const props = defineProps({ track: { type: Object, required: true }, job: { type: Object, required: true } })
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']

// Card meanings come from the book text of the Foretell trait ("THE GREAT WHEEL 2 - The Fool - ...").
const WHEEL = computed(() => {
  const t = props.job.traits.find((x) => x.name === 'Foretell')?.text || ''
  const i = t.indexOf('THE GREAT WHEEL')
  const out = {}
  if (i < 0) return out
  const parts = t.slice(i + 15).split(/\s(?=(?:10|[2-9JQKA]) - )/)
  for (const p of parts) {
    const m = p.trim().match(/^(10|[2-9JQKA]) - ([^-]+?) - (.+)$/)
    if (m) out[m[1]] = { name: m[2].trim(), text: m[3].trim() }
  }
  return out
})

const s = computed(() => {
  if (!props.track.seer) props.track.seer = { deck: shuffle([...RANKS]), hand: [], discard: [] }
  return props.track.seer
})
const last = ref(null) // { card, how }
const note = ref('')
const undoSnap = ref(null)

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const order = (a) => a.sort((x, y) => RANKS.indexOf(x) - RANKS.indexOf(y))
function snap() {
  undoSnap.value = JSON.parse(JSON.stringify({ seer: s.value, last: last.value, note: note.value }))
}
function undo() {
  const u = undoSnap.value
  if (!u) return
  props.track.seer = u.seer
  last.value = u.last
  note.value = u.note
  undoSnap.value = null
}
function drawOne() {
  const d = s.value
  if (!d.deck.length) {
    if (!d.discard.length) return null
    d.deck = shuffle(d.discard.splice(0))
    note.value = 'Deck ran out: discard pile shuffled into a new deck.'
  }
  return d.deck.shift()
}
function draw(n = 1) {
  snap()
  note.value = ''
  for (let i = 0; i < n; i++) {
    const c = drawOne()
    if (c) s.value.hand.push(c)
  }
  order(s.value.hand)
}
function startCombat() {
  snap()
  note.value = ''
  while (s.value.hand.length < 5) {
    const c = drawOne()
    if (!c) break
    s.value.hand.push(c)
  }
  order(s.value.hand)
}
function discard(i, how) {
  snap()
  const [c] = s.value.hand.splice(i, 1)
  s.value.discard.push(c)
  last.value = { card: c, how }
}
function foretellTop() {
  snap()
  note.value = ''
  const c = drawOne()
  if (!c) return
  s.value.discard.push(c)
  last.value = { card: c, how: 'Foretold from the top of the deck' }
}
function reset() {
  snap()
  props.track.seer = { deck: shuffle([...RANKS]), hand: [], discard: [] }
  last.value = null
  note.value = 'New deck of 13, shuffled.'
}
const selected = ref(null)
</script>

<template>
  <section class="card noprint seer">
    <h3>Wheel of Fate</h3>
    <div class="row gap wrap small seer-counts">
      <span>Deck <b>{{ s.deck.length }}</b></span>
      <span>Hand <b :class="{ warn: s.hand.length > 7 }">{{ s.hand.length }}</b> / 7</span>
      <span>Discard <b>{{ s.discard.length }}</b></span>
    </div>
    <div class="row gap wrap seer-actions">
      <button class="small" title="At the start of any combat, draw up to 5 cards if you have fewer" @click="startCombat">Start of combat: draw to 5</button>
      <button class="small" title="Skein: draw at the start of your turn, and again at the end if you didn't attack" @click="draw(1)">Draw 1</button>
      <button v-if="!s.hand.length" class="small" title="With no cards in hand, Foretell uses the top card of your deck" @click="foretellTop">Foretell from the top</button>
      <button class="small ghost" :disabled="!undoSnap" @click="undo">Undo</button>
    </div>
    <p v-if="s.hand.length > 7" class="small warn">Over the hand limit: discard down to 7 at the end of your turn.</p>
    <p v-if="note" class="small muted">{{ note }}</p>

    <div class="seer-hand">
      <button
        v-for="(card, i) in s.hand"
        :key="card"
        class="pcard"
        :class="{ sel: selected === card }"
        :aria-label="card + ', ' + (WHEEL[card]?.name || '')"
        @click="selected = selected === card ? null : card"
      >
        <span class="pc-rank">{{ card }}</span>
        <span class="pc-name">{{ WHEEL[card]?.name }}</span>
      </button>
      <p v-if="!s.hand.length" class="small muted">No cards in hand.</p>
    </div>
    <div v-if="selected && s.hand.includes(selected)" class="seer-sel">
      <p class="small"><b>{{ selected }} · {{ WHEEL[selected]?.name }}:</b> <KText :text="WHEEL[selected]?.text || ''" inline /></p>
      <div class="row gap wrap">
        <button class="small" @click="discard(s.hand.indexOf(selected), 'Foretell'); selected = null">Foretell with it</button>
        <button class="small ghost" title="Bend Fate, hand limit, or any other discard" @click="discard(s.hand.indexOf(selected), 'Discarded'); selected = null">Just discard</button>
      </div>
    </div>
    <p v-if="last" class="small seer-last">
      <b>{{ last.how }}: {{ last.card }} · {{ WHEEL[last.card]?.name }}</b>
      <template v-if="last.how !== 'Discarded'"> · <KText :text="WHEEL[last.card]?.text || ''" inline /></template>
    </p>

    <details class="book-inline">
      <summary>The Great Wheel</summary>
      <dl class="facts small">
        <template v-for="r in RANKS" :key="r"><dt>{{ r }} · {{ WHEEL[r]?.name }}</dt><dd><KText :text="WHEEL[r]?.text || ''" inline /></dd></template>
      </dl>
      <p class="small muted">Bend Fate: after you gamble, discard any number of cards to roll an extra die per card and pick any result.</p>
      <button class="tiny ghost danger" @click="reset">Reset to a fresh deck</button>
    </details>
  </section>
</template>
