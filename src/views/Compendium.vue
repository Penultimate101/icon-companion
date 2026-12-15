<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import KText from '../components/KText.vue'
import AbilityCard from '../components/AbilityCard.vue'
import { BONDS, JOBS, CLASSES, powerSummary, firstSentence, jobItemSummary } from '../lib/data.js'
import { allKeywords } from '../lib/keywords.js'
import { BOND_MODERN, STARTER_PICKS, HARDER_STARTS } from '../data/rules.js'

const props = defineProps({ tab: String, item: String })
const router = useRouter()
const TABS = [
  { key: 'bonds', label: 'Bonds' },
  { key: 'jobs', label: 'Classes and jobs' },
  { key: 'abilities', label: 'All abilities' },
  { key: 'keywords', label: 'Keywords' },
]
const tab = computed(() => (TABS.some((t) => t.key === props.tab) ? props.tab : 'bonds'))
const q = ref('')
const tierFilter = ref(1)
const classFilter = ref('')

const norm = (s) => (s || '').toLowerCase()
const bond = computed(() => BONDS.find((b) => b.id === props.item))
const job = computed(() => JOBS.find((j) => j.name === props.item))
const colorOf = (cls) => CLASSES.find((k) => k.name === cls)?.color

const abilityList = computed(() => {
  const out = []
  for (const j of JOBS) {
    if (classFilter.value && j.class !== classFilter.value) continue
    for (const a of j.abilities) {
      if (tierFilter.value && a.chapter !== tierFilter.value) continue
      const hay = norm(a.name + ' ' + a.tags + ' ' + a.rules.map((r) => r.text).join(' ') + ' ' + j.name)
      if (q.value && !hay.includes(norm(q.value))) continue
      out.push({ a, j })
    }
  }
  return out
})
const keywordList = computed(() =>
  allKeywords().filter((k) => !q.value || norm(k.term + ' ' + (k.plain || '') + ' ' + (k.book || '')).includes(norm(q.value))),
)
function open(t, item) {
  router.push(`/compendium/${t}/${encodeURIComponent(item || '')}`)
}
</script>

