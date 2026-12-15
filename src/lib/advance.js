// Character advancement, levels 0 to 12 (ICON 1.5 p14-15 and p111-115).
import { JOBS, CLASSES, BONDS } from './data.js'

// Per level: chapter, combat benefit, total ap (book table p115, before new-job bonuses), narrative benefit.
// narrative: 'power' | 'action' | 'both' (power + action) | 'choice' (two actions OR a power)
export const LEVELS = [
  { level: 0, chapter: 1, combat: 'Choose a job and two abilities.', ap: 2, narrative: 'start', narrativeText: 'Bond, bond action, one power, four dots (none above 3).' },
  { level: 1, chapter: 1, combat: 'Gain +2 ap and unlock your limit break.', ap: 5, narrative: 'both', narrativeText: 'Gain a bond power and improve an action.' },
  { level: 2, chapter: 1, combat: 'Gain your first relic.', ap: 6, narrative: 'both', narrativeText: 'Gain a bond power and improve an action.', relic: true },
  { level: 3, chapter: 1, combat: 'Gain a mastery point.', ap: 7, narrative: 'power', narrativeText: 'Gain a bond power.', mastery: 1 },
  { level: 4, chapter: 1, combat: 'Choose a second job and gain +2 ap, or keep your jobs and gain a mastery point.', ap: 8, narrative: 'choice', narrativeText: 'Improve two actions or gain a bond power.', jobChoice: true },
  { level: 5, chapter: 2, combat: 'Gain +1 ap.', ap: 10, narrative: 'action', narrativeText: 'Improve an action.' },
  { level: 6, chapter: 2, combat: 'Gain your second relic.', ap: 11, narrative: 'power', narrativeText: 'Gain a bond power.', relic: true },
  { level: 7, chapter: 2, combat: 'Gain a mastery point.', ap: 12, narrative: 'action', narrativeText: 'Improve an action.', mastery: 1 },
  { level: 8, chapter: 2, combat: 'Choose a third job and gain +2 ap, or keep your jobs and gain a mastery point.', ap: 13, narrative: 'choice', narrativeText: 'Improve two actions or gain a bond power.', jobChoice: true },
  { level: 9, chapter: 3, combat: 'Gain your third relic. Your limit break gets its Ultimate.', ap: 14, narrative: 'power', narrativeText: 'Gain a bond power.', relic: true },
  { level: 10, chapter: 3, combat: 'Gain a mastery point.', ap: 15, narrative: 'action', narrativeText: 'Improve an action.', mastery: 1 },
  { level: 11, chapter: 3, combat: 'Gain +1 ap.', ap: 17, narrative: 'action', narrativeText: 'Improve an action.' },
  { level: 12, chapter: 3, combat: 'Gain a mastery point.', ap: 18, narrative: 'power', narrativeText: 'Gain a bond power.', mastery: 1 },
]

export const ADVANCE_RULES = {
  xp: 'Level 0 becomes level 1 after the first session. After that, at 7 xp you gain +1 ap (at a camp, interlude or session end), and at 15 xp you clear the bar and bank a level up, taken at the end of an interlude or session. You can’t level past the campaign’s current chapter (p14).',
  ap: 'Ability points (ap) buy a new ability or one talent for an ability you know. Each ability has two talents, and you pick only one of them (p113).',
  mastery: 'Mastery points unlock an ability’s mastery. You get them at levels 3, 7, 10 and 12, and at levels 4 and 8 if you keep your jobs instead of taking a new one (p113).',
  chapter: 'New abilities must come from your current chapter or lower: chapter I is levels 0 to 4, chapter II is 5 to 8, chapter III is 9 to 12 (p113).',
  loadout: 'You take at most 6 abilities on an expedition, and at least half must match your primary job’s class. Only your primary job’s class and job traits and limit break apply (p112-113).',
  jobs: 'At levels 4 and 8 you either take another job (+2 ap) or stay focused (+1 mastery point). Any job from any class is allowed (p113).',
  relics: 'Relics come at levels 2, 6 and 9. They start at level I; infusing 6 dust unlocks each of II and III, and 12 dust or an aspect quest aspects a level III relic. Finishing a tactical combat infuses 1 dust into a relic of your choice (p113-114, p245).',
  actions: 'Action ratings run from 0 to 4. None can go above 3 at level 0, and only one action can ever reach 4 (p47).',
  refocus: 'At level 1 or higher, during an interlude, you can refocus: refund all ap and masteries, re-pick jobs, then spend again. It costs 8 dust, or 4 if your jobs stay the same (p113).',
}

export const chapterOf = (level) => LEVELS[Math.max(0, Math.min(12, level || 0))].chapter

const ABILITY_INDEX = new Map()
for (const j of JOBS) for (const a of j.abilities) ABILITY_INDEX.set(a.name, { ability: a, job: j })
export const abilityByName = (name) => ABILITY_INDEX.get(name) || null

