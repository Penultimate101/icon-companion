import { GLOSSARY, keywordDefs, norm } from './data.js'
import BOOK_EXTRA from '../data/keywords-book-extra.json'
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
  if (!e.book && BOOK_EXTRA[r.term]) e.book = BOOK_EXTRA[r.term]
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

// Same book text under two names (Blind/Blinded, [D]/Damage die): list it once, keeping the one with a page.
export const allKeywords = () => {
  const byText = new Map()
  for (const e of entries.values()) {
    const k = e.book || e.term
    const prev = byText.get(k)
    if (!prev || (!prev.page && e.page)) byText.set(k, e)
  }
  return [...byText.values()].sort((a, b) => a.base.localeCompare(b.base))
}

// Regex over all bases, longest first, with optional suffixes and an optional number.
const bases = [...new Set([...entries.values()].map((e) => e.base))]
  .filter((b) => b.length > 2)
  .sort((a, b) => b.length - a.length)
  .map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
const RE = new RegExp(`\\b(${bases.join('|')})(s|es|ed|d|ing)?(\\s\\+?\\d+)?\\b`, 'gi')

// Many ICON terms are also everyday English ("effect", "cover", "line", "dash").
// Link a word only where it is used as the rule (Heinrich, 16 Dec 2026):
//   num:   only with its number, the way the book writes the rule (Dash 2, Arc 3, Shove 1)
//   label: only as an ability label ("Charge:", "Heroic:")
//   prev/next: only beside the words that make it the rule ("gain counter", "divine damage")
//   never: too common to link at all (still in the Compendium's keyword list)
const NUM = /^\s\+?\d/
const CONTEXT = {
  Effect: 'never', Object: 'never', Status: 'never', Aether: 'never', Plant: 'never', Beast: 'never', Shadow: 'never', Ongoing: 'never',
  Arc: 'num', Line: 'num', Burst: 'num', Aura: 'num', Dash: 'num', Rush: 'num', Teleport: 'num', Shove: 'num', Interrupt: 'num', Infuse: 'num', Armor: 'num',
  Charge: 'label', Heroic: 'label', Delay: 'label', Combo: 'label',
  Blast: { prev: /\b(small|medium|large)\s+$/i },
  Counter: { prev: /\b(gains?|has|have|with|grants?)\s+$/i, label: true },
  Divine: { next: /^\s+damage/i },
  Cover: { prev: /\b(in|into|behind|half|full|from|grants?|gains?|provides?|ignores?|ignoring)\s+$/i },
  Save: { notNext: /^\s+(a|an|the|your|their|our|some|it|them|him|her|movement|for|up)\b/i, notPrev: /[‘'"]$/ },
}
function inContext(e, m, text) {
  const rule = CONTEXT[e.base] ?? CONTEXT[e.base[0].toUpperCase() + e.base.slice(1).toLowerCase()]
  if (!rule) return true
  const end = m.index + m[0].length
  const before = text.slice(Math.max(0, m.index - 24), m.index)
  const after = text.slice(end, end + 24)
  const isLabel = /^\s*:/.test(after) || /^\s*\*\*\s*:/.test(after)
  if (rule === 'never') return false
  if (rule === 'num') return !!m[3] || NUM.test(after)
  if (rule === 'label') return isLabel || (e.base === 'Charge' && /^charged$/i.test(m[1] + (m[2] || '')))
  if (rule.label && isLabel) return true
  if (rule.prev && !rule.prev.test(before)) return false
  if (rule.next && !rule.next.test(after)) return false
  if (rule.notNext && rule.notNext.test(after)) return false
  if (rule.notPrev && rule.notPrev.test(before)) return false
  return true
}

// Split text into plain and keyword segments.
export function segments(text) {
  if (!text) return []
  const out = []
  let last = 0
  for (const m of text.matchAll(RE)) {
    const e = lookup(m[1] + (m[2] || ''))
    if (!e || !inContext(e, m, text)) continue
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
export const tip = reactive({ entry: null, anchor: null, pointerY: 0, n: 0, pinned: false })

// Definitions show the book's wording (Heinrich, 15 Dec 2026). A short plain note is added
// only for the few long, fiddly entries listed here. Book-conflict notes are GM-facing and
// are kept in the data but not shown.
export const SHORT_NOTES = new Set(['Bomb', 'Wild card', 'Vigilance', 'Summon', 'Combo', 'Interrupt'])
export function defOf(e) {
  if (!e) return { main: '', extra: null }
  return { main: e.book || e.plain, extra: e.book && e.plain && SHORT_NOTES.has(e.base) ? e.plain : null }
}