<template>
  <h1>Compendium</h1>
  <div class="tabs">
    <router-link v-for="t in TABS" :key="t.key" :to="`/compendium/${t.key}`" :class="{ active: tab === t.key }">{{ t.label }}</router-link>
  </div>

  <!-- BONDS -->
  <template v-if="tab === 'bonds'">
    <div v-if="bond" class="detail">
      <router-link to="/compendium/bonds" class="small">← All bonds</router-link>
      <h2>{{ bond.name }}</h2>
      <p class="muted">{{ BOND_MODERN[bond.id] }}</p>
      <p>{{ bond.description }}</p>
      <dl class="facts">
        <dt>Starts with</dt><dd>+2 in {{ bond.actions.join(' or ') }}</dd>
        <dt>Effort / Strain</dt><dd>{{ bond.effort }} / {{ bond.strain }}</dd>
      </dl>
      <h3>Ideals</h3>
      <ul><li v-for="i in bond.ideals" :key="i">{{ i }}</li></ul>
      <h3>Second wind</h3>
      <p><b>{{ powerSummary(bond.id, 'Second Wind') }}</b></p>
      <p class="small"><KText :text="bond.second_wind" /></p>
      <h3>Special ability</h3>
      <p><b>{{ powerSummary(bond.id, 'Special') }}</b></p>
      <p class="small"><KText :text="bond.special" /></p>
      <h3>Powers</h3>
      <div v-for="p in bond.powers" :key="p.name" class="card">
        <div class="card-title">
          {{ p.name }} <span v-if="p.per_session" class="badge">{{ p.per_session }}/session</span>
          <span v-if="p.gambit" class="badge">needs 4 powers</span>
        </div>
        <p><b>{{ powerSummary(bond.id, p.name) }}</b></p>
        <p class="small"><KText :text="p.text" /></p>
      </div>
      <h3>Kits</h3>
      <p v-for="n in bond.gear_notes" :key="n" class="note small">{{ n }}</p>
      <div class="grid cards2">
        <div v-for="k in bond.kits" :key="k.name" class="card"><div class="card-title">{{ k.name }}</div><p class="small">{{ k.items.join(', ') }}</p></div>
      </div>
    </div>
    <div v-else class="grid cards3">
      <div v-for="b in BONDS" :key="b.id" class="card pick" @click="open('bonds', b.id)">
        <div class="card-title">{{ b.name }}</div>
        <div class="meta">+2 {{ b.actions.join(' or ') }}</div>
        <p class="small">{{ BOND_MODERN[b.id] }}</p>
      </div>
    </div>
  </template>

  <!-- JOBS -->
  <template v-if="tab === 'jobs'">
    <div v-if="job" class="detail">
      <router-link to="/compendium/jobs" class="small">← All jobs</router-link>
      <h2 :style="{ color: colorOf(job.class) }">{{ job.name }} <span class="muted small">{{ job.class }}</span></h2>
      <p v-if="STARTER_PICKS[job.name]" class="good small">{{ STARTER_PICKS[job.name] }}</p>
      <p v-if="HARDER_STARTS[job.name]" class="warn small">{{ HARDER_STARTS[job.name] }}</p>
      <h3>How it plays</h3>
      <p><KText :text="job.playstyle" /></p>
      <h3>Traits</h3>
      <div v-for="t in job.traits" :key="t.name" class="trait">
        <b>{{ t.name }}:</b> <span v-if="jobItemSummary(job.name, t.name)">{{ jobItemSummary(job.name, t.name) }}</span>
        <div class="small muted"><KText :text="t.text" /></div>
      </div>
      <h3>Limit break: {{ job.limit_break.name }} ({{ job.limit_break.resolve }} resolve)</h3>
      <p><b>{{ jobItemSummary(job.name, job.limit_break.name) }}</b></p>
      <p class="small"><KText :text="job.limit_break.text" /></p>
      <p v-if="job.limit_break.ultimate" class="small"><b>Ultimate (tier III):</b> <KText :text="job.limit_break.ultimate" /></p>
      <template v-for="tier in [1, 2, 3]" :key="tier">
        <h3>Tier {{ tier }} abilities</h3>
        <p v-if="tier === 3 && job.chapter3_trait" class="small trait"><b>Tier III trait.</b> <KText :text="job.chapter3_trait" /></p>
        <AbilityCard v-for="a in job.abilities.filter((x) => x.chapter === tier)" :key="a.name" :ability="a" :job="job" :color="colorOf(job.class)" />
      </template>
      <template v-if="job.extra_raw">
        <h3>Summons</h3>
        <p class="small pre"><KText :text="job.extra_raw.replace(/^Summons\n/, '')" /></p>
      </template>
      <h3>Relevant rules (from the job's page)</h3>
      <dl class="facts small">
        <template v-for="r in job.relevant_rules" :key="r.term"><dt>{{ r.term }}</dt><dd>{{ r.text }}</dd></template>
      </dl>
      <p class="small muted">ICON 1.5 p{{ job.pages[0] }}-{{ job.pages[1] }}</p>
    </div>
    <template v-else>
      <div v-for="k in CLASSES" :key="k.name" class="class-block">
        <h2 :style="{ color: k.color }">{{ k.name }} <span class="small muted">complexity {{ k.complexity.toLowerCase() }}</span></h2>
        <p class="small"><b>Strengths:</b> {{ k.strengths }} <b>Weaknesses:</b> {{ k.weaknesses }}</p>
        <p class="small muted">HP {{ k.stats.hp }} · Defense {{ k.stats.defense }} · Speed {{ k.stats.speed }} · {{ k.stats.die }} + {{ k.stats.fray }} fray · Basic attack {{ k.stats.basic }}</p>
        <div class="grid cards4">
          <div v-for="j in JOBS.filter((x) => x.class === k.name)" :key="j.name" class="card pick" :style="{ borderTopColor: k.color }" @click="open('jobs', j.name)">
            <div class="card-title">{{ j.name }}</div>
            <span v-if="STARTER_PICKS[j.name]" class="badge good">good first job</span>
            <span v-if="HARDER_STARTS[j.name]" class="badge hard">harder start</span>
            <p class="small">{{ firstSentence(j.playstyle) }}</p>
          </div>
        </div>
      </div>
    </template>
  </template>

  <!-- ABILITIES -->
  <template v-if="tab === 'abilities'">
    <div class="row gap wrap filters">
      <input v-model="q" placeholder="Search abilities, e.g. shove, heal, teleport" class="grow" />
      <select v-model.number="tierFilter">
        <option :value="0">All tiers</option>
        <option :value="1">Tier I</option>
        <option :value="2">Tier II</option>
        <option :value="3">Tier III</option>
      </select>
      <select v-model="classFilter">
        <option value="">All classes</option>
        <option v-for="k in CLASSES" :key="k.name" :value="k.name">{{ k.name }}</option>
      </select>
    </div>
    <p class="small muted">{{ abilityList.length }} abilities</p>
    <div v-for="{ a, j } in abilityList" :key="j.name + a.name">
      <div class="small muted">{{ j.name }}</div>
      <AbilityCard :ability="a" :job="j" :color="colorOf(j.class)" />
    </div>
  </template>

  <!-- KEYWORDS -->
  <template v-if="tab === 'keywords'">
    <input v-model="q" placeholder="Search keywords" class="full" />
    <dl class="facts kwlist">
      <template v-for="k in keywordList" :key="k.base">
        <dt>{{ k.term }} <span v-if="k.page" class="small muted">p{{ k.page }}</span></dt>
        <dd>
          <div v-if="k.plain">{{ k.plain }}</div>
          <div v-if="k.book" class="small muted">Book: {{ k.book }}</div>
          <div v-if="k.note" class="small note">{{ k.note }}</div>
        </dd>
      </template>
    </dl>
  </template>
</template>
