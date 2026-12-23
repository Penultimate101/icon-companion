// Posting to a Discord channel through a webhook. Nothing in this file touches the page, so it can be tested on its own.
// The same code runs in the Foundry module (the-city-icon, scripts/discord.mjs).
//
// A webhook link is a password: anyone who has it can post in that channel. It is never logged,
// never put in an error message or an export, and never sent anywhere except to discord.com.

export const MESSAGE_LIMIT = 2000
const NAME_LIMIT = 80
const TIMEOUT_MS = 15000
const MAX_WAITS = 5
const UNANSWERED_GAP_MS = 1200 // slow enough that Discord never has to tell us to wait

const LINK_PATTERN =
  /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/(\d{15,25})\/([\w-]{20,200})\/?(?:\?thread_id=(\d{15,25}))?$/

// Read a pasted webhook link. Returns {id, token, threadId}, or null when it isn't one.
export function parseLink(text) {
  const m = LINK_PATTERN.exec(String(text ?? '').trim())
  return m ? { id: m[1], token: m[2], threadId: m[3] ?? null } : null
}

function endpoint(link, { path = '', wait = false } = {}) {
  const url = new URL(`https://discord.com/api/v10/webhooks/${link.id}/${link.token}${path}`)
  if (wait) url.searchParams.set('wait', 'true')
  if (link.threadId) url.searchParams.set('thread_id', link.threadId)
  return url.href
}

// A name Discord accepts: 1 to 80 characters, without the words it refuses in webhook names.
export function safeName(name) {
  let safe = String(name ?? '').replace(/\s+/g, ' ').trim()
  safe = safe.replace(/discord|clyde/gi, (word) => `${word.slice(0, 3)}-${word.slice(3)}`)
  if (/^(everyone|here)$/i.test(safe)) safe += '.'
  return Array.from(safe).slice(0, NAME_LIMIT).join('').trim() || 'Narrator'
}

// Discord fetches profile pictures itself, so they need a public https address, and it doesn't draw SVGs.
export function publicPicture(address) {
  try {
    const url = new URL(String(address ?? '').trim())
    return url.protocol === 'https:' && !/\.svg$/i.test(url.pathname) ? url.href : null
  } catch {
    return null
  }
}

