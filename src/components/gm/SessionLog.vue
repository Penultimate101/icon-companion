<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { gm, links, session, log, keepForLater, takeBack, canTakeBack, assignRoll } from '../../lib/gm/store.js'
import { OUTCOMES } from '../../lib/gm/rolls.js'
import { describe, outcomeLabel } from '../../lib/gm/recap.js'

const STATUS = { sending: 'Sending', sent: 'On Discord', partly: 'Partly sent', failed: 'Not sent', removed: 'Taken back', unknown: 'Check Discord' }

// With several channels, say which one it went to.
const statusOf = ({ status, channel }) => (status === 'sent' && channel && links.channels.length > 1 ? `In ${channel}` : STATUS[status])

const add = reactive({ who: '', text: '', keep: false, chat: false })
const list = ref(null)
const showChat = ref(true)
const hasChat = computed(() => session().log.some((e) => e.kind === 'line'))
const entries = computed(() => (showChat.value ? session().log : session().log.filter((e) => e.kind !== 'line')))

function submit() {
  const text = add.text.trim()
  if (!text) return
  const who = add.who.trim()
  if (add.chat) log('chat', { text })
  else log(who ? 'said' : 'note', who ? { who, text } : { text })
  if (add.keep && !add.chat) keepForLater({ who, text })
  Object.assign(add, { who: '', text: '', keep: false, chat: false })
}
function keep(entry) {
  keepForLater({ who: entry.who || '', text: entry.text || describe(entry) })
}
const isKept = (entry) => gm.later.some((l) => l.session === gm.current && l.text === (entry.text || describe(entry)))
function remove(entry) {
  const log = session().log
  log.splice(log.indexOf(entry), 1)
}
const setResult = (person, id) => (person.result = person.result === id ? null : id)

const time = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

// New lines land at the bottom, like a chat.
watch(
  () => [gm.current, entries.value.length],
  async () => {
    await nextTick()
    if (list.value) list.value.scrollTop = list.value.scrollHeight
  },
  { immediate: true },
)
</script>

<template>
  <section class="card">
    <div class="row gap">
      <h2 class="grow">Session log</h2>
      <label v-if="hasChat" class="inline small"><input v-model="showChat" type="checkbox" /> Show chat</label>
    </div>
    <ol v-if="entries.length" ref="list" class="gm-log" tabindex="0" aria-label="Session log">
      <li v-for="e in entries" :key="e.id" :class="[`gm-log-${e.kind}`, { gone: e.discord?.status === 'removed' }]">
        <time class="tiny muted">{{ time(e.at) }}</time>
        <div class="grow">
          <template v-if="e.kind === 'roll'">
            <b>{{ e.action }}</b> <span class="muted">{{ e.roll === 'fortune' ? 'fortune roll' : `${e.risk}, ${e.effect} effect` }}</span>
            <div v-if="e.stakes">{{ e.stakes }}</div>
            <div v-for="p in e.people" :key="p.name" class="row gap wrap gm-result">
              <span>{{ p.name }}</span>
              <button v-for="o in OUTCOMES[e.roll]" :key="o.id" class="tiny" :class="{ active: p.result === o.id }" :title="o.label" :aria-pressed="p.result === o.id" @click="setResult(p, o.id)">{{ o.dice }}</button>
              <b v-if="p.result">{{ outcomeLabel(e.roll, p.result) }}</b>
              <span v-if="p.dice" class="small muted">{{ p.dice.join(', ') }}</span>
            </div>
            <div v-for="l in e.loose" :key="l.user + l.dice.join()" class="row gap wrap gm-result">
              <span>{{ l.who }} rolled {{ l.dice.join(', ') }}. For:</span>
              <button v-for="p in e.people.filter((x) => !x.result)" :key="p.name" class="tiny" @click="assignRoll(e, l, p)">{{ p.name }}</button>
              <button class="tiny ghost" aria-label="Ignore this roll" @click="e.loose.splice(e.loose.indexOf(l), 1)">×</button>
            </div>
          </template>
          <template v-else-if="e.kind === 'clock'">
            <span class="muted">{{ e.name }}: {{ e.from }} to {{ e.to }} of {{ e.len }}</span> <b v-if="e.to >= e.len" class="error">Full</b>
          </template>
          <details v-else-if="e.kind === 'chat'"><summary>Discord chat, {{ e.text.split('\n').length }} lines</summary><div class="pre">{{ e.text }}</div></details>
          <template v-else>
            <b v-if="e.who">{{ e.who }}: </b><b v-if="e.title" class="gm-title">{{ e.title }}</b><span class="pre">{{ e.text }}</span>
          </template>
          <div v-if="e.discord && e.discord.why" class="small error">{{ e.discord.why }}</div>
        </div>
        <span v-if="e.discord" class="tiny muted">{{ statusOf(e.discord) }}</span>
        <span class="gm-log-tools">
          <button v-if="canTakeBack(e)" class="tiny" title="Delete it from Discord" @click="takeBack(e)">Take back</button>
          <button v-if="['post', 'note', 'said', 'line'].includes(e.kind)" class="tiny" :disabled="isKept(e)" @click="keep(e)">{{ isKept(e) ? 'Kept' : 'Keep' }}</button>
          <button v-if="!canTakeBack(e)" class="tiny ghost" title="Remove from the log" aria-label="Remove from the log" @click="remove(e)">×</button>
        </span>
      </li>
    </ol>
    <p v-else class="small muted">Posts, rolls and clock ticks show up here by themselves. Add what the players do below.</p>
    <form class="gm-add" @submit.prevent="submit">
      <div class="row gap">
        <input v-if="!add.chat" v-model="add.who" class="gm-short" list="gm-names" placeholder="Who (optional)" aria-label="Who said it" />
        <input v-if="!add.chat" v-model="add.text" class="grow" placeholder="A note, or a line someone said" aria-label="A note, or a line someone said" />
        <textarea v-else v-model="add.text" class="grow" placeholder="Copy messages in Discord and paste them here" aria-label="Discord chat"></textarea>
        <button>Add</button>
      </div>
      <datalist id="gm-names"><option v-for="c in gm.cast" :key="c.id" :value="c.name" /><option v-for="n in gm.players" :key="n" :value="n" /></datalist>
      <div class="row gap wrap small">
        <label v-if="!add.chat" class="inline"><input v-model="add.keep" type="checkbox" /> Keep for a pay-off later</label>
        <label class="inline"><input v-model="add.chat" type="checkbox" /> Paste Discord chat</label>
      </div>
    </form>
  </section>
</template>
