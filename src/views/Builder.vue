<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import KText from '../components/KText.vue'
import AbilityCard from '../components/AbilityCard.vue'
import { BONDS, JOBS, CLASSES, powerSummary, firstSentence, jobItemSummary } from '../lib/data.js'
import { getCharacter, actionRatings, dotsSpent, bondOf, jobOf, classOf, progress, touch } from '../lib/store.js'
import {
  ACTIONS, BOND_MODERN, CREATION, odds, AMBITIONS, POWER_TERMS, GEAR, STARTER_PICKS, HARDER_STARTS, XP_TRIGGERS,
} from '../data/rules.js'

const props = defineProps({ id: String, step: String })
const router = useRouter()
const c = computed(() => getCharacter(props.id))

const STEPS = [
  { key: 'concept', label: 'Concept' },
  { key: 'bond', label: 'Bond' },
  { key: 'action', label: 'Bond action' },
  { key: 'power', label: 'Power' },
  { key: 'dots', label: 'Four dots' },
  { key: 'job', label: 'Class and job' },
  { key: 'abilities', label: 'Two abilities' },
  { key: 'gear', label: 'Gear' },
  { key: 'ambitions', label: 'Ambitions' },
  { key: 'review', label: 'Review' },
]
const step = computed(() => (STEPS.some((s) => s.key === props.step) ? props.step : 'concept'))
const stepIndex = computed(() => STEPS.findIndex((s) => s.key === step.value))
function go(key) {
  router.push(`/build/${props.id}/${key}`)
}
function next() {
  const n = STEPS[stepIndex.value + 1]
  if (n) go(n.key)
}
function prev() {
  const p = STEPS[stepIndex.value - 1]
  if (p) go(p.key)
}
watch(c, (v) => v && touch(v), { deep: true })

const bond = computed(() => (c.value ? bondOf(c.value) : null))
const job = computed(() => (c.value ? jobOf(c.value) : null))
const cls = computed(() => (c.value ? classOf(c.value) : null))
const ratings = computed(() => (c.value ? actionRatings(c.value) : {}))
const pct = (x) => Math.round(x * 100) + '%'
const doneMap = computed(() => (c.value ? progress(c.value).steps : {}))

// ---- the "looking at" item drives the info panel ----
const peekBond = ref(null)
const peekPower = ref(null)
const peekClass = ref(null)
const peekJob = ref(null)
const shownBond = computed(() => BONDS.find((b) => b.id === (peekBond.value || c.value?.bond)) || null)
const shownClass = computed(
  () => CLASSES.find((k) => k.name === (peekClass.value || job.value?.class)) || null,
)
const shownJob = computed(() => JOBS.find((j) => j.name === (peekJob.value || c.value?.job)) || null)

// ---- bond ----
function chooseBond(b) {
  if (c.value.bond !== b.id) {
    c.value.bond = b.id
    c.value.bondAction = null
    c.value.power = null
    c.value.kits = []
  }
  peekBond.value = null
}
const levelPowers = computed(() => (bond.value ? bond.value.powers.filter((p) => !p.gambit) : []))
function pSummary(p) {
  return powerSummary(bond.value.id, p.name) || firstSentence(p.text)
}
const powerFilter = ref('all')
const filteredPowers = computed(() =>
  levelPowers.value.filter((p) =>
    powerFilter.value === 'all' ? true : powerFilter.value === 'limited' ? !!p.per_session : !p.per_session,
  ),
)
const shownPower = computed(
  () => levelPowers.value.find((p) => p.name === (peekPower.value || c.value?.power)) || null,
)

// ---- dots ----
const remaining = computed(() => CREATION.dotsTotal - dotsSpent(c.value || { dots: {} }))
function addDot(a) {
  if (remaining.value <= 0 || (ratings.value[a] || 0) >= CREATION.maxAtLevel0) return
  c.value.dots[a] = (c.value.dots[a] || 0) + 1
}
function removeDot(a) {
  if (!c.value.dots[a]) return
  c.value.dots[a]--
  if (!c.value.dots[a]) delete c.value.dots[a]
}

// ---- job ----
function chooseJob(j) {
  if (c.value.job !== j.name) {
    c.value.job = j.name
    c.value.abilities = []
  }
  peekJob.value = null
}
const jobsOfClass = computed(() => JOBS.filter((j) => j.class === shownClass.value?.name))
const tier1 = computed(() => (job.value ? job.value.abilities.filter((a) => a.chapter === 1) : []))
function toggleAbility(name) {
  const list = c.value.abilities
  const i = list.indexOf(name)
  if (i >= 0) list.splice(i, 1)
  else if (list.length < 2) list.push(name)
}
const classColor = (name) => CLASSES.find((k) => k.name === name)?.color

