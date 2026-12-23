// A session's log as plain text, in order, to write a recap from.
import { OUTCOMES } from './rolls.js'

const time = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const indent = (text) => text.trim().split('\n').join('\n  ')

export const outcomeLabel = (kind, id) => (OUTCOMES[kind] || OUTCOMES.action).find((o) => o.id === id)?.label ?? ''

export function describe(entry) {
  if (entry.kind === 'post') return `${entry.who}: ${entry.title ? `[${entry.title}] ` : ''}${entry.text}`
  if (entry.kind === 'roll') {
    const how = entry.roll === 'fortune' ? 'fortune roll' : `${entry.risk}, ${entry.effect} effect`
    const results = entry.people
      .filter((p) => p.result)
      .map((p) => `${p.name}: ${outcomeLabel(entry.roll, p.result)}${p.dice ? ` (${p.dice.join(', ')})` : ''}`)
      .join('; ')
    const stakes = entry.stakes ? ` ${/[.!?]$/.test(entry.stakes) ? entry.stakes : entry.stakes + '.'}` : ''
    return `Roll ${entry.action} (${how}).${stakes} ${results || `Asked: ${entry.people.map((p) => p.name).join(', ') || 'everyone'}`}`
  }
  if (entry.kind === 'clock') return `Clock "${entry.name}" went from ${entry.from} to ${entry.to} of ${entry.len}${entry.to >= entry.len ? ' (full)' : ''}`
  if (entry.kind === 'line') return `${entry.who}: ${entry.text}`
  if (entry.kind === 'said') return `${entry.who || 'Someone'} said: "${entry.text}"`
  if (entry.kind === 'chat') return `Discord chat:\n${entry.text}`
  return entry.text
}

export function recapText(session, { clocks = [], later = [] } = {}) {
  const lines = [`# ${session.name}`, new Date(session.started).toLocaleDateString([], { dateStyle: 'long' }), '', '## What happened, in order', '']
  // Posts that were taken back or never arrived didn't happen for the players.
  const happened = session.log.filter((e) => e.kind !== 'post' || !['removed', 'failed'].includes(e.discord?.status))
  for (const entry of happened) lines.push(`- ${time(entry.at)} ${indent(describe(entry))}`)
  if (!happened.length) lines.push('- Nothing logged yet.')
  const kept = later.filter((l) => l.session === session.id)
  if (kept.length) lines.push('', '## Kept for a later pay-off', '', ...kept.map((l) => `- ${l.who ? `${l.who}: ` : ''}${indent(l.text)}`))
  if (clocks.length) lines.push('', '## Clocks now', '', ...clocks.map((c) => `- ${c.name}: ${c.value} of ${c.len}`))
  return lines.join('\n') + '\n'
}
