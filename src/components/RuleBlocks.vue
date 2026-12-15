<script setup>
import { computed } from 'vue'
import RichText from './RichText.vue'
import { LEVELS } from '../lib/advance.js'
import { richParts, firstMentions } from '../lib/rich.js'

// Renders a run of book blocks (headings, paragraphs, list items, tables).
// Each keyword gets a tooltip only at its first mention in the run.
const props = defineProps({ blocks: { type: Array, default: () => [] } })
const ROMAN = ['', 'I', 'II', 'III']
const allow = computed(() =>
  firstMentions(props.blocks.map((b) => (b.t === 'p' || b.t === 'li' ? richParts(b.x).map((p) => p.t) : []))),
)
</script>

<template>
  <template v-for="(b, bi) in blocks" :key="bi">
    <h3 v-if="b.t === 'h3'">{{ b.x }}</h3>
    <h4 v-else-if="b.t === 'h4'">{{ b.x }}</h4>
    <h5 v-else-if="b.t === 'h5'">{{ b.x }}</h5>
    <div v-else-if="b.t === 'li'" class="rb-li" :class="{ num: /^\d+\./.test(b.x) }"><RichText :text="b.x" :allow="allow[bi]" /></div>
    <table v-else-if="b.t === 'table'" class="tbl rb-table">
      <tr v-for="(r, ri) in b.rows" :key="ri">
        <component :is="ri === 0 ? 'th' : 'td'" v-for="(cell, ci) in r" :key="ci">{{ cell }}</component>
      </tr>
    </table>
    <table v-else-if="b.t === 'levels'" class="tbl rb-table">
      <tr><th>Level</th><th>Chapter</th><th>Tactical</th><th>Narrative</th><th>Total ap</th></tr>
      <tr v-for="l in LEVELS" :key="l.level">
        <td>{{ l.level }}</td><td>{{ ROMAN[l.chapter] }}</td><td>{{ l.combat }}</td><td>{{ l.narrativeText }}</td><td>{{ l.ap }}</td>
      </tr>
    </table>
    <router-link v-else-if="b.t === 'see'" :to="b.to" class="rb-see">
      <span>{{ b.x }}</span><span class="rb-see-go">{{ b.label }} →</span>
    </router-link>
    <p v-else><RichText :text="b.x" :allow="allow[bi]" /></p>
  </template>
</template>
