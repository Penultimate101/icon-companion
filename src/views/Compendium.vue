<script setup>
import KwDef from '../components/KwDef.vue'
import { computed, ref, watch, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import KText from '../components/KText.vue'
import AbilityCard from '../components/AbilityCard.vue'
import { BONDS, JOBS, CLASSES, powerSummary, firstSentence, jobItemSummary } from '../lib/data.js'
import { allKeywords } from '../lib/keywords.js'
import { BOND_MODERN } from '../data/rules.js'
import RichText from '../components/RichText.vue'
import RuleBlocks from '../components/RuleBlocks.vue'
import { RELICS, RELIC_RULES, RELIC_COLOURS, colourOf, FIXTURES, FIXTURE_INTRO, TROPHIES } from '../lib/relics.js'

const props = defineProps({ tab: String, item: String })
const router = useRouter()
const TABS = [
  { key: 'bonds', label: 'Bonds' },
  { key: 'jobs', label: 'Classes and jobs' },
  { key: 'abilities', label: 'All abilities' },
  { key: 'relics', label: 'Relics' },
  { key: 'fixtures', label: 'Camp fixtures' },
  { key: 'trophies', label: 'Trophies' },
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
const colourFilter = ref('')
const relicList = computed(() =>
  RELICS.filter(
    (r) =>
      (!colourFilter.value || r.colour === colourFilter.value) &&
      (!q.value || norm([r.name, r.look, ...r.tiers, r.aspected, r.quest].join(' ')).includes(norm(q.value))),
  ),
)
const fixtureList = computed(() =>
  FIXTURES.filter((f) => !q.value || norm(f.name + ' ' + f.blocks.map((b) => b.x || '').join(' ')).includes(norm(q.value))),
)
const trophyList = computed(() => TROPHIES.filter((t) => !q.value || norm(t.name + ' ' + t.text).includes(norm(q.value))))
// /compendium/relics/Maiden and /compendium/fixtures/Cauldron scroll to that entry.
async function scrollToItem() {
  if (!['relics', 'fixtures'].includes(tab.value) || !props.item) return
  await nextTick()
  const el = document.getElementById(tab.value.slice(0, -1) + '-' + props.item)
  if (el) { el.scrollIntoView({ block: 'start' }); el.classList.add('flash') }
}
watch(() => [tab.value, props.item], scrollToItem)
onMounted(scrollToItem)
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
      <h2 :style="{ '--cc': colorOf(job.class) }" data-cc>{{ job.name }} <span class="muted small">{{ job.class }}</span></h2>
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
      <p v-if="job.limit_break.ultimate" class="small"><b>Ultimate (chapter III):</b> <KText :text="job.limit_break.ultimate" /></p>
      <template v-for="tier in [1, 2, 3]" :key="tier">
        <h3>Chapter {{ ['', 'I', 'II', 'III'][tier] }} abilities</h3>
        <p v-if="tier === 3 && job.chapter3_trait" class="small trait"><b>Chapter III trait.</b> <KText :text="job.chapter3_trait" /></p>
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
        <h2 :style="{ '--cc': k.color }" data-cc>{{ k.name }} <span class="small muted">complexity {{ k.complexity.toLowerCase() }}</span></h2>
        <p class="small"><b>Strengths:</b> {{ k.strengths }} <b>Weaknesses:</b> {{ k.weaknesses }}</p>
        <p class="small muted">HP {{ k.stats.hp }} · Defense {{ k.stats.defense }} · Speed {{ k.stats.speed }} · {{ k.stats.die }} + {{ k.stats.fray }} fray · Basic attack {{ k.stats.basic }}</p>
        <div class="grid cards4">
          <div v-for="j in JOBS.filter((x) => x.class === k.name)" :key="j.name" class="card pick" :style="{ borderTopColor: k.color }" @click="open('jobs', j.name)">
            <div class="card-title">{{ j.name }}</div>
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
        <option :value="0">All chapters</option>
        <option :value="1">Chapter I</option>
        <option :value="2">Chapter II</option>
        <option :value="3">Chapter III</option>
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

  <!-- RELICS -->
  <template v-if="tab === 'relics'">
    <details class="card rules-intro">
      <summary>How relics work <span class="small muted">p113-114, p242, p245</span></summary>
      <RuleBlocks :blocks="RELIC_RULES" />
    </details>
    <div class="row gap wrap filters">
      <input v-model="q" placeholder="Search relics, e.g. shove, stealth, cure" class="grow" />
      <select v-model="colourFilter">
        <option value="">All classes</option>
        <option v-for="c in RELIC_COLOURS" :key="c.key" :value="c.key">{{ c.label }} ({{ c.colour }})</option>
      </select>
    </div>
    <p class="small muted">{{ relicList.length }} relics. Each is coloured to match a class and its style of play, but any job can take any relic (p245).</p>
    <div class="relic-grid">
      <article v-for="r in relicList" :id="'relic-' + r.name" :key="r.name" class="card relic" :style="{ '--cc': colourOf(r.colour) }">
        <header class="relic-head">
          <h3 data-cc>{{ r.name }}</h3>
          <span class="small muted">{{ RELIC_COLOURS.find((c) => c.key === r.colour).label }} ({{ r.colour }}) · p{{ r.page }}</span>
        </header>
        <p class="small muted relic-look">{{ r.look }}</p>
        <div v-for="(t, i) in r.tiers" :key="i" class="relic-tier"><span class="relic-rank">{{ ['I', 'II', 'III'][i] }}</span><RichText :text="t" /></div>
        <div v-if="r.aspected" class="relic-tier aspected"><span class="relic-rank">Aspected</span><RichText :text="r.aspected" /></div>
        <p v-if="r.quest" class="small relic-quest"><b>Aspect quest:</b> <RichText :text="r.quest" /></p>
      </article>
    </div>
  </template>

  <!-- CAMP FIXTURES -->
  <template v-if="tab === 'fixtures'">
    <details class="card rules-intro">
      <summary>How fixtures work <span class="small muted">p253-254</span></summary>
      <RuleBlocks :blocks="FIXTURE_INTRO" />
    </details>
    <input v-model="q" placeholder="Search fixtures, e.g. flask, cooking, dust" class="full" />
    <article v-for="f in fixtureList" :id="'fixture-' + f.name" :key="f.name" class="card fixture">
      <header class="relic-head">
        <h3>{{ f.name }}</h3>
        <span class="small muted">Purchase {{ f.purchase }} · upgrade {{ f.upgrade }} · p{{ f.page }}</span>
      </header>
      <RuleBlocks :blocks="f.blocks" />
    </article>
  </template>

  <!-- TROPHIES -->
  <template v-if="tab === 'trophies'">
    <p class="small muted">
      General dungeon trophies (p243-244). A character can hold three trophies at once; each lasts for its listed uses.
      The trophy rules are on the <router-link to="/rules/adventure">Rules page</router-link>.
    </p>
    <input v-model="q" placeholder="Search trophies" class="full" />
    <table class="tbl rb-table stack">
      <thead><tr><th>d20</th><th>Trophy</th><th>Effect</th><th>Uses</th></tr></thead>
      <tbody>
        <tr v-for="t in trophyList" :key="t.roll"><td>{{ t.roll }}</td><td><b>{{ t.name }}</b></td><td>{{ t.text }}</td><td>{{ t.uses }}</td></tr>
      </tbody>
    </table>
  </template>

  <!-- KEYWORDS -->
  <template v-if="tab === 'keywords'">
    <input v-model="q" placeholder="Search keywords" class="full" />
    <dl class="facts kwlist">
      <template v-for="k in keywordList" :key="k.base">
        <dt>{{ k.term }} <span v-if="k.page" class="small muted">p{{ k.page }}</span></dt>
        <dd><KwDef :entry="k" /></dd>
      </template>
    </dl>
  </template>
</template>