// Stop Discord from reading *, _, ~, `, | and > in a name as formatting.
export function plain(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim().replace(/[\\*_~`|>#[\]]/g, '\\$&')
}

// Cut text into pieces of at most `limit` characters, at a line, sentence or word end if possible.
function cut(text, limit) {
  const pieces = []
  let rest = text
  while (rest.length > limit) {
    const window = rest.slice(0, limit + 1)
    const sentence = Math.max(
      ...['. ', '! ', '? ', '." ', '.” '].map((end) => {
        const at = window.lastIndexOf(end)
        return at < 0 ? -1 : at + end.length - 1
      }),
    )
    let at = [window.lastIndexOf('\n'), sentence, window.lastIndexOf(' ')].find((end) => end > limit / 2) ?? limit
    if (at === limit && /[\uD800-\uDBFF]/.test(rest[at - 1])) at -= 1 // don't cut an emoji in half
    pieces.push(rest.slice(0, at).trimEnd())
    rest = rest.slice(at).trimStart()
  }
  if (rest) pieces.push(rest)
  return pieces
}

// Turn a title and text into Discord messages: the title as __**Title**__, in-world text in a
// block quote, each message under Discord's 2,000 character limit.
export function buildMessages({ title = '', text = '', quote = false } = {}) {
  const heading = title.trim() ? `__**${title.replace(/\s+/g, ' ').trim()}**__` : ''
  const body = text.replace(/\r\n?/g, '\n').trim()
  if (!body) return heading ? [heading] : []

  const dress = (piece) => (quote ? piece.split('\n').map((line) => `> ${line}`.trimEnd()).join('\n') : piece)
  // Room for the title, and for the quote mark that every line gets.
  const room = MESSAGE_LIMIT - (heading ? heading.length + 1 : 0)
  let limit = room
  let pieces = cut(body, limit)
  while (pieces.some((piece) => dress(piece).length > room)) {
    limit -= 50
    pieces = cut(body, limit)
  }
  return pieces.map((piece, i) => (i === 0 && heading ? `${heading}\n${dress(piece)}` : dress(piece)))
}

// A failed post, with a reason written for the GM. `dead` means the link itself no longer works,
// `unanswered` that the browser got no answer it may read, so the post may or may not have arrived.
export class DiscordError extends Error {
  constructor(message, { dead = false, unanswered = false } = {}) {
    super(message)
    this.name = 'DiscordError'
    this.dead = dead
    this.unanswered = unanswered
  }
}

// Sends requests one at a time per webhook, so posts arrive in order, and waits when Discord says so.
//
// Discord doesn't let every website read its answers (CORS). Posts therefore go out as a plain form,
// which browsers send without asking Discord for permission first, and `postUnanswered` sends one
// without expecting an answer at all.
const PRIVATE = { credentials: 'omit', referrerPolicy: 'no-referrer' }

function form({ name, picture, content }) {
  const message = {
    username: safeName(name),
    content,
    allowed_mentions: { parse: [] }, // names and pasted text can never ping anyone
  }
  if (picture) message.avatar_url = picture
  const data = new FormData()
  data.append('payload_json', JSON.stringify(message))
  return data
}

export class DiscordClient {
  #fetch
  #sleep
  #queues = new Map()

  constructor({ fetch = (...args) => globalThis.fetch(...args), sleep = (ms) => new Promise((done) => setTimeout(done, ms)) } = {}) {
    this.#fetch = fetch
    this.#sleep = sleep
  }

  // Post one message. Returns its Discord id, which `remove` needs.
  async post(link, message) {
    const posted = await this.#queued(link, () => this.#send(endpoint(link, { wait: true }), { method: 'POST', body: form(message) }))
    return posted?.id ?? null
  }

  // Post one message without being able to see whether Discord took it. It fails only when the
  // browser couldn't send it.
  postUnanswered(link, message) {
    return this.#queued(link, async () => {
      try {
        await this.#fetch(endpoint(link), { method: 'POST', body: form(message), mode: 'no-cors', ...PRIVATE, signal: AbortSignal.timeout(TIMEOUT_MS) })
      } catch {
        throw new DiscordError('Your browser couldn’t reach Discord. Check your connection, and pause any ad blocker for this page.')
      }
      await this.#sleep(UNANSWERED_GAP_MS)
    })
  }

  // Delete a message this webhook posted.
  remove(link, messageId) {
    return this.#queued(link, () => this.#send(endpoint(link, { path: `/messages/${messageId}` }), { method: 'DELETE' }))
  }

  // Ask Discord whether the link works, without posting. Returns the webhook's name.
  async check(link) {
    const hook = await this.#queued(link, () => this.#send(endpoint({ ...link, threadId: null }), { method: 'GET' }))
    return hook?.name ?? ''
  }

  #queued(link, task) {
    const before = this.#queues.get(link.id) ?? Promise.resolve()
    const request = before.then(task)
    this.#queues.set(link.id, request.catch(() => {}))
    return request
  }

  async #send(url, options) {
    for (let waits = 0; ; waits++) {
      let response
      try {
        response = await this.#fetch(url, { ...options, ...PRIVATE, signal: AbortSignal.timeout(TIMEOUT_MS) })
      } catch {
        // The browser's own error can contain the link, so it isn't passed on.
        throw new DiscordError('No answer from Discord. Check your connection, then look in the channel before you post again.', { unanswered: true })
      }
      if (response.status === 204) return null
      const data = await response.json().catch(() => null)
      if (response.ok) return data
      if (response.status === 429 && waits < MAX_WAITS) {
        await this.#sleep(Math.min(Number(data?.retry_after) || 1, 60) * 1000 + 100)
        continue
      }
      throw explain(response.status, data)
    }
  }
}

function explain(status, data) {
  // 10003 unknown channel or thread, 10008 unknown message, 10015 unknown webhook, 50027 invalid token.
  if (data?.code === 10008) return new DiscordError('That post is already gone from Discord.')
  if (data?.code === 10003) return new DiscordError('Discord can’t find the channel or thread in this link.', { dead: true })
  if ([401, 403, 404].includes(status)) return new DiscordError('Discord no longer accepts this link. Make a new webhook and paste its link.', { dead: true })
  if (status === 429) return new DiscordError('Discord is asking us to slow down. Try again in a minute.')
  if (status >= 500) return new DiscordError('Discord is having trouble right now. Try again in a minute.')
  return new DiscordError(`Discord refused the post (error ${status}).`)
}
