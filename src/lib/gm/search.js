// One search over keywords, the quick reference and the whole rulebook.
import RULEBOOK from '../../data/rulebook.json'
import { REFERENCE } from '../../data/reference.js'
import { allKeywords, defOf } from '../keywords.js'
import { norm } from '../data.js'

const LIMIT = 20
const HEADINGS = new Set(['h3', 'h4', 'h5'])
const bare = (text) => (text || '').replace(/\*\*|_/g, '')
const textOf = (block) => (block.rows ? block.rows.flat().join(' ') : bare(block.x))

function keywordEntries() {
  return allKeywords().map((k) => {
    const def = defOf(k)
    return { from: 'Keyword', title: k.term, page: k.page, text: [def.extra, def.main].filter(Boolean).join('\n') }
  })
}
function referenceEntries() {
  return REFERENCE.flatMap((group) =>
    group.entries.map((e) => ({ from: group.id === 'appendix' ? 'FAQ' : 'Quick reference', title: e.title, page: e.page, text: [e.summary, ...(e.body || [])].join('\n') })),
  )
}
// The rulebook, one entry per heading, so a result is short enough to read at the table.
function rulebookEntries() {
  const out = []
  for (const chapter of RULEBOOK) {
    for (const section of chapter.sections) {
      let part = null
      const open = (title, page) => out.push((part = { from: chapter.title, title, page, blocks: [], to: { path: `/rules/${chapter.id}`, query: { s: section.id } } }))
      open(section.title, section.blocks[0]?.p)
      for (const block of section.blocks) {
        if (HEADINGS.has(block.t)) open(block.x, block.p)
        else part.blocks.push(block)
      }
    }
  }
  return out.filter((e) => e.blocks.length)
}

let index = null
function build() {
  return [...keywordEntries(), ...referenceEntries(), ...rulebookEntries()].map((entry, i) => ({
    ...entry,
    id: i,
    nTitle: norm(entry.title),
    nText: norm(entry.blocks ? entry.blocks.map(textOf).join(' ') : entry.text),
  }))
}

// Best matches first: the title itself, titles that start with the words, titles that hold them, then the text.
export function searchRules(query) {
  const q = norm(query)
  const words = q.split(/\s+/).filter((w) => w.length > 1)
  if (!words.length) return []
  index ??= build()
  const rank = (e) => {
    if (e.nTitle === q) return 0
    if (e.nTitle.startsWith(q)) return 1
    if (words.every((w) => e.nTitle.includes(w))) return 2
    return words.every((w) => e.nTitle.includes(w) || e.nText.includes(w)) ? 3 : null
  }
  return index
    .map((e) => ({ e, r: rank(e) }))
    .filter((x) => x.r != null)
    .sort((a, b) => a.r - b.r || a.e.id - b.e.id)
    .slice(0, LIMIT)
    .map((x) => x.e)
}
