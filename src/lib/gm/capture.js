// What the bot hears in Discord, turned into log entries and roll results. Works on a plain log
// array, so it can be tested on its own.
import { readDice } from './rolls.js'

const OPEN_FOR_MS = 60 * 60 * 1000 // a typed roll answers a prompt from the last hour

// Find a d6 pool in a dice bot's message, such as Avrae's "3d6 (6, 4, 2)" or "2d6kl1 (**1**, ~~5~~)".
export function findPool(text) {
  const clean = text.replace(/[*_~`]/g, '').replace(/\\/g, '')
  const m = /(\d{1,2})d6\s*(k[hl]?\d*)?[^\n([]{0,20}[([]\s*(\d(?:\s*[,+ ]\s*\d)*)\s*[)\]]/i.exec(clean)
  if (!m) return null
  const dice = m[3].split(/[\s,+]+/).map(Number)
  if (dice.length !== Number(m[1]) || dice.some((d) => d < 1 || d > 6)) return null
  const lowest = /^kl/i.test(m[2] || '')
  return { dice, pool: lowest ? 0 : dice.length }
}

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

// Who among `people` rolled, given the names and the Discord accounts the message points to.
function rollerAmong(people, { names, users, known }) {
  const open = people.filter((p) => !p.result)
  return (
    open.find((p) => names.some((name) => name && same(name, p.name))) ||
    open.find((p) => users.some((id) => known[id] && same(known[id], p.name))) ||
    (people.length === 1 && people[0].name !== 'Everyone' ? open[0] : null) ||
    null
  )
}

export function addLine(log, message, { makeId, channel }) {
  if (log.some((e) => e.message === message.id)) return null
  const files = message.files?.length ? `[${message.files.join(', ')}]` : ''
  const text = [message.text, files].filter(Boolean).join('\n')
  if (!text) return null
  const entry = { id: makeId(), at: message.at, kind: 'line', who: message.who, text, message: message.id, user: message.user, place: message.channel, channel }
  // Missed lines can arrive late, so put each one where it belongs.
  let at = log.length
  while (at > 0 && log[at - 1].at > entry.at) at--
  log.splice(at, 0, entry)
  return entry
}

export function editLine(log, message) {
  const entry = log.find((e) => e.kind === 'line' && e.message === message.id)
  if (entry && message.text) entry.text = message.text
}

export function dropLines(log, ids) {
  for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'line' && ids.includes(log[i].message)) log.splice(i, 1)
}

// A dice bot posted: fill in the newest open prompt in that channel. Returns what was filled in,
// or leaves the roll on the prompt for the GM to assign when it's unclear whose it is.
export function matchTyped(log, message, known) {
  if (!message.bot) return null
  const found = findPool(message.text)
  if (!found) return null
  const prompts = log.filter((e) => e.kind === 'roll' && e.place === message.channel && message.at - e.at < OPEN_FOR_MS && message.at >= e.at - 5000 && !['failed', 'removed'].includes(e.discord?.status))
  const outcome = readDice(found.dice, found.pool)
  // Dice bots mention the player, reply to them, or answer the command posted just before.
  const before = log.filter((e) => e.kind === 'line' && e.at <= message.at && e.message !== message.id && e.place === message.channel).at(-1)
  const asker = before && message.at - before.at < 10000 && /\d*d6/i.test(before.text) ? before : null
  const mentions = message.mentions || []
  const names = [...mentions.map((m) => m.name), asker?.who, message.who].filter(Boolean)
  const users = [...mentions.map((m) => m.id), asker?.user].filter(Boolean)
  for (const prompt of prompts.reverse()) {
    const person = rollerAmong(prompt.people, { names, users, known })
    if (person) {
      Object.assign(person, { result: outcome, dice: found.dice })
      return { prompt, person, user: users[0] ?? null }
    }
  }
  const prompt = prompts.find((e) => e.people.some((p) => !p.result))
  if (prompt) (prompt.loose ??= []).push({ who: names[0], user: users[0] ?? null, dice: found.dice, result: outcome })
  return null
}

// The Roll button was used.
export function fillRolled(log, roll) {
  const prompt = log.find((e) => e.kind === 'roll' && e.discord?.ids.includes(roll.prompt))
  if (!prompt) return
  let person = prompt.people.find((p) => same(p.name, roll.name))
  if (!person) {
    if (prompt.people.length === 1 && prompt.people[0].name === 'Everyone' && !prompt.people[0].result) prompt.people.pop()
    prompt.people.push({ name: roll.name, result: null })
    person = prompt.people.at(-1)
  }
  Object.assign(person, { result: roll.outcome, dice: roll.dice })
}