// Fill in fields added after version 1, so old saves keep working.
export function migrate(c) {
  if (!c.extraPowers) c.extraPowers = []
  if (!c.gambitPower) c.gambitPower = null
  if (!c.dotsAdv) c.dotsAdv = {}
  if (!c.extraJobs) c.extraJobs = []
  if (!c.jobChoice) c.jobChoice = {}
  if (!c.bondChoice) c.bondChoice = {}
  if (!c.talents) c.talents = {}
  if (!c.masteries) c.masteries = []
  if (!c.loadout) c.loadout = []
  if (!c.activeJob) c.activeJob = null
  if (!c.relics) c.relics = []
  for (const r of c.relics) {
    if (r.rank == null) r.rank = 1
    if (r.dust == null) r.dust = 0
  }
  if (c.dust == null) c.dust = 0
  c.track = Object.assign(
    { effort: 0, strain: 0, burdens: [], hp: null, vigor: 0, wounds: 0, resolve: 0, statuses: [], effects: [], stance: null, vigilance: 0, blessings: 0, combo: false, powerDice: [], marks: '' },
    c.track || {},
  )
  if (c.level == null) c.level = 0
  if (c.xp == null) c.xp = 0
  c.version = 2
  return c
}

export function ownedJobs(c) {
  return [c.job, ...(c.extraJobs || [])].filter(Boolean)
}

export function activeJobName(c) {
  const owned = ownedJobs(c)
  return owned.includes(c.activeJob) ? c.activeJob : c.job
}

export function apTotal(c) {
  const lvl = LEVELS[c.level || 0]
  let ap = lvl.ap
  for (const L of [4, 8]) if (c.level >= L && c.jobChoice[L] === 'new') ap += 2
  return ap
}
export function apSpent(c) {
  return (c.abilities || []).length + Object.keys(c.talents || {}).length
}

export function masteryTotal(c) {
  let m = LEVELS.filter((l) => l.mastery && l.level <= c.level).length
  for (const L of [4, 8]) if (c.level >= L && c.jobChoice[L] === 'same') m += 1
  return m
}
export function masterySpent(c) {
  return (c.masteries || []).length
}

// Jobs the character may own at this level (levels 4 and 8 each allow one more if chosen).
export function jobSlots(c) {
  let n = 1
  for (const L of [4, 8]) if (c.level >= L && c.jobChoice[L] === 'new') n += 1
  return n
}

// Narrative budgets.
export function powersAllowed(c) {
  let n = 1
  for (const l of LEVELS) {
    if (l.level === 0 || l.level > c.level) continue
    if (l.narrative === 'power' || l.narrative === 'both') n += 1
    if (l.narrative === 'choice' && c.bondChoice[l.level] !== 'actions') n += 1
  }
  return n
}
export function actionImprovesAllowed(c) {
  let n = 0
  for (const l of LEVELS) {
    if (l.level === 0 || l.level > c.level) continue
    if (l.narrative === 'action' || l.narrative === 'both') n += 1
    if (l.narrative === 'choice' && c.bondChoice[l.level] === 'actions') n += 2
  }
  return n
}
export const actionImprovesSpent = (c) => Object.values(c.dotsAdv || {}).reduce((a, b) => a + b, 0)
export const powersHeld = (c) => (c.power ? 1 : 0) + (c.extraPowers || []).length

// Abilities the character could learn now: from owned jobs, within the chapter.
export function learnable(c) {
  const ch = chapterOf(c.level)
  return ownedJobs(c)
    .map((n) => JOBS.find((j) => j.name === n))
    .filter(Boolean)
    .map((j) => ({ job: j, abilities: j.abilities.filter((a) => a.chapter <= ch) }))
}

// Loadout check: at most 6, at least half match the primary job's class.
export function loadoutOf(c) {
  const known = c.abilities || []
  return known.length <= 6 ? known : (c.loadout || []).filter((n) => known.includes(n))
}
export function loadoutCheck(c) {
  const list = loadoutOf(c)
  const primary = JOBS.find((j) => j.name === activeJobName(c))
  const same = list.filter((n) => abilityByName(n)?.job.class === primary?.class).length
  const problems = []
  if ((c.abilities || []).length > 6 && list.length < 6) problems.push(`Pick ${6 - list.length} more for your loadout (max 6).`)
  if (list.length > 6) problems.push('More than 6 abilities in the loadout.')
  if (primary && list.length && same * 2 < list.length) problems.push(`At least half must be ${primary.class} abilities (${same} of ${list.length} now).`)
  return { list, same, problems }
}

// Everything still to spend, for badges and the roster.
export function unspent(c) {
  return {
    ap: apTotal(c) - apSpent(c),
    mastery: masteryTotal(c) - masterySpent(c),
    powers: powersAllowed(c) - powersHeld(c),
    actions: actionImprovesAllowed(c) - actionImprovesSpent(c),
    jobs: jobSlots(c) - ownedJobs(c).length,
    choices: [4, 8].filter((L) => c.level >= L && (!c.jobChoice[L] || !c.bondChoice[L])).length,
  }
}

export function classColor(jobName) {
  const j = JOBS.find((x) => x.name === jobName)
  return CLASSES.find((k) => k.name === j?.class)?.color
}

export function bondPowerByKey(key) {
  const [id, ...rest] = (key || '').split(':')
  const name = rest.join(':')
  const b = BONDS.find((x) => x.id === id)
  return b ? { bond: b, power: b.powers.find((p) => p.name === name) } : null
}
