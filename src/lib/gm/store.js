// The GM page's data: one campaign per browser. Discord links are kept apart from it, because some
// of what goes with them belongs to one browser only. An export has both, so it must stay private.
import { nextTick, reactive, ref, toRaw, watch } from 'vue'
import { state, party, partyMembers, actionRatings } from '../store.js'
import { migrate } from '../advance.js'
import { DiscordClient, parseLink, publicPicture } from './discord.js'
import { channelFor, readChannels } from './channels.js'
import { botReady, request, tell } from './bridge.js'
import { addLine, dropLines, editLine, fillRolled, matchTyped } from './capture.js'
import { OUTCOMES } from './rolls.js'

const KEY = 'icon-companion.gm.v1'
const LINKS_KEY = 'icon-companion.gm.links.v1'
const UNDO_KEY = 'icon-companion.gm.undo.v1'
const SAVE_DELAY = 300

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
const copy = (value) => JSON.parse(JSON.stringify(value))

/* ---- what is stored ---- */

function blankSession(number = 1) {
  return { id: uid(), name: `Session ${number}`, started: Date.now(), scenes: [blankScene()], log: [] }
}
export function blankScene(title = '') {
  return { id: uid(), title, text: '', done: false }
}
function blankGm() {
  const session = blankSession()
  return {
    version: 1,
    updated: 0,
    current: session.id,
    sessions: [session],
    narrator: { name: 'Narrator', picture: '' },
    stored: [], // descriptions for later: {id, title, text, name, picture, quote, posted}, name '' is the narrator
    cast: [], // {id, name, picture, notes, here}
    clocks: [], // {id, name, len, value, notes}
    later: [], // {id, text, who, at, session, paid}
    players: [], // names of characters whose sheets aren't in this browser
    draft: blankDraft(), // the post being written, so a reload doesn't lose it
  }
}
function blankDraft() {
  return { name: 'Narrator', picture: '', title: '', text: '', quote: true, stored: '' } // stored: the description it was loaded from
}

// Fill in anything a file or an older save is missing.
function tidy(raw) {
  const gm = Object.assign(blankGm(), raw)
  gm.draft = Object.assign(blankDraft(), raw.draft)
  gm.narrator = Object.assign(blankGm().narrator, raw.narrator)
  for (const key of ['sessions', 'stored', 'cast', 'clocks', 'later', 'players']) if (!Array.isArray(gm[key])) gm[key] = []
  if (!gm.sessions.length) gm.sessions = [blankSession()]
  for (const s of gm.sessions) {
    if (!Array.isArray(s.log)) s.log = []
    if (!s.scenes?.length) s.scenes = [blankScene()]
    // A post that was on its way when the page closed can't be finished.
    for (const e of s.log) if (e.discord?.status === 'sending') e.discord.status = 'unknown'
  }
  if (!gm.sessions.some((s) => s.id === gm.current)) gm.current = gm.sessions.at(-1).id
  return gm
}

function read(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key))
    return raw && typeof raw === 'object' ? raw : null
  } catch {
    return null
  }
}

export const gm = reactive(tidy(read(KEY) || {}))
export const links = reactive(readChannels(read(LINKS_KEY)))
export const saveProblem = ref(false)

/* ---- saving ---- */

let timer = null
let replacing = false

function save() {
  clearTimeout(timer)
  timer = null
  try {
    localStorage.setItem(KEY, JSON.stringify(gm))
    saveProblem.value = false
  } catch {
    saveProblem.value = true // the browser's storage is full or switched off
  }
}
watch(
  gm,
  () => {
    if (replacing) return
    toRaw(gm).updated = Date.now() // raw, so stamping the change isn't itself a change
    clearTimeout(timer)
    timer = setTimeout(save, SAVE_DELAY)
  },
  { deep: true },
)
watch(links, () => localStorage.setItem(LINKS_KEY, JSON.stringify(links)), { deep: true })

