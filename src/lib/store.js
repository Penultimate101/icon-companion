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
const STEP_LABELS = {
  concept: 'Name',
  bond: 'Bond',
  action: 'Bond action',
  power: 'Power',
  dots: 'Four dots',
  job: 'Class and job',
  abilities: 'Two abilities',
}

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
  const missing = Object.keys(steps).filter((k) => !steps[k]).map((key) => ({ key, label: STEP_LABELS[key] }))
  return { steps, done, total: Object.keys(steps).length, missing }
}

export function touch(c) {
  c.updated = Date.now()
}

// Export in this app's own format.
export function exportJson(c) {
  return JSON.stringify({ app: 'icon-companion', ...c }, null, 2)
}

// ---- the party / camp sheet (one per browser) ----
const PARTY_KEY = 'icon-companion.party.v1'
function blankParty() {
  return {
    name: '',
    members: [],
    expedition: { goal: '', camps: 0, campsUsed: 0, xp: 6, dust: 3, extra: '', active: false },
    partyResolve: 0,
    ambitions: [],
    fixtures: [],
    log: [],
    notes: '',
  }
}
function loadParty() {
  try {
    const raw = JSON.parse(localStorage.getItem(PARTY_KEY))
    if (!raw || typeof raw !== 'object') return blankParty()
    const p = Object.assign(blankParty(), raw)
    p.expedition = Object.assign(blankParty().expedition, raw.expedition || {})
    return p
  } catch {
    return blankParty()
  }
}
export const party = reactive(loadParty())
watch(party, (p) => localStorage.setItem(PARTY_KEY, JSON.stringify(p)), { deep: true })

export function partyMembers() {
  return party.members.map(getCharacter).filter(Boolean)
}
function logEvent(text) {
  party.log.unshift({ at: Date.now(), text })
  if (party.log.length > 30) party.log.length = 30
}
// Camp: clear strain, regain effort, full HP, lose personal resolve (p253).
export function campNow() {
  for (const c of partyMembers()) {
    c.track.strain = 0
    c.track.effort = 0
    c.track.hp = maxHp(c)
    c.track.vigor = 0
    c.track.resolve = 0
  }
  party.expedition.campsUsed += 1
  logEvent('Camped')
}
// Start an expedition: heal wounds, HP, strain and effort; burdens stay (p40).
export function startExpedition() {
  for (const c of partyMembers()) {
    c.track.wounds = 0
    c.track.strain = 0
    c.track.effort = 0
    c.track.hp = maxHp(c)
    c.track.vigor = 0
    c.track.resolve = 0
  }
  party.expedition.campsUsed = 0
  party.expedition.active = true
  logEvent('Set out: ' + (party.expedition.goal || 'expedition'))
}
// Interlude: heal strain, effort, HP and wounds; on success give the rewards (p42).
export function startInterlude(success) {
  for (const c of partyMembers()) {
    c.track.wounds = 0
    c.track.strain = 0
    c.track.effort = 0
    c.track.hp = maxHp(c)
    c.track.vigor = 0
    c.track.resolve = 0
    if (success) {
      c.xp = (c.xp || 0) + (party.expedition.xp || 0)
      c.dust = (c.dust || 0) + (party.expedition.dust || 0)
    }
  }
  party.expedition.active = false
  logEvent(success ? `Expedition succeeded: +${party.expedition.xp} xp, +${party.expedition.dust} dust each` : 'Expedition ended without its goal')
}
export function endSession(xpById) {
  for (const c of partyMembers()) c.xp = (c.xp || 0) + (xpById[c.id] || 0)
  logEvent('Session ended, xp added')
}
