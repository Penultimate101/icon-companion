// The line to the City Bridge helper on the GM's own computer, which runs their Discord bot.
// Everything on the GM page works without it, apart from chat capture and the Roll button.
import { reactive } from 'vue'

const ADDRESS = 'ws://127.0.0.1:31433'
const ANSWER_MS = 20000
const MAX_RETRY_MS = 30000

// status: off, connecting, on, no-answer, refused. `discord` is the bot: {state, name, app, why}.
// `sync` says whether the helper has a sync folder. `fight` is the fight players roll for from
// Discord: {on, channel, foes, foundry}, where foundry says whether Foundry is connected. A City
// Bridge from before fights sends none.
export const bridge = reactive({ status: 'off', discord: { state: 'off' }, problems: {}, sync: false, fight: null })
export const botReady = () => bridge.status === 'on' && bridge.discord.state === 'on'

let ws = null
let retry = null
let failures = 0
let current = null // {code, onReady, onEvent}
const waiting = new Map()
let refs = 0

export function connect({ code, onReady, onEvent }) {
  disconnect()
  current = { code, onReady, onEvent }
  failures = 0
  open()
}

export function disconnect() {
  current = null
  clearTimeout(retry)
  const old = ws
  ws = null
  old?.close()
  giveUp('The bot was disconnected.')
  Object.assign(bridge, { status: 'off', discord: { state: 'off' }, problems: {}, fight: null })
}

function giveUp(why) {
  for (const { reject } of waiting.values()) reject(new Error(why))
  waiting.clear()
}

function open() {
  if (bridge.status !== 'no-answer') bridge.status = 'connecting'
  let socket
  try {
    socket = new WebSocket(ADDRESS)
  } catch {
    bridge.status = 'no-answer' // the browser forbids it outright
    return
  }
  ws = socket
  socket.onopen = () => socket.send(JSON.stringify({ type: 'table-hello', token: current.code }))
  socket.onmessage = ({ data }) => {
    if (ws !== socket) return
    const msg = JSON.parse(data)
    if (msg.type === 'table-welcome') {
      failures = 0
      Object.assign(bridge, { status: 'on', discord: msg.discord, problems: {}, sync: !!msg.sync, fight: msg.fight || null })
      current.onReady()
    } else if (msg.type === 'rejected') {
      disconnect()
      bridge.status = 'refused'
    } else if (msg.type === 'discord') {
      const { type, ...state } = msg
      bridge.discord = state
    } else if (msg.type === 'fight') bridge.fight = msg
    else if (msg.type === 'channel-problem') bridge.problems[msg.channel] = msg.why
    else if (msg.type === 'done') {
      const { resolve, reject } = waiting.get(msg.ref) || {}
      waiting.delete(msg.ref)
      if (msg.why) reject?.(new Error(msg.why))
      else resolve?.(msg)
    } else current.onEvent(msg)
  }
  socket.onclose = () => {
    if (ws !== socket) return
    ws = null
    giveUp('The bot was disconnected.')
    Object.assign(bridge, { status: 'no-answer', discord: { state: 'off' }, fight: null })
    retry = setTimeout(open, Math.min(1000 * 2 ** failures++, MAX_RETRY_MS))
  }
}

export function tell(msg) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg))
}

// Ask the helper to do something, and wait for its answer.
export function request(msg) {
  return new Promise((resolve, reject) => {
    if (bridge.status !== 'on') return reject(new Error('The bot isn’t connected.'))
    const ref = String(++refs)
    waiting.set(ref, { resolve, reject })
    setTimeout(() => waiting.delete(ref) && reject(new Error('The bot didn’t answer. Look in the channel before you ask again.')), ANSWER_MS)
    tell({ ...msg, ref })
  })
}
