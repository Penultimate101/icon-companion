import { GLOSSARY, keywordDefs, norm } from './data.js'
import { reactive } from 'vue'

// One entry per keyword: plain definition first (from summaries/keywords.json), book text second.
const entries = new Map()

function baseOf(term) {
  return term
    .replace(/\s*\[D\]/, '')
    .replace(/\s*\(\+\)/, '')
    .replace(/\s+X$/, '')
    .replace(/\s+of X$/, '')
    .trim()
}

for (const g of GLOSSARY) {
  const key = norm(baseOf(g.term))
  entries.set(key, { term: g.term, base: baseOf(g.term), book: g.text, plain: null, page: null, note: null })
}
for (const [k, r] of keywordDefs) {
  const key = norm(baseOf(r.term))
  const e = entries.get(key) || { term: r.term, base: baseOf(r.term), book: null }
  e.plain = r.definition
  e.page = r.page
  e.note = r.note || null
  e.usedBy = r.used_by || []
  entries.set(key, e)
}
// Common alternate spellings in the book.
const ALIASES = { blind: 'blinded', 'critical hit': 'critical hit', 'hatred': 'hatred of' }

export function lookup(word) {
  const w = norm(word)
  if (entries.has(w)) return entries.get(w)
  for (const [k, v] of entries) {
    if (w.startsWith(k) && /^(s|es|ed|d|ing)?$/.test(w.slice(k.length))) return v
  }
  const stem = w.replace(/(ed|d|s|es|ing)$/, '')
  if (entries.has(stem)) return entries.get(stem)
  if (ALIASES[w] && entries.has(ALIASES[w])) return entries.get(ALIASES[w])
  return null
}

export const allKeywords = () => [...entries.values()].sort((a, b) => a.base.localeCompare(b.base))

// Regex over all bases, longest first, with optional suffixes and an optional number.
const bases = [...new Set([...entries.values()].map((e) => e.base))]
  .filter((b) => b.length > 2)
  .sort((a, b) => b.length - a.length)
  .map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
const RE = new RegExp(`\\b(${bases.join('|')})(s|es|ed|d|ing)?(\\s\\+?\\d+)?\\b`, 'gi')

// Split text into plain and keyword segments.
export function segments(text) {
  if (!text) return []
  const out = []
  let last = 0
  for (const m of text.matchAll(RE)) {
    const e = lookup(m[1] + (m[2] || ''))
    if (!e) continue
    if (m.index > last) out.push({ t: text.slice(last, m.index) })
    out.push({ t: m[0], k: e })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ t: text.slice(last) })
  return out
}

// Keywords used in a set of texts, for a playbook's keyword box.
export function keywordsIn(texts) {
  const found = new Map()
  for (const t of texts) {
    for (const s of segments(t)) if (s.k) found.set(s.k.base, s.k)
  }
  return [...found.values()].sort((a, b) => a.base.localeCompare(b.base))
}

// Shared tooltip state.
export const tip = reactive({ entry: null, x: 0, y: 0, pinned: false })

// How a definition is shown everywhere (tooltips, compendium, sheet, quick reference).
// 'book-first': the book's wording leads; a plain note follows where we have one.
// 'plain-first': the plain summary leads; the book wording sits behind a click.
export const KW_MODE = 'book-first'
export function defOf(e) {
  if (!e) return { main: '', extra: null }
  if (KW_MODE === 'plain-first') return { main: e.plain || e.book, extra: e.plain && e.book ? e.book : null }
  return { main: e.book || e.plain, extra: e.book && e.plain ? e.plain : null }
}
