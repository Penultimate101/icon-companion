<script setup>
import { computed, ref } from 'vue'
import KText from '../KText.vue'
import RuleBlocks from '../RuleBlocks.vue'
import { searchRules } from '../../lib/gm/search.js'

const q = ref('')
const openId = ref(null)
const hits = computed(() => searchRules(q.value))
const short = computed(() => q.value.trim().length < 2)
</script>

<template>
  <section class="card">
    <h2>Rules and keywords</h2>
    <input v-model="q" type="search" class="full" placeholder="strain, desperate, vigor…" aria-label="Search rules and keywords" @input="openId = null" />
    <ul v-if="hits.length" class="gm-list gm-rules" tabindex="0" aria-label="Results">
      <li v-for="(h, i) in hits" :key="h.id">
        <button class="link gm-name on" :aria-expanded="openId === h.id" @click="openId = openId === h.id ? null : h.id">{{ h.title }}</button>
        <span class="tiny muted gm-from">{{ h.from }}<template v-if="h.page">, p{{ h.page }}</template></span>
        <!-- The best match is open already, until another one is picked. -->
        <div v-if="openId === h.id || (openId === null && i === 0)" class="small gm-rule">
          <template v-if="h.blocks">
            <RuleBlocks :blocks="h.blocks" />
            <router-link :to="h.to" target="_blank">Open in Rules</router-link>
          </template>
          <KText v-else :text="h.text" />
        </div>
      </li>
    </ul>
    <p v-else-if="!short" class="small muted">Nothing matches “{{ q }}”.</p>
  </section>
</template>
