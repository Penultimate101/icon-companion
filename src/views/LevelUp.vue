<script setup>
import { computed, ref } from 'vue'
import KText from '../components/KText.vue'
import AbilityCard from '../components/AbilityCard.vue'
import { BONDS, JOBS, CLASSES, powerSummary, firstSentence } from '../lib/data.js'
import { getCharacter, actionRatings, bondOf, touch } from '../lib/store.js'
import { ACTIONS } from '../data/rules.js'
import RichText from '../components/RichText.vue'
import { RELICS, RELIC_COLOURS, RANKS, DUST_FOR_NEXT, relicByName, colourOf } from '../lib/relics.js'
import {
  LEVELS, ADVANCE_RULES, chapterOf, ownedJobs, activeJobName, apTotal, apSpent, masteryTotal, masterySpent,
  jobSlots, powersAllowed, powersHeld, actionImprovesAllowed, actionImprovesSpent, learnable, loadoutCheck,
  abilityByName, unspent, bondPowerByKey,
} from '../lib/advance.js'

const props = defineProps({ id: String })
const c = computed(() => getCharacter(props.id))
const bond = computed(() => c.value && bondOf(c.value))
const ratings = computed(() => (c.value ? actionRatings(c.value) : {}))
const chapter = computed(() => chapterOf(c.value?.level))
const left = computed(() => (c.value ? unspent(c.value) : {}))
const peek = ref(null) // ability name shown in the panel
const peekTopic = ref('xp')
const classColor = (cls) => CLASSES.find((k) => k.name === cls)?.color

function setLevel(n) {
  c.value.level = Math.max(0, Math.min(12, n))
  touch(c.value)
}

// ---- jobs ----
const owned = computed(() => ownedJobs(c.value))
const canAddJob = computed(() => jobSlots(c.value) > owned.value.length)
const addClass = ref(null)
function addJob(name) {
  if (!canAddJob.value || owned.value.includes(name)) return
  c.value.extraJobs.push(name)
  addClass.value = null
}
function dropJob(name) {
  const i = c.value.extraJobs.indexOf(name)
  if (i < 0) return
  c.value.extraJobs.splice(i, 1)
  // forget abilities that only that job taught
  const job = JOBS.find((j) => j.name === name)
  const names = new Set(job.abilities.map((a) => a.name))
  c.value.abilities = c.value.abilities.filter((n) => !names.has(n))
  for (const n of names) delete c.value.talents[n]
  c.value.masteries = c.value.masteries.filter((n) => !names.has(n))
  c.value.loadout = c.value.loadout.filter((n) => !names.has(n))
  if (c.value.activeJob === name) c.value.activeJob = null
}

// ---- story side ----
const ownPowers = computed(() => (bond.value ? bond.value.powers : []))
function hasPower(name) {
  return c.value.power === name || c.value.extraPowers.includes(name)
}
function togglePower(p) {
  if (p.name === c.value.power) return
  const l = c.value.extraPowers
  const i = l.indexOf(p.name)
  if (i >= 0) {
    l.splice(i, 1)
    if (p.gambit) c.value.gambitPower = null
  } else if (powersHeld(c.value) < powersAllowed(c.value) && (!p.gambit || powersHeld(c.value) >= 4)) l.push(p.name)
}
const hasGambit = computed(() => ownPowers.value.some((p) => p.gambit && hasPower(p.name)))
const gambitBond = ref(null)
const gambitPick = computed(() => bondPowerByKey(c.value.gambitPower))
// Ratings cap at 4, and only one action can ever reach 4.
function canRaise(a) {
  const r = ratings.value[a] || 0
  if (r >= 4) return false
  if (r === 3) return !Object.entries(ratings.value).some(([k, v]) => k !== a && v >= 4)
  return true
}
function improve(a, d) {
  const cur = c.value.dotsAdv[a] || 0
  if (d > 0 && (actionImprovesSpent(c.value) >= actionImprovesAllowed(c.value) || !canRaise(a))) return
  if (d < 0 && cur <= 0) return
  c.value.dotsAdv[a] = cur + d
  if (!c.value.dotsAdv[a]) delete c.value.dotsAdv[a]
}

