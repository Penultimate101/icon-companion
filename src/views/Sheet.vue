<script setup>
import { computed, ref } from 'vue'
import KText from '../components/KText.vue'
import AbilityCard from '../components/AbilityCard.vue'
import { powerSummary, firstSentence, jobItemSummary } from '../lib/data.js'
import { keywordsIn } from '../lib/keywords.js'
import { getCharacter, actionRatings, bondOf, jobOf, classOf, maxEffort, maxStrain, maxHp, progress } from '../lib/store.js'
import { ACTIONS, TRACKS, GRID_TERMS, XP_TRIGGERS, odds } from '../data/rules.js'
import { loadoutOf, abilityByName, ownedJobs, chapterOf, unspent, bondPowerByKey, classColor } from '../lib/advance.js'

const props = defineProps({ id: String })
const c = computed(() => getCharacter(props.id))
const bond = computed(() => c.value && bondOf(c.value))
const job = computed(() => c.value && jobOf(c.value))
const cls = computed(() => c.value && classOf(c.value))
const ratings = computed(() => (c.value ? actionRatings(c.value) : {}))
const powers = computed(() =>
  bond.value ? [c.value.power, ...(c.value.extraPowers || [])].map((n) => bond.value.powers.find((p) => p.name === n)).filter(Boolean) : [],
)
const gambit = computed(() => bondPowerByKey(c.value?.gambitPower))
const abilities = computed(() => (c.value ? loadoutOf(c.value).map(abilityByName).filter(Boolean) : []))
const benched = computed(() => (c.value ? c.value.abilities.filter((n) => !loadoutOf(c.value).includes(n)) : []))
const chapter = computed(() => chapterOf(c.value?.level))
const left = computed(() => (c.value ? unspent(c.value) : {}))
const anyLeft = computed(() => Object.values(left.value).some((v) => v > 0))
const hpMax = computed(() => (c.value ? maxHp(c.value) : null))
const mode = ref('sheet')

// Keywords used anywhere on this character's grid side.
const keywords = computed(() => {
  if (!job.value) return []
  const texts = [
    ...cls.value.traits.map((t) => t.text),
    cls.value.special.text,
    ...job.value.traits.map((t) => t.text),
    job.value.limit_break.text,
    ...abilities.value.flatMap(({ ability: a }) => [
      a.tags,
      ...a.rules.map((r) => r.text),
      c.value.talents?.[a.name] ? a.talents[c.value.talents[a.name] - 1] : '',
      c.value.masteries?.includes(a.name) ? a.mastery?.text : '',
    ]),
  ]
  return keywordsIn(texts)
})

function burdenDice(action) {
  return (c.value.track.burdens || []).filter((b) => (b.actions || []).includes(action)).length
}
const newBurden = ref({ name: '', len: 4, actions: [] })
function addBurden() {
  if (!newBurden.value.name.trim()) return
  c.value.track.burdens.push({ ...newBurden.value, name: newBurden.value.name.trim(), value: newBurden.value.len })
  newBurden.value = { name: '', len: 4, actions: [] }
}
function toggleBurdenAction(a) {
  const l = newBurden.value.actions
  const i = l.indexOf(a)
  if (i >= 0) l.splice(i, 1)
  else if (l.length < 2) l.push(a)
}
function clamp(key, max) {
  const t = c.value.track
  t[key] = Math.max(0, Math.min(max, t[key] || 0))
}
function printSheet() {
  window.print()
}
</script>