function replace(raw) {
  replacing = true
  Object.assign(gm, tidy(copy(raw)))
  nextTick(() => (replacing = false))
}

addEventListener('pagehide', () => timer && save())
// The same page open in a second tab: take over what it saved instead of overwriting it.
addEventListener('storage', (event) => {
  if (event.key === KEY && event.newValue) {
    clearTimeout(timer)
    timer = null
    replace(JSON.parse(event.newValue))
  }
  if (event.key === LINKS_KEY && event.newValue) Object.assign(links, readChannels(JSON.parse(event.newValue)))
})

/* ---- sessions and the log ---- */

export const session = () => gm.sessions.find((s) => s.id === gm.current)

export function startSession() {
  const next = blankSession(gm.sessions.length + 1)
  // Scenes that didn't come up move along with you.
  const unused = session().scenes.filter((s) => !s.done && (s.title.trim() || s.text.trim()))
  if (unused.length) next.scenes = copy(unused).map((s) => ({ ...s, id: uid() }))
  gm.sessions.push(next)
  gm.current = next.id
}

// kinds: post, roll, clock, note, said, chat (pasted), line (heard by the bot)
export function log(kind, entry) {
  const list = session().log
  list.push({ id: uid(), at: Date.now(), kind, ...entry })
  return list.at(-1)
}

export function keepForLater({ text, who = '' }) {
  gm.later.unshift({ id: uid(), text, who, at: Date.now(), session: gm.current, paid: false })
}

/* ---- the narrator and stored descriptions ---- */

export function setNarrator({ name = gm.narrator.name, picture = gm.narrator.picture }) {
  const speaking = gm.draft.name === gm.narrator.name
  gm.narrator = { name: name.trim() || 'Narrator', picture: picture.trim() }
  if (speaking) Object.assign(gm.draft, gm.narrator)
}

const hasWords = ({ title, text }) => !!(title.trim() || text.trim())
const loadedFrom = () => gm.stored.find((d) => d.id === gm.draft.stored)

// Is there something in the post box that would be lost if it were replaced?
export function draftUnsaved() {
  const from = loadedFrom()
  return hasWords(gm.draft) && !(from && from.title === gm.draft.title && from.text === gm.draft.text)
}

// Put the post box's words on the list, or back into the description they came from.
export function storeDraft() {
  if (!hasWords(gm.draft)) return
  const { name, picture, title, text, quote } = gm.draft
  const speaker = name === gm.narrator.name ? { name: '', picture: '' } : { name, picture }
  const from = loadedFrom()
  if (from) Object.assign(from, { title, text, quote, ...speaker })
  else gm.stored.push({ id: uid(), title, text, quote, ...speaker, posted: 0 })
}

export function loadStored(d) {
  const speaker = d.name ? { name: d.name, picture: d.picture } : gm.narrator
  Object.assign(gm.draft, { title: d.title, text: d.text, quote: d.quote, stored: d.id, ...speaker })
}

export function markPosted() {
  const from = loadedFrom()
  if (from) from.posted = Date.now()
}

/* ---- clocks ---- */

const SAME_MOVE_MS = 60000

export function setClock(clock, value) {
  const from = clock.value
  clock.value = Math.max(0, Math.min(clock.len, value))
  if (clock.value === from) return
  // Several clicks in a row are one move, so they make one line in the log.
  const last = session().log.at(-1)
  if (last?.kind === 'clock' && last.clock === clock.id && Date.now() - last.at < SAME_MOVE_MS) {
    last.to = clock.value
    last.at = Date.now()
    if (last.to === last.from) session().log.pop()
  } else {
    log('clock', { clock: clock.id, name: clock.name, len: clock.len, from, to: clock.value })
  }
}

/* ---- players ---- */

