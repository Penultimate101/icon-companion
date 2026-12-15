import bonds from '../data/bonds.json'
import jobs from '../data/jobs.json'
import classes from '../data/classes.json'
import glossary from '../data/glossary.json'

// Plain-language summaries are optional files dropped into src/data/summaries/.
const summaryFiles = import.meta.glob('../data/summaries/*.json', { eager: true, import: 'default' })

export const BONDS = bonds
export const JOBS = jobs
export const CLASSES = classes
export const GLOSSARY = glossary

const norm = (s) => (s || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()

const powerSummaries = new Map()
const jobSummaries = new Map()
const keywordDefs = new Map()

for (const [path, data] of Object.entries(summaryFiles)) {
  if (!Array.isArray(data)) continue
  if (path.includes('bond-powers')) {
    for (const r of data) powerSummaries.set(norm(r.bond).replace(/^the /, '') + '|' + norm(r.power), r.summary)
  } else if (path.includes('jobs')) {
    for (const r of data) jobSummaries.set(norm(r.job) + '|' + norm(r.name), r)
  } else if (path.includes('keywords')) {
    for (const r of data) keywordDefs.set(norm(r.term), r)
  }
}

function firstSentence(t) {
  if (!t) return ''
  const s = t.replace(/\s+/g, ' ').trim()
  const m = s.match(/^(.{20,200}?[.!])(\s|$)/)
  return m ? m[1] : s.length > 160 ? s.slice(0, 157) + '…' : s
}

export function powerSummary(bondId, powerName, fallbackText) {
  return powerSummaries.get(norm(bondId) + '|' + norm(powerName)) || null
}

export function jobItemSummary(jobName, itemName) {
  const k = norm(jobName) + '|'
  return (jobSummaries.get(k + norm(itemName)) || jobSummaries.get(k + norm(itemName).replace(/\s*\(.*\)$/, '')))?.summary || null
}

export function abilitySummary(job, ability) {
  const s = jobItemSummary(job.name, ability.name)
  if (s) return { text: s, plain: true }
  const effect = ability.rules.find((r) => /^(Effect|Attack|Stance|Mark|Summon)/i.test(r.label))
  return { text: firstSentence(effect ? `${effect.label}: ${effect.text}` : ability.flavor), plain: false }
}

export { firstSentence, keywordDefs, norm }