// ---- abilities ----
const groups = computed(() => learnable(c.value))
function allOf(job) {
  return job.abilities
}
function knows(name) {
  return c.value.abilities.includes(name)
}
function learn(name) {
  if (knows(name)) {
    c.value.abilities = c.value.abilities.filter((n) => n !== name)
    delete c.value.talents[name]
    c.value.masteries = c.value.masteries.filter((n) => n !== name)
    c.value.loadout = c.value.loadout.filter((n) => n !== name)
  } else if (left.value.ap > 0) c.value.abilities.push(name)
}
function setTalent(name, t) {
  if (c.value.talents[name] === t) delete c.value.talents[name]
  else if (c.value.talents[name] || left.value.ap > 0) c.value.talents[name] = t
}
function toggleMastery(name) {
  const l = c.value.masteries
  const i = l.indexOf(name)
  if (i >= 0) l.splice(i, 1)
  else if (left.value.mastery > 0) l.push(name)
}
const loadout = computed(() => loadoutCheck(c.value))
function toggleLoadout(name) {
  const l = c.value.loadout
  const i = l.indexOf(name)
  if (i >= 0) l.splice(i, 1)
  else if (l.length < 6) l.push(name)
}
const relicSlots = computed(() => {
  const n = LEVELS.filter((l) => l.relic && l.level <= c.value.level).length
  while (c.value.relics.length < n) c.value.relics.push({ name: '', notes: '', rank: 1, dust: 0 })
  return c.value.relics.slice(0, n)
})
const peekRelic = ref(null) // relic name shown in the panel
const relicsByColour = RELIC_COLOURS.map((c) => ({ ...c, relics: RELICS.filter((r) => r.colour === c.key) }))
const takenRelics = computed(() => c.value.relics.map((r) => r.name).filter(Boolean))
function infuse(r) {
  const need = DUST_FOR_NEXT[r.rank]
  if (!need) return
  r.dust = (r.dust || 0) + 1
  if (r.dust >= need) { r.rank += 1; r.dust = 0 }
}
const shownRelic = computed(() => relicByName(peekRelic.value))
const peekAbility = computed(() => (peek.value ? abilityByName(peek.value) : null))
</script>

