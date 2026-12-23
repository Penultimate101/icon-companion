// The GM page's data: one campaign per browser. Discord links are kept apart from it, so an
// export file never contains one.
import { nextTick, reactive, ref, toRaw, watch } from 'vue'
import { state, party, partyMembers, actionRatings } from '../store.js'
import { migrate } from '../advance.js'
import { DiscordClient, parseLink, publicPicture } from './discord.js'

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
    cast: [], // {id, name, picture, notes, here}
    clocks: [], // {id, name, len, value, notes}
    later: [], // {id, text, who, at, session, paid}
    players: [], // names of characters whose sheets aren't in this browser
    draft: blankDraft(), // the post being written, so a reload doesn't lose it
    prefs: { diceCommand: '!r' },
  }
}
function blankDraft() {
  return { name: 'Narrator', picture: '', title: '', text: '', quote: true }
}

// Fill in anything a file or an older save is missing.
function tidy(raw) {
  const gm = Object.assign(blankGm(), raw)
  gm.prefs = Object.assign(blankGm().prefs, raw.prefs)
  gm.draft = Object.assign(blankDraft(), raw.draft)
  for (const key of ['sessions', 'cast', 'clocks', 'later', 'players']) if (!Array.isArray(gm[key])) gm[key] = []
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
// `unanswered` lists the webhooks whose answers Discord doesn't let this page read.
export const links = reactive(Object.assign({ story: '', rolls: '', unanswered: [] }, read(LINKS_KEY)))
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
  if (event.key === LINKS_KEY && event.newValue) Object.assign(links, JSON.parse(event.newValue))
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

// kinds: post, roll, clock, note, said, chat
export function log(kind, entry) {
  const list = session().log
  list.push({ id: uid(), at: Date.now(), kind, ...entry })
  return list.at(-1)
}

export function keepForLater({ text, who = '' }) {
  gm.later.unshift({ id: uid(), text, who, at: Date.now(), session: gm.current, paid: false })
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

// Rolls use the story link when they have none of their own.
export const linkFor = (kind) => (kind === 'rolls' && parseLink(links.rolls)) || parseLink(links.story)

const working = new Set() // webhooks that have answered since the page opened
export const isUnanswered = (link) => links.unanswered.includes(link.id)

// Find out, without posting, whether Discord's answers reach this page. Returns the webhook's name,
// or null when they don't. Throws when Discord does answer and refuses the link.
export async function checkLink(link) {
  try {
    const name = await client.check(link)
    working.add(link.id)
    links.unanswered = links.unanswered.filter((id) => id !== link.id)
    return name
  } catch (error) {
    if (!error.unanswered) throw error
    if (!isUnanswered(link)) links.unanswered.push(link.id)
    return null
  }
}

// Send messages in order and record how it went on the log entry. Returns the messages that didn't go out.
export async function send(entry, { channel = 'story', name, picture = '', messages }) {
  const link = linkFor(channel)
  entry.discord = { status: 'sending', ids: entry.discord?.ids || [], webhook: link?.id, thread: link?.threadId, why: '' }
  let sent = 0
  try {
    if (!link) throw new Error('Connect a Discord channel first.')
    if (!isUnanswered(link) && !working.has(link.id)) await checkLink(link)
    const unanswered = isUnanswered(link)
    for (const content of messages) {
      const message = { name, picture: publicPicture(picture), content }
      if (unanswered) await client.postUnanswered(link, message)
      else {
        const id = await client.post(link, message)
        if (id) entry.discord.ids.push(id)
      }
      sent++
    }
    entry.discord.status = unanswered ? 'unconfirmed' : 'sent'
  } catch (error) {
    entry.discord.status = sent ? 'partly' : 'failed'
    entry.discord.why = error.message
    if (error.unanswered) {
      // Sending it again by itself could post it twice, so the GM decides.
      if (!isUnanswered(link)) links.unanswered.push(link.id)
      entry.discord.why = 'Discord didn’t answer. Look in the channel. If the post isn’t there, post it again: the page will now send it another way.'
    }
  }
  return messages.slice(sent)
}

// The link a past post went out with, if this browser still has it.
function linkOf(entry) {
  const known = [links.story, links.rolls].map(parseLink).filter((link) => link && link.id === entry.discord?.webhook)
  return known.length ? { ...known[0], threadId: entry.discord.thread ?? null } : null
}
export const canTakeBack = (entry) => !!entry.discord?.ids.length && entry.discord.status !== 'sending' && !!linkOf(entry)

export async function takeBack(entry) {
  const link = linkOf(entry)
  if (!link) return
  try {
    while (entry.discord.ids.length) {
      await client.remove(link, entry.discord.ids.at(-1))
      entry.discord.ids.pop()
    }
    entry.discord.status = 'removed'
    entry.discord.why = ''
  } catch (error) {
    entry.discord.why = error.message
  }
}

/* ---- moving to another computer ---- */

const FILE_KIND = 'icon-companion-gm'

export function exportFile() {
  return JSON.stringify({ kind: FILE_KIND, version: 1, exported: Date.now(), gm, characters: state.characters, party }, null, 1)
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

// Replace the GM page and party with the file's. Characters in the file replace the same
// characters here, and characters that are only in this browser stay.
export function applyFile(file) {
  localStorage.setItem(UNDO_KEY, JSON.stringify({ gm, characters: state.characters, party }))
  replace(file.gm)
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
  localStorage.removeItem(UNDO_KEY)
  save()
}
