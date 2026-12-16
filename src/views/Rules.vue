<script setup>
import { computed, nextTick, ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import RULEBOOK from '../data/rulebook.json'
import RuleBlocks from '../components/RuleBlocks.vue'
import { norm } from '../lib/data.js'

const route = useRoute()
const router = useRouter()
const chapterId = computed(() => (RULEBOOK.some((c) => c.id === route.params.chapter) ? route.params.chapter : RULEBOOK[0].id))
const chapter = computed(() => RULEBOOK.find((c) => c.id === chapterId.value))
const index = computed(() => RULEBOOK.findIndex((c) => c.id === chapterId.value))
const prevCh = computed(() => RULEBOOK[index.value - 1])
const nextCh = computed(() => RULEBOOK[index.value + 1])


// Search across the whole rulebook.
const q = ref('')
const words = computed(() => norm(q.value).split(/\s+/).filter((w) => w.length > 1))
const plain = (t) => (t || '').replace(/\*\*|_/g, '')
const hits = computed(() => {
  if (!words.value.length) return []
  const out = []
  for (const c of RULEBOOK) {
    for (const s of c.sections) {
      for (const b of s.blocks) {
        const text = b.rows ? b.rows.flat().join(' ') : plain(b.x)
        const n = norm(text)
        if (words.value.every((w) => n.includes(w)) || words.value.every((w) => norm(s.title).includes(w))) {
          const i = n.indexOf(words.value[0])
          out.push({ c, s, snippet: (i > 60 ? '…' : '') + text.slice(Math.max(0, i - 60), i + 140) + '…' })
          break
        }
      }
    }
  }
  return out.slice(0, 60)
})

function goSection(cid, sid) {
  q.value = ''
  router.push({ path: `/rules/${cid}`, query: { s: sid } })
}
async function scrollToQuery() {
  await nextTick()
  const sid = route.query.s
  if (sid) document.getElementById('rs-' + sid)?.scrollIntoView({ block: 'start' })
  else window.scrollTo({ top: 0 })
}
watch(() => route.fullPath, scrollToQuery)
onMounted(scrollToQuery)
</script>

<template>
  <div class="rulebook">
    <aside class="rb-toc">
      <input v-model="q" type="search" class="full" placeholder="Search the rules" />
      <nav>
        <template v-for="c in RULEBOOK" :key="c.id">
          <router-link :to="`/rules/${c.id}`" class="rb-ch" :class="{ on: c.id === chapterId }">{{ c.title }}</router-link>
          <template v-if="c.id === chapterId && c.sections.length > 1">
            <a v-for="s in c.sections" :key="s.id" class="rb-sec" href="" @click.prevent="goSection(c.id, s.id)">{{ s.title === c.title ? 'Introduction' : s.title }}</a>
          </template>
        </template>
      </nav>
    </aside>

    <main class="rb-main">
      <template v-if="words.length">
        <h1>Search: “{{ q }}”</h1>
        <p v-if="!hits.length" class="muted">Nothing found.</p>
        <div v-for="(h, i) in hits" :key="i" class="rb-hit" @click="goSection(h.c.id, h.s.id)">
          <div class="small muted">{{ h.c.title }} · {{ h.s.title }}</div>
          <div class="small">{{ h.snippet }}</div>
        </div>
      </template>
      <template v-else>
        <p class="small muted">{{ chapter.book }}</p>
        <h1>{{ chapter.title }}</h1>
        <p class="small muted kw-hint">Words with a <span class="kw-sample">dotted underline</span> are game terms. Hover one, or tap it on a phone, to read the book's definition. Each term is marked once per section.</p>
        <section v-for="(s, si) in chapter.sections" :id="'rs-' + s.id" :key="s.id" class="rb-section">
          <h2 v-if="si > 0 || s.title !== chapter.title">{{ s.title }}</h2>
          <RuleBlocks :blocks="s.blocks" />
        </section>
        <div v-if="chapterId === 'creation'" class="note small">
          The twelve bonds, with their powers and kits, are in the
          <router-link to="/compendium/bonds">Compendium</router-link>.
        </div>
        <div v-if="chapterId === 'jobs'" class="note small">
          Every class and job, with all their abilities, is in the <router-link to="/compendium/jobs">Compendium</router-link>.
        </div>
        <div class="row gap rb-pager">
          <router-link v-if="prevCh" class="button ghost" :to="`/rules/${prevCh.id}`">← {{ prevCh.title }}</router-link>
          <span class="grow"></span>
          <router-link v-if="nextCh" class="button primary" :to="`/rules/${nextCh.id}`">{{ nextCh.title }} →</router-link>
        </div>
      </template>
    </main>
  </div>
</template>