<template>
  <div v-if="!c" class="muted">That character isn't in this browser. <router-link to="/">Back to characters</router-link></div>
  <div v-else class="sheet">
    <div class="sheet-head">
      <div>
        <h1>{{ c.name || 'Unnamed character' }}</h1>
        <div class="meta">
          <span v-if="c.pronouns">{{ c.pronouns }} · </span>{{ bond?.name || 'No bond' }} ·
          <span :style="{ color: cls?.color }">{{ job?.name || 'No job' }}</span>
          <template v-if="ownedJobs(c).length > 1"> (also {{ ownedJobs(c).filter((j) => j !== job?.name).join(', ') }})</template>
          · Level {{ c.level }} · Chapter {{ chapter }} · xp {{ c.xp }}/15
        </div>
        <p v-if="c.concept" class="lead">{{ c.concept }}</p>
      </div>
      <div class="row gap noprint">
        <button :class="{ active: mode === 'sheet' }" @click="mode = 'sheet'">Sheet</button>
        <button :class="{ active: mode === 'play' }" @click="mode = 'play'">Play mode</button>
        <router-link class="button ghost" :to="`/build/${c.id}`">Edit</router-link>
        <router-link class="button ghost" :to="`/level/${c.id}`">Level up</router-link>
        <button class="ghost" @click="printSheet">Print</button>
      </div>
    </div>
    <p v-if="c.level > 0 && anyLeft" class="warn noprint">
      Points left to spend. <router-link :to="`/level/${c.id}`">Open level up</router-link>.
    </p>
    <p v-if="progress(c).done < progress(c).total" class="warn noprint">
      This character isn't finished. <router-link :to="`/build/${c.id}`">Continue building</router-link>.
    </p>

    <!-- ================= PLAY MODE ================= -->
    <div v-if="mode === 'play'" class="play grid cards2">
      <div class="card">
        <h3>Story side</h3>
        <div class="tracker">
          <span class="label">Effort</span>
          <button class="small" @click="c.track.effort--; clamp('effort', maxEffort(c))">−</button>
          <span class="boxes"><span v-for="n in maxEffort(c)" :key="n" class="box" :class="{ on: n <= c.track.effort }" @click="c.track.effort = c.track.effort === n ? n - 1 : n"></span></span>
          <button class="small" @click="c.track.effort++; clamp('effort', maxEffort(c))">+</button>
        </div>
        <div class="tracker">
          <span class="label">Strain</span>
          <button class="small" @click="c.track.strain--; clamp('strain', maxStrain(c))">−</button>
          <span class="boxes"><span v-for="n in maxStrain(c)" :key="n" class="box red" :class="{ on: n <= c.track.strain }" @click="c.track.strain = c.track.strain === n ? n - 1 : n"></span></span>
          <button class="small" @click="c.track.strain++; clamp('strain', maxStrain(c))">+</button>
        </div>
        <p class="small muted">Effort spent: tick boxes as you spend it. Strain full and you take more: you break.</p>
        <h4>Burdens ({{ c.track.burdens.length }}/3)</h4>
        <div v-for="(b, i) in c.track.burdens" :key="i" class="card row-card">
          <div class="grow">
            <b>{{ b.name }}</b> <span class="small muted">−1 die on {{ b.actions.join(' and ') || 'no actions' }}</span>
            <div class="small">Healing: {{ b.len - b.value }} of {{ b.len }} segments cleared</div>
          </div>
          <button class="small" @click="b.value = Math.max(0, b.value - 1)">Heal 1</button>
          <button class="small ghost danger" @click="c.track.burdens.splice(i, 1)">Remove</button>
        </div>
        <div v-if="c.track.burdens.length < 3" class="add-burden">
          <input v-model="newBurden.name" placeholder="New burden, e.g. Broken arm" />
          <div class="row gap wrap small">
            <span>Clock:</span>
            <label v-for="l in [4, 6, 10]" :key="l" class="inline"><input v-model.number="newBurden.len" type="radio" :value="l" /> {{ l }}</label>
          </div>
          <div class="row gap wrap small">
            <span>Affects (pick 2):</span>
            <button v-for="a in ACTIONS" :key="a.name" class="tiny" :class="{ active: newBurden.actions.includes(a.name) }" @click="toggleBurdenAction(a.name)">{{ a.name }}</button>
          </div>
          <button class="small" @click="addBurden">Add burden</button>
        </div>
        <h4>Roll a story action</h4>
        <table class="mini">
          <tr v-for="a in ACTIONS" :key="a.name">
            <td>{{ a.name }}</td>
            <td>{{ Math.max(0, (ratings[a.name] || 0) - burdenDice(a.name)) }}d</td>
            <td class="small muted">{{ Math.round(odds(Math.max(0, (ratings[a.name] || 0) - burdenDice(a.name))).partial * 100) }}% at least partial</td>
          </tr>
        </table>
      </div>
      <div class="card">
        <h3>Grid side</h3>
        <template v-if="cls">
          <div class="tracker">
            <span class="label">HP</span>
            <input v-model.number="c.track.hp" type="number" :max="hpMax" min="0" class="num" />
            <span>/ {{ hpMax }}</span>
            <button class="small ghost" @click="c.track.hp = hpMax">Full</button>
            <span v-if="c.track.hp !== null && c.track.hp <= hpMax / 2" class="badge hard">bloodied</span>
          </div>
          <div class="tracker">
            <span class="label">Vigor</span>
            <input v-model.number="c.track.vigor" type="number" min="0" class="num" />
            <span class="small muted">max {{ Math.floor(hpMax / 4) }}</span>
          </div>
          <div class="tracker">
            <span class="label">Resolve</span>
            <input v-model.number="c.track.resolve" type="number" min="0" class="num" />
            <span class="small muted">limit break costs {{ job.limit_break.resolve }} (from level 1)</span>
          </div>
          <div class="tracker">
            <span class="label">Wounds</span>
            <span class="boxes"><span v-for="n in 4" :key="n" class="box red" :class="{ on: n <= c.track.wounds }" @click="c.track.wounds = c.track.wounds === n ? n - 1 : n"></span></span>
          </div>
          <p class="small muted">Each wound cuts max HP by 25%. Four wounds and the character is out of the story.</p>
          <button class="small" @click="c.track.vigor = 0; c.track.resolve = 0">End of fight: clear vigor and resolve</button>
          <h4>Your turn</h4>
          <p class="small">Move up to your speed ({{ cls.stats.speed }}), then two turn actions. One attack per turn, and no repeating the same ability.</p>
          <h4>Abilities</h4>
          <ul class="small tight">
            <li v-for="a in abilities" :key="a.name"><b>{{ a.name }}</b> ({{ a.cost }})</li>
          </ul>
        </template>
        <p v-else class="muted">Choose a job to track grid fights.</p>
      </div>
    </div>

    <!-- ================= SHEET / PLAYBOOK ================= -->
    <div v-else class="playbook">
      <div class="grid cards2">
        <section class="card">
          <h2>Story side: {{ bond?.name || '—' }}</h2>
          <dl class="facts" v-if="bond">
            <dt>Effort</dt><dd>{{ maxEffort(c) }}</dd>
            <dt>Strain</dt><dd>{{ maxStrain(c) }}</dd>
          </dl>
          <h4>Story actions</h4>
          <div class="dot-rows compact">
            <div v-for="a in ACTIONS" :key="a.name" class="dot-row">
              <div class="dot-name"><b>{{ a.name }}</b></div>
              <div class="dots"><span v-for="n in 4" :key="n" class="dot" :class="{ on: n <= (ratings[a.name] || 0) }"></span></div>
            </div>
          </div>
          <template v-if="bond">
            <h4>Ideals (tick each one you fulfil in a session for xp)</h4>
            <ul class="small">
              <li v-for="i in bond.ideals" :key="i">{{ i }}</li>
            </ul>
            <h4>Second wind</h4>
            <p class="small"><KText :text="bond.second_wind" /></p>
            <h4>Special ability</h4>
            <p class="small"><KText :text="bond.special" /></p>
          </template>
          <template v-for="power in powers" :key="power.name">
            <h4>Power: {{ power.name }} <span v-if="power.per_session" class="badge">{{ power.per_session }}/session</span></h4>
            <p class="small"><b>{{ powerSummary(bond.id, power.name) || '' }}</b></p>
            <p class="small"><KText :text="power.text" /></p>
          </template>
          <template v-if="gambit?.power">
            <h4>Gambit power: {{ gambit.power.name }} <span class="muted small">({{ gambit.bond.name }})</span></h4>
            <p class="small"><b>{{ powerSummary(gambit.bond.id, gambit.power.name) || '' }}</b></p>
            <p class="small"><KText :text="gambit.power.text" /></p>
          </template>
          <template v-if="c.ambitions.length">
            <h4>Ambitions</h4>
            <ul class="small">
              <li v-for="a in c.ambitions" :key="a.name">{{ a.name }} ({{ a.value }}/{{ a.len }})</li>
            </ul>
          </template>
          <template v-if="c.kits.length">
            <h4>Usual kit</h4>
            <p class="small">{{ c.kits.join(', ') }}</p>
          </template>
          <h4>XP at the end of each session</h4>
          <ol class="small">
            <li v-for="t in XP_TRIGGERS" :key="t">{{ t }}</li>
          </ol>
        </section>

        <section class="card" :style="{ borderTopColor: cls?.color }">
          <h2>Grid side: <span :style="{ color: cls?.color }">{{ job?.name || '—' }}</span></h2>
          <template v-if="job">
            <dl class="facts">
              <dt>HP</dt><dd>{{ cls.stats.hp }}</dd>
              <dt>Defense</dt><dd>{{ cls.stats.defense }}</dd>
              <dt>Speed</dt><dd>{{ cls.stats.speed }}</dd>
              <dt>Damage</dt><dd>{{ cls.stats.die }} + {{ cls.stats.fray }} fray</dd>
              <dt>VIT</dt><dd>{{ cls.stats.vit }}</dd>
              <dt>Basic attack</dt><dd>{{ cls.stats.basic }}</dd>
            </dl>
            <h4>Always on</h4>
            <div v-for="t in cls.traits" :key="t.name" class="small trait">
              <b>{{ t.name }}:</b> <KText :text="jobItemSummary(cls.name, t.name) || t.text" />
            </div>
            <div v-for="t in job.traits" :key="t.name" class="small trait">
              <b>{{ t.name }}:</b> <KText :text="jobItemSummary(job.name, t.name) || t.text" />
              <details class="book-inline"><summary>Book wording</summary><KText :text="t.text" /></details>
            </div>
            <div class="small trait"><b>{{ cls.special.name }}:</b> <KText :text="cls.special.text" /></div>
            <h4>Abilities</h4>
            <AbilityCard
              v-for="{ ability: a, job: j } in abilities"
              :key="a.name"
              :ability="a"
              :job="j"
              :color="classColor(j.name)"
              :talent="c.talents?.[a.name] || 0"
              :mastered="c.masteries?.includes(a.name)"
            />
            <p v-if="benched.length" class="small muted">Known but not in this loadout: {{ benched.join(', ') }}</p>
            <h4>
              Limit break: {{ job.limit_break.name }}
              <span class="small muted">({{ c.level >= 1 ? '' : 'unlocks at level 1, ' }}{{ job.limit_break.resolve }} resolve)</span>
            </h4>
            <p class="small"><b>{{ jobItemSummary(job.name, job.limit_break.name) }}</b></p>
            <details class="book-inline"><summary>Book wording</summary><KText :text="job.limit_break.text" /></details>
            <p v-if="chapter >= 3 && job.limit_break.ultimate" class="small"><b>Ultimate:</b> <KText :text="job.limit_break.ultimate" /></p>
            <template v-if="chapter >= 3 && job.chapter3_trait">
              <h4>Chapter III trait</h4>
              <p class="small"><KText :text="job.chapter3_trait" /></p>
            </template>
            <template v-if="c.relics?.some((r) => r.name)">
              <h4>Relics</h4>
              <ul class="small"><li v-for="r in c.relics.filter((x) => x.name)" :key="r.name"><b>{{ r.name }}</b> {{ r.notes }}</li></ul>
            </template>
          </template>
        </section>
      </div>

      <section v-if="keywords.length" class="card keywords">
        <h2>Keywords on this sheet</h2>
        <dl class="facts small kwlist">
          <template v-for="k in keywords" :key="k.base">
            <dt>{{ k.term }}</dt>
            <dd>{{ k.plain || k.book }}</dd>
          </template>
        </dl>
      </section>
      <section class="card">
        <h2>Grid terms</h2>
        <dl class="facts small kwlist">
          <template v-for="g in GRID_TERMS" :key="g.term"><dt>{{ g.term }}</dt><dd>{{ g.text }}</dd></template>
        </dl>
      </section>
      <section v-if="c.background || c.look || c.notes" class="card">
        <h2>Notes</h2>
        <p v-if="c.background" class="small"><b>Background:</b> {{ c.background }}</p>
        <p v-if="c.look" class="small"><b>Look:</b> {{ c.look }}</p>
        <textarea v-model="c.notes" rows="3" class="noprint" placeholder="Notes"></textarea>
      </section>
    </div>
  </div>
</template>