// ---- gear ----
function toggleKit(name) {
  const i = c.value.kits.indexOf(name)
  if (i >= 0) c.value.kits.splice(i, 1)
  else c.value.kits = [name]
}

// ---- ambitions ----
const ambitionDraft = ref({ name: '', len: 4 })
const freeLengths = computed(() =>
  AMBITIONS.lengths.filter((l) => !(c.value?.ambitions || []).some((a) => a.len === l.len)),
)
function addAmbition() {
  if (!ambitionDraft.value.name.trim()) return
  c.value.ambitions.push({ name: ambitionDraft.value.name.trim(), len: ambitionDraft.value.len, value: 0 })
  ambitionDraft.value = { name: '', len: freeLengths.value[0]?.len || 4 }
}

const missing = computed(() =>
  STEPS.filter((s) => s.key in doneMap.value && !doneMap.value[s.key]).map((s) => s.label),
)
</script>

<template>
  <div v-if="!c" class="muted">That character isn't in this browser. <router-link to="/">Back to characters</router-link></div>
  <div v-else class="builder">
    <ol class="stepper">
      <li v-for="(s, i) in STEPS" :key="s.key" :class="{ active: s.key === step, done: doneMap[s.key] }" @click="go(s.key)">
        <span class="num">{{ doneMap[s.key] ? '✓' : i + 1 }}</span>{{ s.label }}
      </li>
    </ol>

    <div class="two-col">
      <!-- ============ LEFT: the choice ============ -->
      <section class="choice">
        <!-- CONCEPT -->
        <template v-if="step === 'concept'">
          <h2>Who are you?</h2>
          <p class="lead">Start with a one-line idea. The rest of the builder will help you match it to a bond and a job.</p>
          <label>Name <input v-model="c.name" placeholder="What people call you" /></label>
          <label>Pronouns <input v-model="c.pronouns" placeholder="Optional" /></label>
          <label>Concept <input v-model="c.concept" placeholder="e.g. Ex-paramedic who can hear the dead" /></label>
          <label
            >Background
            <textarea v-model="c.background" rows="3" placeholder="Where you come from: family, community, upbringing. One of your four free dots will reflect this."></textarea>
          </label>
          <label>Look <input v-model="c.look" placeholder="Optional: what people notice first" /></label>
        </template>

        <!-- BOND -->
        <template v-if="step === 'bond'">
          <h2>Choose a bond</h2>
          <p class="lead">
            Your bond is who you are in the story. Hover or tap a bond to read it in full on the right, then press
            Choose. Pick the one that sounds like your character; every bond is equally simple to play.
          </p>
          <div class="grid cards2">
            <div
              v-for="b in BONDS"
              :key="b.id"
              class="card pick"
              :class="{ selected: c.bond === b.id, peek: peekBond === b.id }"
              @mouseenter="peekBond = b.id"
              @click="peekBond = b.id"
            >
              <div class="card-title">{{ b.name.replace('The ', '') }}</div>
              <div class="meta">+2 {{ b.actions.join(' or ') }}</div>
              <p class="small">{{ BOND_MODERN[b.id] }}</p>
              <button class="small" :class="{ primary: c.bond !== b.id }" @click.stop="chooseBond(b)">
                {{ c.bond === b.id ? 'Chosen' : 'Choose' }}
              </button>
            </div>
          </div>
        </template>

        <!-- BOND ACTION -->
        <template v-if="step === 'action'">
          <h2>Your bond's starting action</h2>
          <p v-if="!bond" class="warn">Choose a bond first.</p>
          <template v-else>
            <p class="lead">
              {{ bond.name }} starts with <b>2 dots</b> in one of two story actions. Each dot is one die when you roll
              that action. Pick the one your character leans on most.
            </p>
            <div class="grid cards2">
              <div
                v-for="a in bond.actions"
                :key="a"
                class="card pick"
                :class="{ selected: c.bondAction === a }"
                @click="c.bondAction = a"
              >
                <div class="card-title">{{ a }}</div>
                <p>{{ ACTIONS.find((x) => x.name === a).text }}</p>
                <p class="small muted">
                  With 2 dice: {{ pct(odds(2).partial) }} chance of at least a partial success, {{ pct(odds(2).clean) }} of a
                  clean one.
                </p>
              </div>
            </div>
          </template>
        </template>

        <!-- POWER -->
        <template v-if="step === 'power'">
          <h2>Choose one power</h2>
          <p v-if="!bond" class="warn">Choose a bond first.</p>
          <template v-else>
            <p class="lead">Powers are what make your bond special in the story. You get one now and more as you level.</p>
            <div class="row gap filters">
              <button class="small" :class="{ active: powerFilter === 'all' }" @click="powerFilter = 'all'">All</button>
              <button class="small" :class="{ active: powerFilter === 'always' }" @click="powerFilter = 'always'">Always on</button>
              <button class="small" :class="{ active: powerFilter === 'limited' }" @click="powerFilter = 'limited'">Limited uses</button>
            </div>
            <div
              v-for="p in filteredPowers"
              :key="p.name"
              class="card pick row-card"
              :class="{ selected: c.power === p.name, peek: peekPower === p.name }"
              @mouseenter="peekPower = p.name"
              @click="peekPower = p.name"
            >
              <div class="grow">
                <div class="card-title">
                  {{ p.name }} <span v-if="p.per_session" class="badge">{{ p.per_session }}/session</span>
                </div>
                <p class="small"><KText :text="pSummary(p)" /></p>
              </div>
              <button class="small" :class="{ primary: c.power !== p.name }" @click.stop="c.power = p.name">
                {{ c.power === p.name ? 'Chosen' : 'Choose' }}
              </button>
            </div>
          </template>
        </template>

        <!-- DOTS -->
        <template v-if="step === 'dots'">
          <h2>Spend four dots</h2>
          <p class="lead">
            Add <b>{{ remaining }}</b> more {{ remaining === 1 ? 'dot' : 'dots' }} to your story actions. No action can go above
            3 at level 0. Each dot is one die.
          </p>
          <div class="dot-rows">
            <div v-for="a in ACTIONS" :key="a.name" class="dot-row">
              <div class="dot-name">
                <b>{{ a.name }}</b>
                <span v-if="c.bondAction === a.name" class="badge">bond +2</span>
                <div class="small muted">{{ a.text }}</div>
              </div>
              <div class="dots">
                <span
                  v-for="n in 3"
                  :key="n"
                  class="dot"
                  :class="{ bond: c.bondAction === a.name && n <= 2, on: n <= (ratings[a.name] || 0) }"
                ></span>
              </div>
              <div class="dot-buttons">
                <button class="small" :disabled="!c.dots[a.name]" @click="removeDot(a.name)">−</button>
                <button class="small" :disabled="remaining <= 0 || (ratings[a.name] || 0) >= 3" @click="addDot(a.name)">+</button>
              </div>
              <div class="small odds">
                {{ ratings[a.name] || 0 }}d: {{ pct(odds(ratings[a.name] || 0).partial) }} / {{ pct(odds(ratings[a.name] || 0).clean) }}
              </div>
            </div>
          </div>
        </template>

        <!-- JOB -->
        <template v-if="step === 'job'">
          <h2>Choose a class, then a job</h2>
          <p class="lead">
            Your job is what you do in grid fights. Jobs sit in four classes, and the class sets your role and how
            complex you'll find it. {{ CREATION.jobVsBond }}
          </p>
          <div class="grid cards4">
            <div
              v-for="k in CLASSES"
              :key="k.name"
              class="card pick class-card"
              :style="{ borderTopColor: k.color }"
              :class="{ selected: shownClass?.name === k.name }"
              @click="peekClass = k.name; peekJob = null"
              @mouseenter="peekClass = k.name"
            >
              <div class="card-title" :style="{ color: k.color }">{{ k.name }}</div>
              <div class="meta">Complexity: {{ k.complexity }}</div>
              <p class="small">{{ k.tagline }}</p>
              <p class="small muted">HP {{ k.stats.hp }} · Def {{ k.stats.defense }} · {{ k.stats.die }}</p>
            </div>
          </div>
          <template v-if="shownClass">
            <h3 :style="{ color: shownClass.color }">{{ shownClass.name }} jobs</h3>
            <div
              v-for="j in jobsOfClass"
              :key="j.name"
              class="card pick row-card"
              :class="{ selected: c.job === j.name, peek: peekJob === j.name }"
              :style="{ borderLeftColor: shownClass.color }"
              @mouseenter="peekJob = j.name"
              @click="peekJob = j.name"
            >
              <div class="grow">
                <div class="card-title">
                  {{ j.name }}
                  <span v-if="STARTER_PICKS[j.name]" class="badge good">good first job</span>
                  <span v-if="HARDER_STARTS[j.name]" class="badge hard">harder start</span>
                </div>
                <p class="small">{{ firstSentence(j.playstyle) }}</p>
              </div>
              <button class="small" :class="{ primary: c.job !== j.name }" @click.stop="chooseJob(j)">
                {{ c.job === j.name ? 'Chosen' : 'Choose' }}
              </button>
            </div>
          </template>
        </template>

        <!-- ABILITIES -->
        <template v-if="step === 'abilities'">
          <h2>Choose two abilities</h2>
          <p v-if="!job" class="warn">Choose a job first.</p>
          <template v-else>
            <p class="lead">
              Pick <b>{{ 2 - c.abilities.length }}</b> more from the {{ job.name }}'s tier I abilities. {{ CREATION.abilityTip }}
            </p>
            <div v-for="(a, i) in tier1" :key="a.name" class="pick-wrap" :class="{ selected: c.abilities.includes(a.name) }">
              <AbilityCard :ability="a" :job="job" :color="cls.color" :badge="i < 2 ? 'book tip' : ''" :show-talents="false" />
              <button
                class="small pick-btn"
                :class="{ primary: !c.abilities.includes(a.name) }"
                :disabled="!c.abilities.includes(a.name) && c.abilities.length >= 2"
                @click="toggleAbility(a.name)"
              >
                {{ c.abilities.includes(a.name) ? 'Chosen' : 'Choose' }}
              </button>
            </div>
          </template>
        </template>

        <!-- GEAR -->
        <template v-if="step === 'gear'">
          <h2>Gear</h2>
          <p v-for="(t, i) in GEAR.text" :key="i" :class="{ lead: i === 0 }">{{ t }}</p>
          <p class="small muted">{{ GEAR.reskin }}</p>
          <template v-if="bond">
            <p v-for="n in bond.gear_notes" :key="n" class="note">{{ n }}</p>
            <h3>{{ bond.name }} kits</h3>
            <p class="small muted">Optional: mark the kit you expect to bring most often. You choose again each job.</p>
            <div class="grid cards2">
              <div
                v-for="k in bond.kits"
                :key="k.name"
                class="card pick"
                :class="{ selected: c.kits.includes(k.name) }"
                @click="toggleKit(k.name)"
              >
                <div class="card-title">{{ k.name }}</div>
                <ul class="small tight">
                  <li v-for="it in k.items" :key="it">{{ it }}</li>
                </ul>
              </div>
            </div>
          </template>
          <p v-else class="warn">Choose a bond to see its kits.</p>
        </template>

        <!-- AMBITIONS -->
        <template v-if="step === 'ambitions'">
          <h2>Ambitions (optional)</h2>
          <p class="lead">{{ AMBITIONS.text }}</p>
          <table class="mini">
            <tr><th>Clock</th><th>Size</th><th>XP when cleared</th></tr>
            <tr v-for="l in AMBITIONS.lengths" :key="l.len"><td>{{ l.label }}</td><td>{{ l.len }} segments</td><td>{{ l.xp }}</td></tr>
          </table>
          <div v-for="(a, i) in c.ambitions" :key="i" class="card row-card">
            <div class="grow"><b>{{ a.name }}</b> <span class="muted small">({{ a.len }} segments)</span></div>
            <button class="small ghost danger" @click="c.ambitions.splice(i, 1)">Remove</button>
          </div>
          <div v-if="freeLengths.length" class="row gap wrap">
            <input v-model="ambitionDraft.name" placeholder="e.g. Find out who framed my brother" class="grow" @keyup.enter="addAmbition" />
            <select v-model.number="ambitionDraft.len">
              <option v-for="l in freeLengths" :key="l.len" :value="l.len">{{ l.label }} ({{ l.len }})</option>
            </select>
            <button @click="addAmbition">Add</button>
          </div>
          <p class="small muted">Your GM decides the final length of each ambition (p43).</p>
        </template>

        <!-- REVIEW -->
        <template v-if="step === 'review'">
          <h2>Review</h2>
          <p v-if="missing.length" class="warn">Still to do: {{ missing.join(', ') }}.</p>
          <p v-else class="good">Your level 0 character is complete.</p>
          <table class="mini">
            <tr><th>Name</th><td>{{ c.name || '—' }}</td></tr>
            <tr><th>Bond</th><td>{{ bond?.name || '—' }}<template v-if="c.power">, power: {{ c.power }}</template></td></tr>
            <tr>
              <th>Story actions</th>
              <td>{{ Object.entries(ratings).filter(([, n]) => n).map(([a, n]) => `${a} ${n}`).join(', ') || '—' }}</td>
            </tr>
            <tr><th>Job</th><td>{{ job ? `${job.name} (${job.class})` : '—' }}</td></tr>
            <tr><th>Abilities</th><td>{{ c.abilities.join(', ') || '—' }}</td></tr>
          </table>
          <h3>How you earn xp</h3>
          <ol class="small">
            <li v-for="t in XP_TRIGGERS" :key="t">{{ t }}</li>
          </ol>
          <router-link class="button primary" :to="`/sheet/${c.id}`">Open the character sheet</router-link>
        </template>

        <div class="row gap nav-buttons">
          <button v-if="stepIndex > 0" class="ghost" @click="prev">Back</button>
          <button v-if="stepIndex < STEPS.length - 1" class="primary" @click="next">Next: {{ STEPS[stepIndex + 1].label }}</button>
        </div>
      </section>

      <!-- ============ RIGHT: the info panel ============ -->
      <aside class="panel">
        <template v-if="step === 'concept'">
          <h3>ICON in 30 seconds</h3>
          <p>Most play is story scenes: you say what you do, the GM sets the stakes, and you roll a few d6 for one of ten story actions. A 6 is a clean success, 4 or 5 is success with a cost.</p>
          <p>Big fights happen on a grid with tactics-game rules. There your job does the work, not your story actions.</p>
          <p class="small muted">Not sure what to play? Pick a bond that fits your idea first. The job can be anything; a librarian can still be a tank on the grid.</p>
        </template>

        <template v-if="step === 'bond' || step === 'action'">
          <template v-if="shownBond">
            <h3>{{ shownBond.name }}</h3>
            <p class="small muted">{{ BOND_MODERN[shownBond.id] }}</p>
            <p>{{ shownBond.description }}</p>
            <dl class="facts">
              <dt>Starts with</dt><dd>+2 in {{ shownBond.actions.join(' or ') }}</dd>
              <dt>Effort / Strain</dt><dd>{{ shownBond.effort }} / {{ shownBond.strain }}</dd>
            </dl>
            <h4>Ideals: how you earn xp</h4>
            <ul class="small">
              <li v-for="i in shownBond.ideals" :key="i">{{ i }}</li>
            </ul>
            <h4>Second wind</h4>
            <p class="small"><KText :text="shownBond.second_wind" /></p>
            <h4>Special ability</h4>
            <p class="small"><KText :text="shownBond.special" /></p>
            <h4>Powers (you pick one now)</h4>
            <ul class="small tight">
              <li v-for="p in shownBond.powers.filter((p) => !p.gambit)" :key="p.name">
                <b>{{ p.name }}</b>: {{ powerSummary(shownBond.id, p.name) || firstSentence(p.text) }}
              </li>
            </ul>
          </template>
          <p v-else class="muted">Hover or tap a bond to see everything about it here.</p>
        </template>

        <template v-if="step === 'power'">
          <template v-if="shownPower">
            <h3>{{ shownPower.name }}</h3>
            <p v-if="shownPower.per_session" class="badge">{{ shownPower.per_session }} per session</p>
            <p><KText :text="shownPower.text" /></p>
          </template>
          <p v-else class="muted">Hover or tap a power to read its full text.</p>
          <h4>Words you'll see in powers</h4>
          <dl class="facts small">
            <template v-for="t in POWER_TERMS" :key="t.term"><dt>{{ t.term }}</dt><dd>{{ t.text }}</dd></template>
          </dl>
        </template>

        <template v-if="step === 'dots'">
          <h3>Where should the dots go?</h3>
          <p>The book suggests spreading them to tell your story (p{{ CREATION.page }}):</p>
          <ul>
            <li v-for="g in CREATION.dotGuide" :key="g.label"><b>{{ g.n }} for {{ g.label.toLowerCase() }}.</b> {{ g.hint }}</li>
          </ul>
          <p v-if="c.background" class="small note">Your background: {{ c.background }}</p>
          <h4>What the numbers mean</h4>
          <p class="small">The two percentages are your chance of at least a partial success (4+) and of a clean success (6). With 0 dice you roll two and keep the lowest.</p>
          <p class="small">Raising one action from 2 to 3 dice takes it from 75% to 88%. Spreading dots gives you more things you can try without rolling at 0.</p>
          <p class="small muted">Only one action can ever reach 4, and not at level 0.</p>
        </template>

        <template v-if="step === 'job'">
          <template v-if="shownJob">
            <h3 :style="{ color: classColor(shownJob.class) }">{{ shownJob.name }}</h3>
            <p v-if="STARTER_PICKS[shownJob.name]" class="good small">{{ STARTER_PICKS[shownJob.name] }}</p>
            <p v-if="HARDER_STARTS[shownJob.name]" class="warn small">{{ HARDER_STARTS[shownJob.name] }}</p>
            <h4>How it plays</h4>
            <p class="small"><KText :text="shownJob.playstyle" /></p>
            <h4>Traits (always on)</h4>
            <div v-for="t in shownJob.traits" :key="t.name" class="small trait">
              <b>{{ t.name }}:</b> <KText :text="jobItemSummary(shownJob.name, t.name) || t.text" />
            </div>
            <h4>Limit break (unlocks at level 1)</h4>
            <p class="small"><b>{{ shownJob.limit_break.name }}</b> ({{ shownJob.limit_break.resolve }} resolve): <KText :text="jobItemSummary(shownJob.name, shownJob.limit_break.name) || firstSentence(shownJob.limit_break.text.replace(/^\d resolve\s*/i, ''))" /></p>
            <p class="small muted">ICON 1.5 p{{ shownJob.pages[0] }}-{{ shownJob.pages[1] }}</p>
          </template>
          <template v-else-if="shownClass">
            <h3 :style="{ color: shownClass.color }">{{ shownClass.name }}</h3>
            <p><b>Strengths:</b> {{ shownClass.strengths }}</p>
            <p><b>Weaknesses:</b> {{ shownClass.weaknesses }}</p>
            <p><b>Complexity:</b> {{ shownClass.complexity }}</p>
            <dl class="facts small">
              <dt>HP</dt><dd>{{ shownClass.stats.hp }}</dd>
              <dt>Defense</dt><dd>{{ shownClass.stats.defense }}</dd>
              <dt>Speed</dt><dd>{{ shownClass.stats.speed }}</dd>
              <dt>Damage</dt><dd>{{ shownClass.stats.die }} + {{ shownClass.stats.fray }} fray</dd>
              <dt>Basic attack</dt><dd>{{ shownClass.stats.basic }}</dd>
            </dl>
            <h4>Class traits (every {{ shownClass.name }} job has these)</h4>
            <div v-for="t in shownClass.traits" :key="t.name" class="small trait"><b>{{ t.name }}:</b> <KText :text="t.text" /></div>
            <div class="small trait"><b>{{ shownClass.special.name }}:</b> <KText :text="shownClass.special.text" /></div>
          </template>
          <p v-else class="muted">Hover or tap a class to compare.</p>
        </template>

        <template v-if="step === 'abilities'">
          <h3>Reading an ability</h3>
          <dl class="facts small">
            <dt>1 action / 2 actions</dt><dd>How much of your turn it uses. You get two turn actions plus a move each turn.</dd>
            <dt>Interrupt X</dt><dd>A reaction used outside your turn, X times a round.</dd>
            <dt>Attack</dt><dd>Roll a d20 against the target's defense. A miss still deals fray damage.</dd>
            <dt>Talents, Mastery</dt><dd>Upgrades you unlock later with ability points and mastery points. Ignore them for now.</dd>
          </dl>
          <p class="small">Underlined words are keywords: hover or tap one for its meaning.</p>
          <p class="small muted">You can take up to six abilities into a job later, at least half of them your job's colour (p112).</p>
        </template>

        <template v-if="step === 'gear'">
          <h3>Gear in play</h3>
          <p class="small">Gear rarely needs tracking. If something in your kit would help, say so: it can make a roll less risky or more effective.</p>
          <p class="small muted">ICON 1.5 p{{ GEAR.page }}</p>
        </template>

        <template v-if="step === 'ambitions'">
          <h3>Good ambitions</h3>
          <p class="small">An ambition is a clear goal or project: research, crafting, revenge, learning a skill, finding someone. Your GM can tick segments when your actions move it along.</p>
          <p class="small">If you change or abandon an ambition, its progress is cleared.</p>
        </template>

        <template v-if="step === 'review'">
          <h3>Next</h3>
          <p class="small">Open the sheet to see your character as one page: story side, grid side, and every keyword your abilities use. It has trackers for play, and you can print it.</p>
          <p class="small">Export the character from the Characters page to send it to your GM.</p>
        </template>
      </aside>
    </div>
  </div>
</template>
