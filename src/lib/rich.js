import { segments } from './keywords.js'

// Splits **bold** and _italic_ runs out of a line of book text.
export function richParts(text) {
  return (text || '')
    .split(/(\*\*[^*]+\*\*|(?<![\w])_[^_]+_(?![\w]))/)
    .filter(Boolean)
    .map((t) =>
      t.startsWith('**') && t.endsWith('**') && t.length > 4
        ? { k: 'b', t: t.slice(2, -2) }
        : t.startsWith('_') && t.endsWith('_') && t.length > 2
          ? { k: 'i', t: t.slice(1, -1) }
          : { k: 'n', t: t.replace(/\*\*/g, '') },
    )
    .map((p) => ({ ...p, lead: /^\s/.test(p.t), trail: /\s$/.test(p.t) }))
}

// Keyword bases in a run of texts, in reading order.
export function keywordOrder(texts) {
  const out = []
  for (const t of texts) for (const s of segments(t)) if (s.k) out.push(s.k.base)
  return out
}

// For a list of blocks read in order, which keywords each block may link:
// only the first mention of each keyword gets a tooltip.
export function firstMentions(blockTexts) {
  const seen = new Set()
  return blockTexts.map((parts) => {
    const allow = new Set()
    for (const base of keywordOrder(parts)) if (!seen.has(base)) { seen.add(base); allow.add(base) }
    return allow
  })
}