// Characters on the Party page, or every character in this browser when the party is empty,
// then the names the GM typed in. `rating` is null for those, because we don't have their sheet.
export function people(action) {
  const sheets = partyMembers().length ? partyMembers() : state.characters
  const ratingOf = (c) => {
    const burdens = (c.track?.burdens || []).filter((b) => (b.actions || []).includes(action)).length
    return Math.max(0, (actionRatings(c)[action] || 0) - burdens)
  }
  return [
    ...sheets.filter((c) => c.name).map((c) => ({ id: c.id, name: c.name, rating: ratingOf(c) })),
    ...gm.players.map((name) => ({ id: 'name:' + name, name, rating: null })),
  ]
}

/* ---- Discord ---- */

export const client = new DiscordClient()

export const channelOf = (use) => channelFor(links, use)

// Send messages in order and record how it went on the log entry. Returns the messages that didn't go out.
export async function send(entry, { use = 'post', name, picture = '', messages }) {
  const channel = channelOf(use)
  const link = parseLink(channel?.url)
  entry.discord = { status: 'sending', channel: channel?.name, ids: entry.discord?.ids || [], webhook: link?.id, thread: link?.threadId, why: '' }
  let sent = 0
  try {
    if (!link) throw new Error('Connect a Discord channel first.')
    for (const content of messages) {
      const id = await client.post(link, { name, picture: publicPicture(picture), content })
      if (id) entry.discord.ids.push(id)
      sent++
    }
    entry.discord.status = 'sent'
  } catch (error) {
    entry.discord.status = sent ? 'partly' : 'failed'
    entry.discord.why = error.message
  }
  return messages.slice(sent)
}

// The link a past post went out with, if this browser still has it.
function linkOf(entry) {
  const known = links.channels.map((c) => parseLink(c.url)).filter((link) => link.id === entry.discord?.webhook)
  return known.length ? { ...known[0], threadId: entry.discord.thread ?? null } : null
}
export const canTakeBack = (entry) =>
  !!entry.discord?.ids.length && entry.discord.status !== 'sending' && (entry.discord.bot ? botReady() : !!linkOf(entry))

export async function takeBack(entry) {
  const link = linkOf(entry)
  if (!link && !entry.discord.bot) return
  try {
    while (entry.discord.ids.length) {
      const id = entry.discord.ids.at(-1)
      if (entry.discord.bot) await request({ type: 'remove', channel: entry.place, id })
      else await client.remove(link, id)
      entry.discord.ids.pop()
    }
    entry.discord.status = 'removed'
    entry.discord.why = ''
  } catch (error) {
    entry.discord.why = error.message
  }
}

// Ask for a roll. The bot posts it with a Roll button; without the bot it goes out as plain text.
export async function sendPrompt(entry, content) {
  const channel = channelOf('rolls')
  entry.place = channel?.place
  if (!botReady() || !channel?.place) return send(entry, { use: 'rolls', name: 'Dice', messages: [content] })
  entry.discord = { status: 'sending', channel: channel.name, ids: [], bot: true, why: '' }
  const people = entry.people.map((p) => p.name).filter((name) => name !== 'Everyone')
  const outcomes = Object.fromEntries(OUTCOMES[entry.roll].map((o) => [o.id, o.label]))
  try {
    const { id } = await request({ type: 'ask', channel: channel.place, content, action: entry.action, people, outcomes })
    entry.discord.ids.push(id)
    entry.discord.status = 'sent'
    return []
  } catch (error) {
    Object.assign(entry.discord, { status: 'failed', why: error.message })
    return [content]
  }
}

/* ---- the bot, through the City Bridge helper ---- */

const CATCH_UP_MS = 12 * 60 * 60 * 1000
const DISCORD_EPOCH = 1420070400000n
const sentAt = (id) => Number((BigInt(id) >> 22n) + DISCORD_EPOCH)

