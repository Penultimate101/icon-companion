<script setup>
import { computed, ref, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import KText from '../components/KText.vue'
import { REFERENCE } from '../data/reference.js'
import { JOBS, CLASSES, BONDS, jobItemSummary, abilitySummary, powerSummary, norm } from '../lib/data.js'
import { allKeywords, keywordsIn, defOf } from '../lib/keywords.js'
import { state, bondOf, jobOf, classOf } from '../lib/store.js'
import { loadoutOf, abilityByName } from '../lib/advance.js'

const route = useRoute()
const router = useRouter()
const q = ref('')
// Filter lives in the URL so a player can bookmark "my character's rules".
const focus = computed({
  get: () => route.query.for || '',
  set: (v) => router.replace({ query: v ? { for: v } : {} }), // drops ?g once the reader filters
})
const roster = computed(() => state.characters.filter((c) => c.job))

// The job and (optionally) character the page is focused on.
const target = computed(() => {
  const f = focus.value
  if (f.startsWith('char:')) {
    const c = state.characters.find((x) => x.id === f.slice(5))
    if (!c) return null
    return { char: c, job: jobOf(c), cls: classOf(c), bond: bondOf(c) }
  }
  if (f.startsWith('job:')) {
    const job = JOBS.find((j) => j.name === f.slice(4))
    if (!job) return null
    return { char: null, job, cls: CLASSES.find((k) => k.name === job.class), bond: null }
  }
  return null
})

function textsOf(t) {
  const { job, cls, char } = t
  const abilities = char ? loadoutOf(char).map(abilityByName).filter(Boolean).map((x) => x.ability) : job.abilities
  return [
    ...cls.traits.map((x) => x.text),
    cls.special.text,
    ...job.traits.map((x) => x.text),
    job.limit_break.text,
    ...abilities.flatMap((a) => [a.tags, ...a.rules.map((r) => r.text)]),
  ]
}

// Group for the chosen job or character.
const focusGroup = computed(() => {
  const t = target.value
  if (!t || !t.job) return null
  const { job, cls, bond, char } = t
  const entries = []
  if (char && bond) {
    entries.push({ title: `Second wind (${bond.name})`, summary: bond.second_wind })
    entries.push({ title: 'Special ability', summary: bond.special })
    for (const n of [char.power, ...(char.extraPowers || [])].filter(Boolean)) {
      const p = bond.powers.find((x) => x.name === n)
      if (p) entries.push({ title: `Power: ${p.name}`, summary: powerSummary(bond.id, p.name) || p.text, body: powerSummary(bond.id, p.name) ? [p.text] : null })
    }
  }
  for (const x of cls.traits) entries.push({ title: `${x.name} (${cls.name})`, summary: jobItemSummary(cls.name, x.name) || x.text, body: jobItemSummary(cls.name, x.name) ? [x.text] : null })
  entries.push({ title: cls.special.name, summary: cls.special.text })
  for (const x of job.traits) entries.push({ title: `${x.name} (${job.name})`, summary: jobItemSummary(job.name, x.name) || x.text, body: jobItemSummary(job.name, x.name) ? [x.text] : null })
  const lb = job.limit_break
  entries.push({ title: `Limit break: ${lb.name}`, summary: jobItemSummary(job.name, lb.name) || lb.text, body: [`${lb.resolve} resolve.`, lb.text] })
  const abil = char ? loadoutOf(char).map(abilityByName).filter(Boolean) : job.abilities.map((a) => ({ ability: a, job }))
  for (const { ability: a, job: j } of abil) {
    entries.push({
      title: `${a.name}`,
      tag: `${a.cost}${a.chapter > 1 ? ' · chapter ' + ['', 'I', 'II', 'III'][a.chapter] : ''}`,
      summary: abilitySummary(j, a).text,
      body: [a.tags, ...a.rules.map((r) => `${r.label}: ${r.text}`)].filter(Boolean),
    })
  }
  return { id: 'focus', title: char ? `${char.name || 'Your character'}: ${bond?.name || ''} and ${job.name}` : `${job.name} (${job.class})`, entries }
})

const keywordGroup = computed(() => {
  const list = target.value?.job ? keywordsIn(textsOf(target.value)) : allKeywords()
  return {
    id: 'keywords',
    title: target.value ? 'Keywords for this job' : 'Keywords',
    entries: list.map((k) => {
      const d = defOf(k)
      // Fiddly keywords lead with the short note; the book wording opens below it.
      return d.extra ? { title: k.term, page: k.page, summary: d.extra, body: [d.main] } : { title: k.term, page: k.page, keyword: k, summary: d.main }
    }),
  }
})

const groups = computed(() =>
  [focusGroup.value, ...REFERENCE.filter((g) => g.id !== 'appendix'), keywordGroup.value, REFERENCE.find((g) => g.id === 'appendix')].filter(Boolean),
)

const words = computed(() => norm(q.value).split(/\s+/).filter((w) => w.length > 1))
function matches(e) {
  if (!words.value.length) return true
  const hay = norm([e.title, e.summary, ...(e.body || []), e.keyword?.book, e.keyword?.plain].filter(Boolean).join(' '))
  return words.value.every((w) => hay.includes(w))
}
const shown = computed(() =>
  groups.value.map((g) => ({ ...g, entries: g.entries.filter(matches) })).filter((g) => g.entries.length),
)
const total = computed(() => shown.value.reduce((n, g) => n + g.entries.length, 0))
const closed = ref({})
function toggleGroup(id) {
  closed.value[id] = !closed.value[id]
}
function jump(id) {
  closed.value[id] = false
  document.getElementById('ref-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
// /reference?g=appendix opens the page at a group (narrative, actions, tactical, downtime, progress, keywords, appendix).
onMounted(async () => {
  if (!route.query.g) return
  await nextTick()
  jump(route.query.g)
})
const hasMore = (e) => !!(e.body && e.body.length)
</script>

<template>
  <div class="reference">
    <h1>Quick reference</h1>
    <p class="small muted">Short versions for the table. The complete book rules are on the <router-link to="/rules">Rules</router-link> page.</p>
    <div class="ref-tools">
      <input v-model="q" type="search" class="grow" placeholder="Search all rules and keywords, e.g. push, vigor, shove" />
      <select v-model="focus">
        <option value="">All rules</option>
        <optgroup v-if="roster.length" label="Characters">
          <option v-for="c in roster" :key="c.id" :value="'char:' + c.id">{{ c.name || 'Unnamed' }} ({{ jobOf(c)?.name }})</option>
        </optgroup>
        <optgroup v-for="k in CLASSES" :key="k.name" :label="k.name">
          <option v-for="j in JOBS.filter((x) => x.class === k.name)" :key="j.name" :value="'job:' + j.name">{{ j.name }}</option>
        </optgroup>
      </select>
    </div>
    <div class="ref-jump">
      <button v-for="g in shown" :key="g.id" class="small ghost" @click="jump(g.id)">{{ g.title.split(':')[0] }} <span class="muted">{{ g.entries.length }}</span></button>
    </div>
    <p v-if="!total" class="muted">Nothing matches “{{ q }}”.</p>

    <section v-for="g in shown" :id="'ref-' + g.id" :key="g.id" class="ref-group" :class="{ focus: g.id === 'focus' }">
      <h2 class="ref-group-title" @click="toggleGroup(g.id)">
        <span class="caret">{{ closed[g.id] ? '▸' : '▾' }}</span> {{ g.title }}
      </h2>
      <p v-if="g.intro && !closed[g.id]" class="small muted">{{ g.intro }}</p>
      <div v-show="!closed[g.id]" class="ref-list">
        <template v-for="e in g.entries" :key="e.title">
          <details v-if="hasMore(e)" class="ref-item" :open="words.length > 0 && g.entries.length <= 6">
            <summary>
              <span class="ref-title">{{ e.title }}</span>
              <span class="ref-sum"><KText :text="e.summary" /></span>
              <span class="ref-meta">{{ e.tag }}<template v-if="e.page"> p{{ e.page }}</template></span>
            </summary>
            <div class="ref-body">
              <div v-for="(b, i) in e.body" :key="i" class="small"><KText :text="b" /></div>
            </div>
          </details>
          <div v-else class="ref-item flat">
            <span class="ref-title">{{ e.title }}</span>
            <span class="ref-sum"><KText :text="e.summary" /></span>
            <span class="ref-meta">{{ e.tag }}<template v-if="e.page"> p{{ e.page }}</template></span>
          </div>
        </template>
      </div>
    </section>
    <p class="small muted">Page numbers refer to the ICON 1.5 playtest PDF. Hover or tap a dotted word for its meaning.</p>
  </div>
</template>
