<script setup>
import { ref, computed } from 'vue'
import KText from './KText.vue'
import { abilitySummary } from '../lib/data.js'

const props = defineProps({
  ability: Object,
  job: Object,
  color: String,
  open: Boolean,
  badge: String,
  showTalents: { type: Boolean, default: true },
  talent: { type: Number, default: 0 },
  mastered: Boolean,
})
const expanded = ref(props.open)
const summary = computed(() => abilitySummary(props.job, props.ability))
</script>

<template>
  <div class="card ability" :style="{ borderLeftColor: color }">
    <div class="card-head">
      <div>
        <span class="card-title">{{ ability.name }}</span>
        <span v-if="badge" class="badge">{{ badge }}</span>
      </div>
      <div class="meta">
        {{ ability.cost }}<template v-if="ability.tags"> · {{ ability.tags }}</template>
        <template v-if="ability.chapter > 1"> · Chapter {{ ['', 'I', 'II', 'III'][ability.chapter] }}</template>
      </div>
    </div>
    <p class="summary">
      <KText :text="summary.text" />
    </p>
    <p v-if="talent && ability.talents?.[talent - 1]" class="small taken">
      <b>Talent {{ talent === 1 ? 'I' : 'II' }}:</b> <KText :text="ability.talents[talent - 1]" />
    </p>
    <p v-if="mastered && ability.mastery" class="small taken">
      <b>Mastery, {{ ability.mastery.name }}:</b> <KText :text="ability.mastery.text" />
    </p>
    <slot />
    <div v-if="expanded" class="book">
      <p v-if="ability.flavor" class="flavor">{{ ability.flavor }}</p>
      <p v-for="(r, i) in ability.rules" :key="i">
        <b v-if="r.label">{{ r.label }}:</b> <KText :text="r.text" />
      </p>
      <template v-if="showTalents && ability.talents?.length">
        <p class="sub">Talents (pick one later with an ability point)</p>
        <p v-for="(t, i) in ability.talents" :key="'t' + i"><b>{{ i === 0 ? 'I' : 'II' }}.</b> <KText :text="t" /></p>
      </template>
      <template v-if="showTalents && ability.mastery">
        <p class="sub">Mastery: {{ ability.mastery.name }}</p>
        <p><KText :text="ability.mastery.text" /></p>
      </template>
    </div>
    <button class="expand-bar" :class="{ open: expanded }" :aria-expanded="expanded" :title="expanded ? 'Hide the book text' : 'Show the full book text'" @click.stop="expanded = !expanded">
      <span class="chev" aria-hidden="true"></span><span class="expand-label">Book text</span>
    </button>
  </div>
</template>