// Tell the helper which channels to listen to, and where we left off. After a long gap start fresh,
// so last week's chatter doesn't land in tonight's log.
export async function watchChannels() {
  for (const channel of links.channels) {
    if (!channel.place) channel.place = (await client.check(parseLink(channel.url)).catch(() => ({}))).place
  }
  const { seen } = links.bridge
  const recent = (id) => (seen[id] && Date.now() - sentAt(seen[id]) < CATCH_UP_MS ? seen[id] : undefined)
  const places = [...new Set(links.channels.map((c) => c.place).filter(Boolean))]
  tell({ type: 'watch', channels: places.map((id) => ({ id, after: recent(id) })) })
}

export function hear(event) {
  const log = session().log
  if (event.type === 'rolled') return fillRolled(log, event)
  if (event.type === 'edit') return editLine(log, event.message)
  if (event.type === 'delete') return dropLines(log, event.ids)
  if (event.type !== 'message') return
  const { message } = event
  const { bridge } = links
  if (!bridge.seen[message.channel] || BigInt(message.id) > BigInt(bridge.seen[message.channel])) bridge.seen[message.channel] = message.id
  if (links.channels.some((c) => parseLink(c.url).id === message.webhook)) return // posted from this page
  if (log.some((e) => e.message === message.id)) return
  matchTyped(log, message, bridge.players)
  if (bridge.capture) addLine(log, message, { makeId: uid, channel: links.channels.find((c) => c.place === message.channel)?.name })
}

// A typed roll the page couldn't place: the GM says whose it was, and it knows that player from now on.
export function assignRoll(entry, loose, person) {
  Object.assign(person, { result: loose.result, dice: loose.dice })
  entry.loose.splice(entry.loose.indexOf(loose), 1)
  if (loose.user) links.bridge.players[loose.user] = person.name
}

/* ---- moving to another computer ---- */

const FILE_KIND = 'icon-companion-gm'

// The links without what belongs to this browser: its pairing code and how far it has read.
export function sharedLinks() {
  const { channels, post, rolls, bridge } = links
  return { channels, post, rolls, bridge: { capture: bridge.capture, players: bridge.players } }
}
// Take over links from a file. Files from before links were included have none.
function takeLinks(shared) {
  if (!shared) return
  const { bridge, ...rest } = readChannels(copy(shared))
  Object.assign(links, rest)
  Object.assign(links.bridge, { capture: bridge.capture, players: bridge.players })
}

export function exportFile() {
  return JSON.stringify({ kind: FILE_KIND, version: 1, exported: Date.now(), gm, characters: state.characters, party, links: sharedLinks() }, null, 1)
}

export function readFile(text) {
  let file
  try {
    file = JSON.parse(text)
  } catch {
    file = null
  }
  if (file?.kind !== FILE_KIND || !file.gm || typeof file.gm !== 'object' || !Array.isArray(file.gm.sessions)) {
    throw new Error('That isn’t a GM page file. Pick one you made with Export here.')
  }
  return file
}

// Replace the GM page, Discord links and party with the file's. Characters in the file replace the same
// characters here, and characters that are only in this browser stay.
export function applyFile(file, { undo = true } = {}) {
  if (undo) localStorage.setItem(UNDO_KEY, JSON.stringify({ gm, characters: state.characters, party, links: sharedLinks() }))
  replace(file.gm)
  takeLinks(file.links)
  const incoming = (Array.isArray(file.characters) ? file.characters : []).map((c) => migrate(copy(c)))
  const ids = new Set(incoming.map((c) => c.id))
  state.characters.splice(0, Infinity, ...incoming, ...state.characters.filter((c) => !ids.has(c.id)))
  if (file.party && typeof file.party === 'object') Object.assign(party, copy(file.party))
  save()
}

export const canUndoImport = () => !!localStorage.getItem(UNDO_KEY)
export function undoImport() {
  const before = read(UNDO_KEY)
  if (!before) return
  replace(before.gm)
  state.characters.splice(0, Infinity, ...before.characters.map((c) => migrate(c)))
  Object.assign(party, before.party)
  takeLinks(before.links)
  localStorage.removeItem(UNDO_KEY)
  save()
}
