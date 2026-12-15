import { reactive, watch } from 'vue'
import { BONDS, JOBS, CLASSES } from './data.js'
import { migrate, activeJobName } from './advance.js'

const KEY = 'icon-companion.characters.v1'

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(raw) ? raw.map(migrate) : []
  } catch {
    return []
  }
}

export const state = reactive({ characters: load() })

watch(
  () => state.characters,
  (list) => localStorage.setItem(KEY, JSON.stringify(list)),
  { deep: true },
)

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

export function blankCharacter() {
  return migrate({
    id: uid(),
    version: 2,
    name: '',
    pronouns: '',
    concept: '',
    background: '',
    look: '',
    level: 0,
    xp: 0,
    bond: null,
    bondAction: null,
    power: null,
    dots: {}, // the 4 free dots at level 0, by action
    job: null,
    abilities: [],
    kits: [],
    customKit: [],
    looseGear: [],
    ambitions: [],
    notes: '',
    track: { effort: 0, strain: 0, burdens: [], hp: null, vigor: 0, wounds: 0, resolve: 0 },
    created: Date.now(),
    updated: Date.now(),
  })
}

export function newCharacter() {
  const c = blankCharacter()
  state.characters.push(c)
  return c
}

export function getCharacter(id) {
  return state.characters.find((c) => c.id === id)
}

export function removeCharacter(id) {
  const i = state.characters.findIndex((c) => c.id === id)
  if (i >= 0) state.characters.splice(i, 1)
}

export function duplicateCharacter(id) {
  const c = getCharacter(id)
  if (!c) return null
  const copy = JSON.parse(JSON.stringify(c))
  copy.id = uid()
  copy.name = (c.name || 'Unnamed') + ' (copy)'
  copy.created = copy.updated = Date.now()
  state.characters.push(copy)
  return copy
}

export function importCharacter(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('Not a character file')
  const c = Object.assign(blankCharacter(), obj)
  c.id = uid()
  c.track = Object.assign(blankCharacter().track, obj.track || {})
  migrate(c)
  state.characters.push(c)
  return c
}

// ---- derived values ----

export function actionRatings(c) {
  const r = {}
  if (c.bondAction) r[c.bondAction] = 2
  for (const [a, n] of Object.entries(c.dots || {})) r[a] = (r[a] || 0) + n
  for (const [a, n] of Object.entries(c.dotsAdv || {})) r[a] = (r[a] || 0) + n
  return r
}

export function dotsSpent(c) {
  return Object.values(c.dots || {}).reduce((a, b) => a + b, 0)
}

export function bondOf(c) {
  return c.bond ? BONDS.find((b) => b.id === c.bond) : null
}

// The primary (active) job: its class and job traits and limit break apply.
export function jobOf(c) {
  const name = activeJobName(c)
  return name ? JOBS.find((j) => j.name === name) : null
}

export function classOf(c) {
  const j = jobOf(c)
  return j ? CLASSES.find((k) => k.name === j.class) : null
}

export function maxEffort(c) {
  return bondOf(c)?.effort ?? 3
}

export function maxStrain(c) {
  return bondOf(c)?.strain ?? 5
}

export function maxHp(c) {
  const k = classOf(c)
  if (!k) return null
  const wounds = c.track?.wounds || 0
  return Math.round(k.stats.hp * (1 - 0.25 * Math.min(wounds, 3)))
}

// Steps of level 0 creation and whether each is complete.
export function progress(c) {
  const bond = bondOf(c)
  const steps = {
    concept: !!c.name,
    bond: !!c.bond,
    action: !!c.bondAction,
    power: !!c.power,
    dots: dotsSpent(c) === 4,
    job: !!c.job,
    abilities: c.abilities.length >= 2,
  }
  const done = Object.values(steps).filter(Boolean).length
  return { steps, done, total: Object.keys(steps).length }
}

export function touch(c) {
  c.updated = Date.now()
}

// Export in this app's own format.
export function exportJson(c) {
  return JSON.stringify({ app: 'icon-companion', ...c }, null, 2)
}