<template>
  <div v-if="!c" class="muted">That character isn't in this browser. <router-link to="/">Back to characters</router-link></div>
  <template v-else>
    <div class="sheet-head">
      <div>
        <h1>Level up: {{ c.name || 'Unnamed character' }}</h1>
        <div class="meta">{{ bond?.name || 'No bond' }} · {{ owned.join(', ') || 'No job' }} · Level {{ c.level }} · Chapter {{ ['', 'I', 'II', 'III'][chapter] }}</div>
      </div>
      <div class="row gap">
        <router-link class="button ghost" :to="`/sheet/${c.id}`">Sheet</router-link>
        <router-link class="button ghost" :to="`/build/${c.id}`">Edit basics</router-link>
      </div>
    </div>

    <div class="budget">
      <span class="chip" :class="{ left: left.ap > 0, over: left.ap < 0 }">ap {{ apSpent(c) }} / {{ apTotal(c) }}</span>
      <span class="chip" :class="{ left: left.mastery > 0, over: left.mastery < 0 }">mastery {{ masterySpent(c) }} / {{ masteryTotal(c) }}</span>
      <span class="chip" :class="{ left: left.powers > 0, over: left.powers < 0 }">bond powers {{ powersHeld(c) }} / {{ powersAllowed(c) }}</span>
      <span class="chip" :class="{ left: left.actions > 0, over: left.actions < 0 }">action improvements {{ actionImprovesSpent(c) }} / {{ actionImprovesAllowed(c) }}</span>
      <span class="chip" :class="{ left: left.jobs > 0, over: left.jobs < 0 }">jobs {{ owned.length }} / {{ jobSlots(c) }}</span>
      <span v-if="left.choices" class="chip left">{{ left.choices }} level 4/8 choice{{ left.choices > 1 ? 's' : '' }} to make</span>
    </div>

    <div class="two-col">
      <section class="choice">
        <!-- LEVEL AND XP -->
        <div class="card section-card" @pointerenter="$event.pointerType === 'mouse' && (peekTopic = 'xp', peek = null)">
          <h2>Level and xp</h2>
          <div class="row gap wrap">
            <button class="small" :disabled="c.level <= 0" @click="setLevel(c.level - 1)">−</button>
            <b>Level {{ c.level }}</b>
            <button class="small" :disabled="c.level >= 12" @click="setLevel(c.level + 1)">+</button>
            <span class="muted small">Chapter {{ ['', 'I', 'II', 'III'][chapter] }}</span>
            <label class="inline small">xp <input v-model.number="c.xp" type="number" min="0" max="15" class="num" /> / 15</label>
          </div>
          <p v-if="c.xp >= 15" class="warn small">15 xp: clear the bar and take a level up at the end of an interlude or session.</p>
          <p v-else-if="c.level >= 1 && c.xp >= 7" class="small">7 xp or more: you have earned this level's bonus ap (counted in the table's total).</p>
          <table class="tbl level-table">
            <tr><th>Lvl</th><th>Ch</th><th>Tactical</th><th>Narrative</th><th>Total ap</th></tr>
            <tr v-for="l in LEVELS" :key="l.level" :class="{ current: l.level === c.level, future: l.level > c.level }">
              <td>{{ l.level }}</td><td>{{ l.chapter }}</td><td>{{ l.combat }}</td><td>{{ l.narrativeText }}</td><td>{{ l.ap }}</td>
            </tr>
          </table>
          <p class="small muted">Total ap does not include the +2 ap from taking a new job.</p>
        </div>

        <!-- LEVEL 4 / 8 CHOICES -->
        <div v-if="c.level >= 4" class="card section-card" @pointerenter="$event.pointerType === 'mouse' && (peekTopic = 'jobs', peek = null)">
          <h2>Level 4 and 8 choices</h2>
          <div v-for="L in [4, 8].filter((x) => c.level >= x)" :key="L" class="trait">
            <b>Level {{ L }}</b>
            <div class="row gap wrap small">
              Tactical:
              <button class="small" :class="{ active: c.jobChoice[L] === 'new' }" @click="c.jobChoice[L] = 'new'">New job, +2 ap</button>
              <button class="small" :class="{ active: c.jobChoice[L] === 'same' }" @click="c.jobChoice[L] = 'same'">Stay focused, +1 mastery</button>
            </div>
            <div class="row gap wrap small" style="margin-top: 0.3rem">
              Narrative:
              <button class="small" :class="{ active: c.bondChoice[L] === 'actions' }" @click="c.bondChoice[L] = 'actions'">Improve two actions</button>
              <button class="small" :class="{ active: c.bondChoice[L] === 'power' }" @click="c.bondChoice[L] = 'power'">Gain a bond power</button>
            </div>
          </div>
        </div>

        <!-- JOBS -->
        <div class="card section-card" @pointerenter="$event.pointerType === 'mouse' && (peekTopic = 'loadout', peek = null)">
          <h2>Jobs</h2>
          <p class="small">Your primary job sets your HP, defense, speed, traits and limit break on an expedition.</p>
          <div class="row gap wrap">
            <button
              v-for="j in owned"
              :key="j"
              class="small"
              :class="{ active: activeJobName(c) === j }"
              :style="{ borderColor: classColor(JOBS.find((x) => x.name === j)?.class) }"
              @click="c.activeJob = j"
            >
              {{ j }}{{ activeJobName(c) === j ? ' (primary)' : '' }}
            </button>
          </div>
          <div v-for="j in c.extraJobs" :key="'d' + j" class="small" style="margin-top: 0.3rem">
            <button class="tiny ghost danger" @click="dropJob(j)">Remove {{ j }}</button>
          </div>
          <template v-if="canAddJob">
            <h3>Add a job</h3>
            <div class="row gap wrap">
              <button v-for="k in CLASSES" :key="k.name" class="small" :class="{ active: addClass === k.name }" :style="{ borderColor: k.color }" @click="addClass = k.name">{{ k.name }}</button>
            </div>
            <div v-if="addClass" class="grid cards2" style="margin-top: 0.5rem">
              <div v-for="j in JOBS.filter((x) => x.class === addClass && !owned.includes(x.name))" :key="j.name" class="card pick" :style="{ borderTopColor: classColor(addClass) }" @click="addJob(j.name)">
                <div class="card-title">{{ j.name }}</div>
                <p class="small">{{ firstSentence(j.playstyle) }}</p>
              </div>
            </div>
          </template>
        </div>

        <!-- STORY SIDE -->
        <div v-if="bond" class="card section-card" @pointerenter="$event.pointerType === 'mouse' && (peekTopic = 'actions', peek = null)">
          <h2>Narrative: {{ bond.name }}</h2>
          <h3>Bond powers</h3>
          <div v-for="p in ownPowers" :key="p.name" class="row-card card" :class="{ selected: hasPower(p.name) }">
            <div class="grow">
              <b>{{ p.name }}</b>
              <span v-if="p.per_session" class="badge">{{ p.per_session }}/session</span>
              <span v-if="p.gambit" class="badge">needs 4 powers</span>
              <span v-if="p.name === c.power" class="badge">level 0</span>
              <div class="small">{{ powerSummary(bond.id, p.name) || firstSentence(p.text) }}</div>
            </div>
            <button
              v-if="p.name !== c.power"
              class="small"
              :disabled="!hasPower(p.name) && (left.powers <= 0 || (p.gambit && powersHeld(c) < 4))"
              @click="togglePower(p)"
            >
              {{ hasPower(p.name) ? 'Remove' : 'Take' }}
            </button>
          </div>
          <template v-if="hasGambit">
            <h3>Gambit: a power from another bond</h3>
            <p v-if="gambitPick" class="small taken"><b>{{ gambitPick.bond.name }}: {{ gambitPick.power?.name }}</b> <button class="tiny ghost" @click="c.gambitPower = null">Change</button></p>
            <template v-else>
              <select v-model="gambitBond">
                <option :value="null">Choose a bond</option>
                <option v-for="b in BONDS.filter((x) => x.id !== bond.id)" :key="b.id" :value="b.id">{{ b.name }}</option>
              </select>
              <div v-if="gambitBond" class="small">
                <div v-for="p in BONDS.find((b) => b.id === gambitBond).powers.filter((x) => !x.gambit)" :key="p.name" class="row-card card">
                  <div class="grow"><b>{{ p.name }}</b><div>{{ powerSummary(gambitBond, p.name) || firstSentence(p.text) }}</div></div>
                  <button class="small" @click="c.gambitPower = gambitBond + ':' + p.name">Take</button>
                </div>
              </div>
            </template>
          </template>
          <h3>Action improvements</h3>
          <div class="dot-rows">
            <div v-for="a in ACTIONS" :key="a.name" class="dot-row">
              <div class="dot-name"><b>{{ a.name }}</b></div>
              <div class="dots"><span v-for="n in 4" :key="n" class="dot" :class="{ on: n <= (ratings[a.name] || 0) }"></span></div>
              <div class="dot-buttons">
                <button class="small" :disabled="!c.dotsAdv[a.name]" @click="improve(a.name, -1)">−</button>
                <button class="small" :disabled="left.actions <= 0 || !canRaise(a.name)" @click="improve(a.name, 1)">+</button>
              </div>
              <div class="small odds">{{ c.dotsAdv[a.name] ? '+' + c.dotsAdv[a.name] + ' since level 0' : '' }}</div>
            </div>
          </div>
        </div>

        <!-- ABILITIES -->
        <div v-for="g in groups" :key="g.job.name" class="card section-card" :style="{ borderTopColor: classColor(g.job.class) }">
          <h2 :style="{ '--cc': classColor(g.job.class) }" data-cc>{{ g.job.name }} abilities</h2>
          <template v-for="tier in [1, 2, 3]" :key="tier">
            <h3>Chapter {{ ['', 'I', 'II', 'III'][tier] }}<span v-if="tier > chapter" class="muted small"> · unlocks in chapter {{ tier }}</span></h3>
            <div
              v-for="a in allOf(g.job).filter((x) => x.chapter === tier)"
              :key="a.name"
              :class="{ locked: tier > chapter && !knows(a.name), 'pick-wrap': true, selected: knows(a.name) }"
              @pointerenter="$event.pointerType === 'mouse' && (peek = a.name)"
            >
              <AbilityCard :ability="a" :job="g.job" :color="classColor(g.job.class)" :talent="c.talents[a.name] || 0" :mastered="c.masteries.includes(a.name)" :show-talents="true">
                <div class="ability-actions">
                  <button class="small" :class="{ primary: !knows(a.name) }" :disabled="!knows(a.name) && (tier > chapter || left.ap <= 0)" @click="learn(a.name)">
                    {{ knows(a.name) ? 'Forget' : 'Learn (1 ap)' }}
                  </button>
                  <template v-if="knows(a.name)">
                    <button class="small" :class="{ active: c.talents[a.name] === 1 }" :disabled="!c.talents[a.name] && left.ap <= 0" @click="setTalent(a.name, 1)">Talent I</button>
                    <button class="small" :class="{ active: c.talents[a.name] === 2 }" :disabled="!c.talents[a.name] && left.ap <= 0" @click="setTalent(a.name, 2)">Talent II</button>
                    <button class="small" :class="{ active: c.masteries.includes(a.name) }" :disabled="!c.masteries.includes(a.name) && left.mastery <= 0" @click="toggleMastery(a.name)">Mastery</button>
                  </template>
                </div>
              </AbilityCard>
            </div>
          </template>
        </div>

        <!-- LOADOUT -->
        <div v-if="c.abilities.length" class="card section-card" @pointerenter="$event.pointerType === 'mouse' && (peekTopic = 'loadout', peek = null)">
          <h2>Expedition loadout</h2>
          <p class="small">
            {{ c.abilities.length <= 6 ? 'You know 6 or fewer abilities, so you take them all.' : 'You know more than 6 abilities: tick the 6 you take on this expedition.' }}
          </p>
          <div v-if="c.abilities.length > 6" class="row gap wrap">
            <button v-for="n in c.abilities" :key="n" class="small" :class="{ active: c.loadout.includes(n) }" @click="toggleLoadout(n)">{{ n }}</button>
          </div>
          <p v-for="p in loadout.problems" :key="p" class="warn small">{{ p }}</p>
          <p v-if="!loadout.problems.length" class="good small">Loadout is legal: {{ loadout.same }} of {{ loadout.list.length }} match your primary job's class.</p>
        </div>

        <!-- RELICS -->
        <div v-if="c.level >= 2" class="card section-card" @pointerenter="$event.pointerType === 'mouse' && (peekTopic = 'relics', peek = null)">
          <h2>Relics</h2>
          <div v-for="(r, i) in relicSlots" :key="i" class="relic-slot" :style="{ '--cc': colourOf(relicByName(r.name)?.colour) }" @pointerenter="$event.pointerType === 'mouse' && (peekRelic = r.name || null)">
            <div class="row gap wrap">
              <select v-model="r.name" class="grow" :aria-label="'Relic ' + (i + 1)" @change="peekRelic = r.name; r.rank = 1; r.dust = 0">
                <option value="">Choose a relic</option>
                <option v-if="r.name && !relicByName(r.name)" :value="r.name">{{ r.name }} (your own)</option>
                <optgroup v-for="g in relicsByColour" :key="g.key" :label="g.label + ' (' + g.colour + ')'">
                  <option v-for="x in g.relics" :key="x.name" :value="x.name" :disabled="takenRelics.includes(x.name) && x.name !== r.name">{{ x.name }}</option>
                </optgroup>
              </select>
              <label class="inline small">Level
                <select v-model.number="r.rank"><option v-for="k in RANKS" :key="k.value" :value="k.value">{{ k.label }}</option></select>
              </label>
              <label v-if="r.rank < 4" class="inline small">Dust
                <input v-model.number="r.dust" type="number" min="0" :max="DUST_FOR_NEXT[r.rank]" class="num tiny-num" />
                <span class="muted">/ {{ DUST_FOR_NEXT[r.rank] }}</span>
              </label>
              <button v-if="r.name && r.rank < 4" class="small ghost" title="Infuse 1 dust; the relic levels up when it reaches the cost" @click="infuse(r)">+1 dust</button>
            </div>
            <input v-model="r.notes" class="full small" placeholder="What it is: the gear it lives in, how it looks" />
          </div>
          <p class="small muted">Read every relic in the <router-link to="/compendium/relics">Compendium</router-link>.</p>
        </div>
      </section>

      <aside v-sticky-fit="(peekTopic === 'relics' && shownRelic?.name) || peekAbility?.ability.name" class="panel">
        <template v-if="peekTopic === 'relics' && shownRelic">
          <h3 :style="{ '--cc': colourOf(shownRelic.colour) }" data-cc>{{ shownRelic.name }}</h3>
          <p class="small muted"><i>{{ shownRelic.look }}</i> · p{{ shownRelic.page }}</p>
          <div v-for="(t, i) in shownRelic.tiers" :key="i" class="relic-tier"><span class="relic-rank">{{ ['I', 'II', 'III'][i] }}</span><RichText :text="t" /></div>
          <div class="relic-tier aspected"><span class="relic-rank">Aspected</span><RichText :text="shownRelic.aspected" /></div>
          <p class="small muted"><b>Aspect quest:</b> <RichText :text="shownRelic.quest" /></p>
          <p class="small">{{ ADVANCE_RULES.relics }}</p>
        </template>
        <template v-else-if="peekAbility">
          <h3>{{ peekAbility.ability.name }}</h3>
          <p class="small muted">{{ peekAbility.job.name }} · chapter {{ ['', 'I', 'II', 'III'][peekAbility.ability.chapter] }}</p>
          <AbilityCard :ability="peekAbility.ability" :job="peekAbility.job" :color="classColor(peekAbility.job.class)" :open="true" :key="peekAbility.ability.name" />
          <p class="small muted">{{ ADVANCE_RULES.ap }}</p>
        </template>
        <template v-else>
          <h3>How levelling works</h3>
          <p class="small" :class="{ taken: peekTopic === 'xp' }">{{ ADVANCE_RULES.xp }}</p>
          <p class="small">{{ ADVANCE_RULES.ap }}</p>
          <p class="small">{{ ADVANCE_RULES.mastery }}</p>
          <p class="small">{{ ADVANCE_RULES.chapter }}</p>
          <p class="small" :class="{ taken: peekTopic === 'jobs' }">{{ ADVANCE_RULES.jobs }}</p>
          <p class="small" :class="{ taken: peekTopic === 'loadout' }">{{ ADVANCE_RULES.loadout }}</p>
          <p class="small" :class="{ taken: peekTopic === 'actions' }">{{ ADVANCE_RULES.actions }}</p>
          <p class="small" :class="{ taken: peekTopic === 'relics' }">{{ ADVANCE_RULES.relics }}</p>
          <p class="small muted">{{ ADVANCE_RULES.refocus }}</p>
          <p class="small muted">Hover an ability to read it in full here.</p>
        </template>
      </aside>
    </div>
  </template>
</template>
